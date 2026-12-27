import React, { useRef, useState } from 'react';
import { Camera, Loader2, Plus, Trash2, Upload, AlertCircle } from 'lucide-react';
import { PLAN_PRICING } from '../../data/seedData';
import type { OutsideMacroLog, PlanTier } from '../../types/schema';

interface MealPhotoLoggerProps {
  selectedTier: PlanTier;
  outsideLogs: OutsideMacroLog[];
  onAddLog: (log: OutsideMacroLog) => void;
  onDeleteLog: (id: string) => void;
}

interface PhotoEstimateResponse {
  dishName: string;
  portionEstimate: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: string;
  guiltVerdict: string;
}

export const MealPhotoLogger: React.FC<MealPhotoLoggerProps> = ({
  selectedTier,
  outsideLogs,
  onAddLog,
  onDeleteLog,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [estimate, setEstimate] = useState<PhotoEstimateResponse | null>(null);

  const plan = PLAN_PRICING[selectedTier];
  const loggedKcal = outsideLogs.reduce((s, l) => s + l.calories, 0);
  const loggedProtein = outsideLogs.reduce((s, l) => s + l.protein, 0);
  const totalKcal = plan.targetKcal + loggedKcal;
  const totalProtein = plan.targetProtein + loggedProtein;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setEstimate(null);
    setMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      setPreviewUrl(result);
      setImageBase64(result);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!imageBase64) {
      setError('Please upload or snap a meal photo first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/ai/meal-photo-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType, userNote: note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not analyze meal photo.');
        return;
      }
      setEstimate(data);
    } catch {
      setError('Network error while analyzing photo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToLog = () => {
    if (!estimate) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
    onAddLog({
      id: `log_${Date.now()}`,
      logged_at: timeStr,
      dish_name: estimate.dishName,
      portion_estimate: estimate.portionEstimate,
      calories: estimate.calories,
      protein: estimate.protein,
      carbs: estimate.carbs,
      fat: estimate.fat,
      confidence: estimate.confidence,
      guilt_verdict: estimate.guiltVerdict,
      image_preview: previewUrl || undefined,
    });
    setEstimate(null);
    setPreviewUrl(null);
    setImageBase64(null);
    setNote('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Photo Analyzer */}
      <section className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-700">AI Vision Macro Logger</p>
          <h2 className="font-display text-3xl font-bold text-slate-900">
            Snap any outside meal to estimate macros
          </h2>
          <p className="text-xs text-slate-500">
            Office chai, wedding paneer, or a post-gym shake — check exact kcal &amp; protein before you eat.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        {!previewUrl ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400 p-10 flex flex-col items-center justify-center gap-3 transition cursor-pointer"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
              <Camera className="h-6 w-6" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-900">Take photo or upload meal image</p>
              <p className="text-xs text-slate-500 mt-0.5">JPEG, PNG, or WebP · Analyzed by AI</p>
            </div>
          </button>
        ) : (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 max-h-[300px]">
              <img src={previewUrl} alt="Uploaded outside meal preview" className="w-full h-[260px] object-cover" />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900/85 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Change photo
              </button>
            </div>
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-slate-700">Optional portion note</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. 2 butter naans + half plate dal makhani"
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
          />
        </label>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={!imageBase64 || loading}
          onClick={handleAnalyze}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 min-h-[46px] cursor-pointer"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          {loading ? 'Analyzing meal macros...' : 'Estimate Calories & Protein'}
        </button>

        {estimate && (
          <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-emerald-400 font-medium">Confidence: {estimate.confidence}</p>
                <h3 className="text-lg font-bold">{estimate.dishName}</h3>
                <p className="text-xs text-slate-400">{estimate.portionEstimate}</p>
              </div>
              <button
                type="button"
                onClick={handleAddToLog}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 shrink-0 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add to Log
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 font-mono-tabular text-xs">
              <div className="rounded-lg bg-slate-800 p-2.5"><span className="text-slate-400 block font-sans text-[10px]">kcal</span><span className="font-bold text-base">{estimate.calories}</span></div>
              <div className="rounded-lg bg-slate-800 p-2.5"><span className="text-slate-400 block font-sans text-[10px]">Protein</span><span className="font-bold text-base text-emerald-400">{estimate.protein}g</span></div>
              <div className="rounded-lg bg-slate-800 p-2.5"><span className="text-slate-400 block font-sans text-[10px]">Carbs</span><span className="font-bold text-base">{estimate.carbs}g</span></div>
              <div className="rounded-lg bg-slate-800 p-2.5"><span className="text-slate-400 block font-sans text-[10px]">Fat</span><span className="font-bold text-base">{estimate.fat}g</span></div>
            </div>
            <p className="text-xs text-slate-300">{estimate.guiltVerdict}</p>
          </div>
        )}
      </section>

      {/* Today's Running Macro Tally */}
      <section className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs text-slate-500">Today&apos;s macro ledger</p>
          <h3 className="font-display text-2xl font-bold text-slate-900">
            Zero Guilt {selectedTier} + Outside Meals
          </h3>
        </div>

        <div className="space-y-4 font-mono-tabular">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-sans font-semibold text-slate-700">Total Calories</span>
              <span className="font-bold text-slate-900">{totalKcal} / {plan.targetKcal} kcal</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${totalKcal > plan.targetKcal + 150 ? 'bg-amber-500' : 'bg-slate-900'}`}
                style={{ width: `${Math.min(100, (totalKcal / plan.targetKcal) * 100)}%` }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="font-sans font-semibold text-slate-700">Total Protein</span>
              <span className="font-bold text-emerald-700">{totalProtein}g / {plan.targetProtein}g</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${Math.min(100, (totalProtein / plan.targetProtein) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">Base Plan (4 Trays)</span>
            <span className="font-mono-tabular text-slate-600">{plan.targetKcal} kcal · {plan.targetProtein}g P</span>
          </div>

          <p className="text-xs font-semibold text-slate-500 pt-2">Outside Logged Items ({outsideLogs.length})</p>
          {outsideLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-xl">
              Zero outside meals logged today.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {outsideLogs.map((log) => (
                <li key={log.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{log.dish_name}</p>
                    <p className="text-[11px] text-slate-500 font-mono-tabular">
                      {log.logged_at} · {log.calories} kcal · {log.protein}g P · {log.carbs}g C · {log.fat}g F
                    </p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">{log.guilt_verdict}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    aria-label="Remove log"
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
