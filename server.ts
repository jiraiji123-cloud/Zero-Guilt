import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Allowlisted Gemini models and thinking levels controlled by the Owner Console
const ALLOWED_MODELS = new Set(['gemini-helium', 'gemini-4-neon', 'gemini-3.5-flash-lite']);
const ALLOWED_THINKING = new Set(['minimal', 'low', 'medium', 'high']);

interface RuntimeAiConfig {
  model: string;
  thinkingLevel: string;
  aiEnabled: boolean;
  macroCalcEnabled: boolean;
  photoLogEnabled: boolean;
  feePerMacroCalcInr: number;
  feePerPhotoLogInr: number;
  monthlyBudgetInr: number;
  macroCallsCount: number;
  photoCallsCount: number;
  totalEstimatedSpendInr: number;
}

const runtimeAiConfig: RuntimeAiConfig = {
  model: 'gemini-helium',
  thinkingLevel: 'low',
  aiEnabled: true,
  macroCalcEnabled: true,
  photoLogEnabled: true,
  feePerMacroCalcInr: 0.45,
  feePerPhotoLogInr: 1.25,
  monthlyBudgetInr: 2500,
  macroCallsCount: 42,
  photoCallsCount: 68,
  totalEstimatedSpendInr: 103.9,
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getReadableErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as { status?: number; message?: string };
    const msg = e.message || String(err);
    if (e.status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
      return 'Gemini API key is missing or invalid. Please check your key in Settings > Secrets.';
    }
    if (e.status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
      return 'Gemini API rate limit reached. Please retry in a moment or check quota in Settings > Secrets.';
    }
    return msg;
  }
  return 'Unexpected error while calling Gemini API.';
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'zero-guilt-api',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: runtimeAiConfig.model,
      aiEnabled: runtimeAiConfig.aiEnabled,
    });
  });

  // Owner Console runtime AI parameter routes
  app.get('/api/config/ai', (_req: Request, res: Response) => {
    res.json(runtimeAiConfig);
  });

  app.post('/api/config/ai', (req: Request, res: Response) => {
    const body = req.body ?? {};
    if (typeof body.model === 'string' && ALLOWED_MODELS.has(body.model)) {
      runtimeAiConfig.model = body.model;
    }
    if (typeof body.thinkingLevel === 'string' && ALLOWED_THINKING.has(body.thinkingLevel)) {
      runtimeAiConfig.thinkingLevel = body.thinkingLevel;
    }
    if (typeof body.aiEnabled === 'boolean') runtimeAiConfig.aiEnabled = body.aiEnabled;
    if (typeof body.macroCalcEnabled === 'boolean') runtimeAiConfig.macroCalcEnabled = body.macroCalcEnabled;
    if (typeof body.photoLogEnabled === 'boolean') runtimeAiConfig.photoLogEnabled = body.photoLogEnabled;
    if (Number.isFinite(Number(body.feePerMacroCalcInr)) && Number(body.feePerMacroCalcInr) >= 0) {
      runtimeAiConfig.feePerMacroCalcInr = Math.min(500, Number(body.feePerMacroCalcInr));
    }
    if (Number.isFinite(Number(body.feePerPhotoLogInr)) && Number(body.feePerPhotoLogInr) >= 0) {
      runtimeAiConfig.feePerPhotoLogInr = Math.min(500, Number(body.feePerPhotoLogInr));
    }
    if (Number.isFinite(Number(body.monthlyBudgetInr)) && Number(body.monthlyBudgetInr) >= 0) {
      runtimeAiConfig.monthlyBudgetInr = Math.min(1000000, Number(body.monthlyBudgetInr));
    }
    res.json(runtimeAiConfig);
  });

  // 1. AI Macro Onboarding Calculator
  app.post('/api/ai/macro-calculator', async (req: Request, res: Response) => {
    if (!runtimeAiConfig.aiEnabled || !runtimeAiConfig.macroCalcEnabled) {
      res.status(503).json({
        error: 'The AI Macro Calculator is temporarily paused by the kitchen owner.',
      });
      return;
    }
    if (
      runtimeAiConfig.monthlyBudgetInr > 0 &&
      runtimeAiConfig.totalEstimatedSpendInr >= runtimeAiConfig.monthlyBudgetInr
    ) {
      res.status(429).json({
        error: 'Monthly AI API budget cap reached. Ask the owner to raise the budget in Owner Console.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { heightCm, weightKg, age, gender, activityLevel, goal, dietPreference } = req.body ?? {};
    const h = Number(heightCm);
    const w = Number(weightKg);
    const a = Number(age);

    if (!Number.isFinite(h) || h < 120 || h > 230 || !Number.isFinite(w) || w < 35 || w > 220 || !Number.isFinite(a) || a < 14 || a > 90) {
      res.status(400).json({ error: 'Please enter valid height (120–230 cm), weight (35–220 kg), and age (14–90).' });
      return;
    }

    const prompt = `Calculate daily nutrition targets for an Indian gym-goer in Tricity (Zirakpur/Mohali/Chandigarh) using Mifflin-St Jeor and high-protein athletic macros.
User profile:
- Height: ${h} cm
- Weight: ${w} kg
- Age: ${a} years
- Gender: ${String(gender || 'male')}
- Activity level: ${String(activityLevel || 'moderate')}
- Goal: ${String(goal || 'cut')} (cut = fat loss, lean = recomposition/maintenance, bulk = lean muscle gain)
- Diet preference: ${String(dietPreference || 'chicken_egg')}

Map the recommended Zero Guilt meal plan tier strictly to one of:
- "CUT" (~1,400–1,600 kcal | 95–110g protein)
- "LEAN" (~1,800–2,000 kcal | 120–130g protein)
- "BULK" (~2,300–2,600 kcal | 150–165g protein)

Keep the coaching tip short, practical, and Indian-context specific (max 2 sentences).`;

    try {
      const safeThinking =
        runtimeAiConfig.model === 'gemini-4-neon' && runtimeAiConfig.thinkingLevel === 'minimal'
          ? 'low'
          : (runtimeAiConfig.thinkingLevel as 'minimal' | 'low' | 'medium' | 'high');

      const interaction = await ai.interactions.create({
        model: runtimeAiConfig.model,
        input: prompt,
        system_instruction: 'You are a certified Indian sports nutritionist for Zero Guilt Meal Prep. Return exact realistic numbers adhering to the JSON schema.',
        generation_config: { thinking_level: safeThinking },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              bmr: { type: 'integer', description: 'Basal Metabolic Rate in kcal' },
              tdee: { type: 'integer', description: 'Total Daily Energy Expenditure in kcal' },
              targetCalories: { type: 'integer', description: 'Recommended daily calories' },
              proteinGrams: { type: 'integer', description: 'Recommended daily protein in grams' },
              carbsGrams: { type: 'integer', description: 'Recommended daily carbs in grams' },
              fatGrams: { type: 'integer', description: 'Recommended daily fats in grams' },
              recommendedTier: { type: 'string', description: 'Strictly CUT, LEAN, or BULK' },
              rationale: { type: 'string', description: 'One concise sentence explaining why this tier fits.' },
              indianDietTip: { type: 'string', description: 'Two concise sentences on hitting protein with Indian egg/chicken/paneer-soya meals.' },
            },
            required: ['bmr', 'tdee', 'targetCalories', 'proteinGrams', 'carbsGrams', 'fatGrams', 'recommendedTier', 'rationale', 'indianDietTip'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      runtimeAiConfig.macroCallsCount += 1;
      runtimeAiConfig.totalEstimatedSpendInr = Number(
        (runtimeAiConfig.totalEstimatedSpendInr + runtimeAiConfig.feePerMacroCalcInr).toFixed(2)
      );

      const parsed = JSON.parse(raw);
      const tier = String(parsed.recommendedTier || '').toUpperCase();
      parsed.recommendedTier = tier === 'BULK' ? 'BULK' : tier === 'LEAN' ? 'LEAN' : 'CUT';
      res.json(parsed);
    } catch (err) {
      console.error('[macro-calculator] Gemini error:', err);
      res.status(500).json({ error: getReadableErrorMessage(err) });
    }
  });

  // 2. Meal Photo Macro Logger (Multimodal)
  app.post('/api/ai/meal-photo-log', async (req: Request, res: Response) => {
    if (!runtimeAiConfig.aiEnabled || !runtimeAiConfig.photoLogEnabled) {
      res.status(503).json({
        error: 'The AI Photo Macro Logger is temporarily paused by the kitchen owner.',
      });
      return;
    }
    if (
      runtimeAiConfig.monthlyBudgetInr > 0 &&
      runtimeAiConfig.totalEstimatedSpendInr >= runtimeAiConfig.monthlyBudgetInr
    ) {
      res.status(429).json({
        error: 'Monthly AI API budget cap reached. Ask the owner to raise the budget in Owner Console.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { imageBase64, mimeType, userNote } = req.body ?? {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Please attach or capture a meal photo.' });
      return;
    }

    const allowedMime = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
    const safeMime = allowedMime.includes(String(mimeType)) ? String(mimeType) : 'image/jpeg';
    const cleanedData = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

    const promptText = `Analyze this food photo and estimate nutritional macros carefully (accounting for Indian cooking oils/ghee, restaurant portions, rotis/rice, paneer/chicken/egg content).
${userNote ? `User note about portion/ingredients: ${String(userNote).slice(0, 240)}` : ''}
Return a realistic macro estimate and a concise nutrition note for a gym-goer.`;

    try {
      const safeThinking =
        runtimeAiConfig.model === 'gemini-4-neon' && runtimeAiConfig.thinkingLevel === 'minimal'
          ? 'low'
          : (runtimeAiConfig.thinkingLevel as 'minimal' | 'low' | 'medium' | 'high');

      const interaction = await ai.interactions.create({
        model: runtimeAiConfig.model,
        input: [
          { type: 'image', mime_type: safeMime, data: cleanedData },
          { type: 'text', text: promptText },
        ],
        system_instruction: 'You are an expert Indian food & fitness macro estimator. Be honest and realistic about hidden restaurant oils, butter, and starch.',
        generation_config: { thinking_level: safeThinking },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              dishName: { type: 'string', description: 'Concise identified dish name' },
              portionEstimate: { type: 'string', description: 'Estimated serving size e.g. 1 bowl (~280g) + 2 rotis' },
              calories: { type: 'integer', description: 'Estimated total kcal' },
              protein: { type: 'integer', description: 'Estimated protein grams' },
              carbs: { type: 'integer', description: 'Estimated carbs grams' },
              fat: { type: 'integer', description: 'Estimated fat grams' },
              confidence: { type: 'string', description: 'High, Medium, or Low' },
              guiltVerdict: { type: 'string', description: 'One short practical sentence on how this fits a daily protein goal' },
            },
            required: ['dishName', 'portionEstimate', 'calories', 'protein', 'carbs', 'fat', 'confidence', 'guiltVerdict'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Gemini returned an empty estimate. Try a clearer photo.' });
        return;
      }

      runtimeAiConfig.photoCallsCount += 1;
      runtimeAiConfig.totalEstimatedSpendInr = Number(
        (runtimeAiConfig.totalEstimatedSpendInr + runtimeAiConfig.feePerPhotoLogInr).toFixed(2)
      );

      res.json(JSON.parse(raw));
    } catch (err) {
      console.error('[meal-photo-log] Gemini error:', err);
      res.status(500).json({ error: getReadableErrorMessage(err) });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zero Guilt server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start Zero Guilt server:', err);
  process.exit(1);
});
