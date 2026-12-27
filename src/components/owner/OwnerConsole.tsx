import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  ChefHat,
  Cloud,
  CloudOff,
  Cpu,
  DollarSign,
  Dumbbell,
  Flame,
  IndianRupee,
  Loader2,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { formatINR } from '../../data/seedData';
import {
  isCurrentUserAdmin,
  loadOwnerAiSettingsFromFirestore,
  saveOwnerAiSettingsToFirestore,
} from '../../lib/firebase';
import type {
  AiModelId,
  AiThinkingLevel,
  CookSopStep,
  DynamicPricingConfig,
  GymPartner,
  InventoryItem,
  KitchenIssue,
  Meal,
  MealVote,
  OwnerAiConfig,
  Subscription,
} from '../../types/schema';
import { GymPartnerDashboard } from '../partner/GymPartnerDashboard';
import { KitchenAdminDashboard } from '../admin/KitchenAdminDashboard';
import { CooksWorkspace } from '../cooks/CooksWorkspace';

type OwnerTab = 'ai' | 'plans' | 'cooks' | 'kitchen' | 'partners';

interface OwnerConsoleProps {
  pricingConfig: DynamicPricingConfig;
  onUpdatePricingConfig: (cfg: DynamicPricingConfig) => void;
  subscriptions: Subscription[];
  meals: Meal[];
  votes: MealVote[];
  partners: GymPartner[];
  inventory: InventoryItem[];
  sops: CookSopStep[];
  issues: KitchenIssue[];
  onToggleDelivered: (subId: string) => void;
  onToggleBagCollected: (subId: string) => void;
  onToggleLockMeal: (mealId: string) => void;
  onShuffleNextWeek: () => void;
  onUpdateInventoryQty: (id: string, delta: number) => void;
  onAddInventoryItem: (item: InventoryItem) => void;
  onToggleSop: (id: string) => void;
  onResetSops: () => void;
  onAddIssue: (issue: KitchenIssue) => void;
  onCycleIssueStatus: (id: string) => void;
  onDeleteIssue: (id: string) => void;
  initialTab?: OwnerTab;
  isAdminCloud?: boolean;
  onOpenSignIn?: () => void;
}

const DEFAULT_AI_CONFIG: OwnerAiConfig = {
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

export const OwnerConsole: React.FC<OwnerConsoleProps> = ({
  pricingConfig,
  onUpdatePricingConfig,
  subscriptions,
  meals,
  votes,
  partners,
  inventory,
  sops,
  issues,
  onToggleDelivered,
  onToggleBagCollected,
  onToggleLockMeal,
  onShuffleNextWeek,
  onUpdateInventoryQty,
  onAddInventoryItem,
  onToggleSop,
  onResetSops,
  onAddIssue,
  onCycleIssueStatus,
  onDeleteIssue,
  initialTab = 'ai',
  isAdminCloud = false,
  onOpenSignIn,
}) => {
  const [tab, setTab] = useState<OwnerTab>(initialTab);
  const [aiConfig, setAiConfig] = useState<OwnerAiConfig>(DEFAULT_AI_CONFIG);
  const [aiSaving, setAiSaving] = useState(false);
  const [aiSaved, setAiSaved] = useState(false);
  const [aiError, setAiError] = useState('');
  const [healthStatus, setHealthStatus] = useState<string | null>(null);

  const [pricingDraft, setPricingDraft] = useState<DynamicPricingConfig>(pricingConfig);
  const [pricingSaved, setPricingSaved] = useState(false);

  useEffect(() => {
    setPricingDraft(pricingConfig);
  }, [pricingConfig]);

  const fetchAiConfig = async () => {
    try {
      let runtimeData: OwnerAiConfig | null = null;
      const res = await fetch('/api/config/ai');
      if (res.ok) {
        runtimeData = await res.json();
        setAiConfig(runtimeData as OwnerAiConfig);
      }
      if (isCurrentUserAdmin()) {
        const remoteAi = await loadOwnerAiSettingsFromFirestore();
        if (remoteAi) {
          const merged: OwnerAiConfig = {
            ...(runtimeData || DEFAULT_AI_CONFIG),
            ...remoteAi,
          };
          setAiConfig(merged);
          // Push persisted Firestore config to runtime Express handler
          await fetch('/api/config/ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(remoteAi),
          }).catch(() => {});
        }
      }
    } catch {
      // Keep local default display if offline
    }
  };

  useEffect(() => {
    fetchAiConfig();
  }, [isAdminCloud]);

  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiSaving(true);
    setAiSaved(false);
    setAiError('');
    try {
      const res = await fetch('/api/config/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(aiConfig),
      });
      if (res.ok) {
        const updated = await res.json();
        setAiConfig(updated);
      }
      if (isCurrentUserAdmin()) {
        await saveOwnerAiSettingsToFirestore({
          model: aiConfig.model,
          thinkingLevel: aiConfig.thinkingLevel,
          aiEnabled: aiConfig.aiEnabled,
          macroCalcEnabled: aiConfig.macroCalcEnabled,
          photoLogEnabled: aiConfig.photoLogEnabled,
          feePerMacroCalcInr: aiConfig.feePerMacroCalcInr,
          feePerPhotoLogInr: aiConfig.feePerPhotoLogInr,
          monthlyBudgetInr: aiConfig.monthlyBudgetInr,
        });
      }
      setAiSaved(true);
      setTimeout(() => setAiSaved(false), 2500);
    } catch {
      setAiError('Updated locally, but could not persist to Firestore. Check admin sign-in.');
    } finally {
      setAiSaving(false);
    }
  };

  const handleCheckHealth = async () => {
    setHealthStatus('Checking...');
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      setHealthStatus(
        data.aiConfigured
          ? `Online · Model: ${data.model} · Gemini key connected`
          : 'Server online · Add GEMINI_API_KEY in Settings > Secrets'
      );
    } catch {
      setHealthStatus('Could not reach backend health endpoint.');
    }
  };

  const handleSavePricing = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePricingConfig(pricingDraft);
    setPricingSaved(true);
    setTimeout(() => setPricingSaved(false), 2000);
  };

  const activeMRR = subscriptions
    .filter((s) => s.active)
    .reduce((sum, s) => sum + s.monthly_value, 0);
  const budgetPct =
    aiConfig.monthlyBudgetInr > 0
      ? Math.min(100, Math.round((aiConfig.totalEstimatedSpendInr / aiConfig.monthlyBudgetInr) * 100))
      : 0;
  const openIssues = issues.filter((i) => i.status !== 'Resolved').length;
  const lowStock = inventory.filter((i) => i.quantity <= i.minThreshold).length;

  const NAV: { id: OwnerTab; label: string; icon: typeof Cpu }[] = [
    { id: 'ai', label: 'AI & API Fees', icon: Cpu },
    { id: 'plans', label: 'Plans & Pricing', icon: IndianRupee },
    { id: 'cooks', label: 'Cooks & SOPs', icon: Flame },
    { id: 'kitchen', label: 'Tally & Labels', icon: Printer },
    { id: 'partners', label: 'Gym Partners', icon: Dumbbell },
  ];

  return (
    <div className="space-y-6">
      {/* Owner Console Top Bar */}
      <div className="rounded-3xl bg-slate-900 text-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-emerald-400 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5">
              <ChefHat className="h-3.5 w-3.5" />
              Zero Guilt Owner Control Room
            </span>
            {isAdminCloud ? (
              <span className="inline-flex items-center gap-1 text-emerald-300 font-normal">
                <Cloud className="h-3.5 w-3.5" /> Firestore Cloud Sync Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-normal">
                <CloudOff className="h-3.5 w-3.5" />
                Local preview
                {onOpenSignIn && (
                  <button
                    type="button"
                    onClick={onOpenSignIn}
                    className="underline font-semibold text-white hover:text-emerald-300 cursor-pointer"
                  >
                    Sign in as Owner
                  </button>
                )}
              </span>
            )}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            Backend Parameters, AI Cost &amp; Operations
          </h1>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono-tabular text-xs">
          <div className="rounded-xl bg-slate-800 px-4 py-2.5">
            <span className="text-slate-400 font-sans block text-[10px]">Active MRR</span>
            <span className="font-bold text-base text-emerald-400">{formatINR(activeMRR)}</span>
          </div>
          <div className="rounded-xl bg-slate-800 px-4 py-2.5">
            <span className="text-slate-400 font-sans block text-[10px]">AI Spend</span>
            <span className="font-bold text-base text-white">₹{aiConfig.totalEstimatedSpendInr.toFixed(0)}</span>
          </div>
          <div className="rounded-xl bg-slate-800 px-4 py-2.5">
            <span className="text-slate-400 font-sans block text-[10px]">Alerts</span>
            <span className={`font-bold text-base ${openIssues + lowStock > 0 ? 'text-amber-300' : 'text-emerald-400'}`}>
              {openIssues + lowStock}
            </span>
          </div>
        </div>
      </div>

      {/* Owner Section Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] ${
              tab === id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-400'
            }`}
          >
            <Icon className={`h-4 w-4 ${tab === id ? 'text-emerald-400' : 'text-slate-500'}`} />
            {label}
          </button>
        ))}
      </div>

      {/* 1. AI Model, Toggles & API Fee Control */}
      {tab === 'ai' && (
        <form onSubmit={handleSaveAiConfig} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 space-y-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-900">AI Model &amp; Feature Controls</h2>
                <p className="text-xs text-slate-500">Applied immediately to live server-side Gemini endpoints.</p>
              </div>
              <button
                type="button"
                onClick={fetchAiConfig}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Active Gemini Model</span>
                <select
                  value={aiConfig.model}
                  onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value as AiModelId })}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-mono focus:border-slate-900 focus:outline-none"
                >
                  <option value="gemini-helium">gemini-helium (Fast balanced)</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Lowest cost)</option>
                  <option value="gemini-4-neon">gemini-4-neon (Highest reasoning)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Thinking Level</span>
                <select
                  value={aiConfig.thinkingLevel}
                  onChange={(e) =>
                    setAiConfig({ ...aiConfig, thinkingLevel: e.target.value as AiThinkingLevel })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-mono focus:border-slate-900 focus:outline-none"
                >
                  <option value="minimal">minimal (Lowest latency/fee)</option>
                  <option value="low">low (Recommended)</option>
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                </select>
              </label>
            </div>

            {/* Feature Kill Switches */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700">Feature Access Toggles</p>
              {([
                { key: 'aiEnabled', label: 'Master AI Switch (all Gemini routes)' },
                { key: 'macroCalcEnabled', label: 'Customer AI Macro Onboarding Calculator' },
                { key: 'photoLogEnabled', label: 'Customer Outside Meal Photo Macro Logger' },
              ] as const).map((toggle) => (
                <label key={toggle.key} className="flex items-center justify-between gap-4 py-1.5 cursor-pointer">
                  <span className="text-sm text-slate-800 font-medium">{toggle.label}</span>
                  <input
                    type="checkbox"
                    checked={aiConfig[toggle.key]}
                    onChange={(e) => setAiConfig({ ...aiConfig, [toggle.key]: e.target.checked })}
                    className="h-5 w-5 accent-emerald-600 rounded"
                  />
                </label>
              ))}
            </div>

            {/* API Fee & Budget Parameters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Fee / Macro Calc (₹)</span>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  value={aiConfig.feePerMacroCalcInr}
                  onChange={(e) =>
                    setAiConfig({ ...aiConfig, feePerMacroCalcInr: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Fee / Photo Log (₹)</span>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  value={aiConfig.feePerPhotoLogInr}
                  onChange={(e) =>
                    setAiConfig({ ...aiConfig, feePerPhotoLogInr: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">Monthly Cap (₹)</span>
                <input
                  type="number"
                  step="100"
                  min={0}
                  value={aiConfig.monthlyBudgetInr}
                  onChange={(e) =>
                    setAiConfig({ ...aiConfig, monthlyBudgetInr: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={aiSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer disabled:opacity-60"
              >
                {aiSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : aiSaved ? <Check className="h-4 w-4 text-emerald-400" /> : null}
                {aiSaved ? 'Saved to Backend' : 'Save AI Parameters'}
              </button>
              <button
                type="button"
                onClick={handleCheckHealth}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Activity className="h-4 w-4 text-emerald-600" />
                Check API Status
              </button>
              {healthStatus && <p className="text-xs text-slate-600">{healthStatus}</p>}
              {aiError && <p className="text-xs text-amber-700 font-medium">{aiError}</p>}
            </div>
          </section>

          {/* AI Spend Meter */}
          <section className="lg:col-span-5 rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 space-y-6">
            <div>
              <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5" />
                API Usage &amp; Cost Meter
              </p>
              <h3 className="mt-1 font-display text-3xl font-bold text-slate-900 font-mono-tabular">
                ₹{aiConfig.totalEstimatedSpendInr.toFixed(2)}
                <span className="text-base font-sans font-normal text-slate-500"> / ₹{aiConfig.monthlyBudgetInr}</span>
              </h3>
            </div>

            <div className="space-y-2">
              <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${budgetPct >= 85 ? 'bg-amber-600' : 'bg-emerald-600'}`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 font-mono-tabular">{budgetPct}% of monthly AI budget consumed</p>
            </div>

            <div className="divide-y divide-slate-100 text-xs font-mono-tabular">
              <div className="py-3 flex justify-between">
                <span className="font-sans text-slate-600">Macro Calculator calls</span>
                <span className="font-bold text-slate-900">{aiConfig.macroCallsCount} × ₹{aiConfig.feePerMacroCalcInr}</span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="font-sans text-slate-600">Meal Photo Logger calls</span>
                <span className="font-bold text-slate-900">{aiConfig.photoCallsCount} × ₹{aiConfig.feePerPhotoLogInr}</span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="font-sans text-slate-600">Server-side storage</span>
                <span className="font-bold text-emerald-700">store: false</span>
              </div>
            </div>
          </section>
        </form>
      )}

      {/* 2. Plans & Pricing Control */}
      {tab === 'plans' && (
        <form onSubmit={handleSavePricing} className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">Plan Selection &amp; Live Pricing</h2>
              <p className="text-xs text-slate-500">Updates apply across the customer Savings Slider, Plan Builder, and Checkout immediately.</p>
            </div>
            {pricingSaved && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <Check className="h-4 w-4" /> Published to Customer App
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {([
              { key: 'cut', title: 'Weight Loss (CUT)' },
              { key: 'lean', title: 'Balanced (LEAN)' },
              { key: 'bulk', title: 'Muscle Gain (BULK)' },
            ] as const).map((tier) => (
              <div key={tier.key} className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <p className="text-sm font-bold text-slate-900">{tier.title}</p>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">Intro Day (₹)</span>
                  <input
                    type="number"
                    value={pricingDraft[`${tier.key}Intro`]}
                    onChange={(e) => setPricingDraft({ ...pricingDraft, [`${tier.key}Intro`]: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-tabular"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">Weekly 6d (₹)</span>
                  <input
                    type="number"
                    value={pricingDraft[`${tier.key}Weekly`]}
                    onChange={(e) => setPricingDraft({ ...pricingDraft, [`${tier.key}Weekly`]: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-tabular"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-600">Monthly 26d (₹)</span>
                  <input
                    type="number"
                    value={pricingDraft[`${tier.key}Monthly`]}
                    onChange={(e) => setPricingDraft({ ...pricingDraft, [`${tier.key}Monthly`]: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono-tabular"
                  />
                </label>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2 border-t border-slate-100">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Cut + Cut (₹/mo)</span>
              <input
                type="number"
                value={pricingDraft.coupleCutCut}
                onChange={(e) => setPricingDraft({ ...pricingDraft, coupleCutCut: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono-tabular"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Cut + Lean (₹/mo)</span>
              <input
                type="number"
                value={pricingDraft.coupleCutLean}
                onChange={(e) => setPricingDraft({ ...pricingDraft, coupleCutLean: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono-tabular"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Lean + Bulk (₹/mo)</span>
              <input
                type="number"
                value={pricingDraft.coupleLeanBulk}
                onChange={(e) => setPricingDraft({ ...pricingDraft, coupleLeanBulk: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono-tabular"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Pause Cutoff</span>
              <input
                type="text"
                value={pricingDraft.cutoffTime}
                onChange={(e) => setPricingDraft({ ...pricingDraft, cutoffTime: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Billing Cycle (days)</span>
              <input
                type="number"
                min={1}
                max={31}
                value={pricingDraft.cycleDays}
                onChange={(e) => setPricingDraft({ ...pricingDraft, cycleDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono-tabular"
              />
            </label>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
          >
            Publish Live Pricing
          </button>
        </form>
      )}

      {/* 3. Cooks Workspace */}
      {tab === 'cooks' && (
        <CooksWorkspace
          inventory={inventory}
          sops={sops}
          issues={issues}
          onUpdateInventoryQty={onUpdateInventoryQty}
          onAddInventoryItem={onAddInventoryItem}
          onToggleSop={onToggleSop}
          onResetSops={onResetSops}
          onAddIssue={onAddIssue}
          onCycleIssueStatus={onCycleIssueStatus}
          onDeleteIssue={onDeleteIssue}
          cloudSynced={isAdminCloud}
        />
      )}

      {/* 4. Kitchen Auto-Tally, Votes, NIIMBOT B1 Labels & Routes */}
      {tab === 'kitchen' && (
        <KitchenAdminDashboard
          subscriptions={subscriptions}
          meals={meals}
          votes={votes}
          onToggleDelivered={onToggleDelivered}
          onToggleBagCollected={onToggleBagCollected}
          onToggleLockMeal={onToggleLockMeal}
          onShuffleNextWeek={onShuffleNextWeek}
        />
      )}

      {/* 5. Gym Partners (exclusively inside Owner Console, removed from main display) */}
      {tab === 'partners' && (
        <GymPartnerDashboard partners={partners} subscriptions={subscriptions} />
      )}
    </div>
  );
};
