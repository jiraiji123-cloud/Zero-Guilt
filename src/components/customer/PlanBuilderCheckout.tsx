import React, { useState } from 'react';
import { Calculator, CheckCircle2, HeartHandshake, Loader2, Tag, AlertCircle } from 'lucide-react';
import {
  COUPLE_PLANS,
  DELIVERY_ZONES,
  DIET_LABELS,
  formatINR,
  PLAN_PRICING,
} from '../../data/seedData';
import type {
  BillingCycle,
  CoupleCombo,
  CuisineStyle,
  DeliveryZone,
  DietPreference,
  DynamicPricingConfig,
  MacroCalcResult,
  PlanTier,
  Referral,
  Subscription,
} from '../../types/schema';

interface PlanBuilderCheckoutProps {
  referrals: Referral[];
  selectedTier: PlanTier;
  pricingConfig?: DynamicPricingConfig;
  onSelectTier: (tier: PlanTier) => void;
  initialMode?: 'single' | 'couple';
  onCreateSubscription: (sub: Subscription, promoCode?: string) => void;
  onGoToMenu: () => void;
}

export const PlanBuilderCheckout: React.FC<PlanBuilderCheckoutProps> = ({
  referrals,
  selectedTier,
  pricingConfig,
  onSelectTier,
  initialMode = 'single',
  onCreateSubscription,
  onGoToMenu,
}) => {
  const [planMode, setPlanMode] = useState<'single' | 'couple'>(initialMode);
  const [billing, setBilling] = useState<BillingCycle>('monthly');
  const [coupleCombo, setCoupleCombo] = useState<CoupleCombo>('CUT_LEAN');

  const cycleDays = pricingConfig?.cycleDays || 26;
  const getTierPrice = (tier: PlanTier, cycle: BillingCycle) => {
    if (!pricingConfig) return PLAN_PRICING[tier][cycle];
    const key = `${tier.toLowerCase()}${cycle[0].toUpperCase()}${cycle.slice(1)}` as keyof DynamicPricingConfig;
    return Number(pricingConfig[key] ?? PLAN_PRICING[tier][cycle]);
  };
  const getCouplePrice = (combo: CoupleCombo) => {
    if (!pricingConfig) return COUPLE_PLANS[combo].monthly;
    if (combo === 'CUT_CUT') return pricingConfig.coupleCutCut;
    if (combo === 'CUT_LEAN') return pricingConfig.coupleCutLean;
    return pricingConfig.coupleLeanBulk;
  };

  // Individual prefs
  const [diet, setDiet] = useState<DietPreference>('chicken_egg');
  const [style, setStyle] = useState<CuisineStyle>('desi');

  // Couple prefs
  const [partnerADiet, setPartnerADiet] = useState<DietPreference>('chicken_egg');
  const [partnerBDiet, setPartnerBDiet] = useState<DietPreference>('veg_paneer_soya');
  const [partnerAName, setPartnerAName] = useState('Aarav');
  const [partnerBName, setPartnerBName] = useState('Meera');

  // Customer info & checkout
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [zone, setZone] = useState<DeliveryZone>('Sushma Joynest');
  const [building, setBuilding] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedReferral, setAppliedReferral] = useState<Referral | null>(null);
  const [promoError, setPromoError] = useState('');
  const [confirmedSub, setConfirmedSub] = useState<Subscription | null>(null);

  // AI Macro Onboarding state
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(74);
  const [age, setAge] = useState(28);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [activityLevel, setActivityLevel] = useState<'sedentary' | 'light' | 'moderate' | 'intense'>('moderate');
  const [goal, setGoal] = useState<'cut' | 'lean' | 'bulk'>('lean');
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcError, setCalcError] = useState('');
  const [calcResult, setCalcResult] = useState<MacroCalcResult | null>(null);

  const handleCalculateMacros = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalcLoading(true);
    setCalcError('');
    try {
      const res = await fetch('/api/ai/macro-calculator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          heightCm,
          weightKg,
          age,
          gender,
          activityLevel,
          goal,
          dietPreference: diet,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCalcError(data.error || 'Could not compute macros right now.');
        return;
      }
      setCalcResult(data);
      onSelectTier(data.recommendedTier);
      setPlanMode('single');
    } catch {
      setCalcError('Network error reaching AI calculator. Please check your connection and try again.');
    } finally {
      setCalcLoading(false);
    }
  };

  const applyPromo = () => {
    setPromoError('');
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedReferral(null);
      return;
    }
    const found = referrals.find((r) => r.active && r.code.toUpperCase() === code);
    if (!found) {
      setAppliedReferral(null);
      setPromoError('Code not found. Try MMX-ZRK, IRON-MOH, FIT-CHD, or BUDDY-RAHUL.');
      return;
    }
    setAppliedReferral(found);
  };

  const basePrice =
    planMode === 'couple'
      ? getCouplePrice(coupleCombo)
      : getTierPrice(selectedTier, billing);

  const discountAmount = appliedReferral
    ? planMode === 'single' && billing === 'intro'
      ? appliedReferral.discount_intro_inr
      : appliedReferral.type === 'buddy'
        ? appliedReferral.discount_monthly_inr
        : 0
    : 0;

  const finalTotal = Math.max(0, basePrice - discountAmount);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const displayName =
      planMode === 'couple'
        ? `${partnerAName.trim() || 'Partner A'} & ${partnerBName.trim() || 'Partner B'}`
        : customerName.trim() || 'New Subscriber';

    const newSub: Subscription = {
      id: `sub_${Date.now()}`,
      user_id: `u_${Date.now()}`,
      customer_name: displayName,
      phone: phone.trim() || '98765 00000',
      zone,
      building: building.trim() || 'Main Tower, Lobby Drop',
      is_couple: planMode === 'couple',
      couple_combo: planMode === 'couple' ? coupleCombo : undefined,
      tier: planMode === 'couple' ? COUPLE_PLANS[coupleCombo].partnerA : selectedTier,
      diet: planMode === 'couple' ? partnerADiet : diet,
      style,
      members:
        planMode === 'couple'
          ? [
              { label: 'HIS', name: partnerAName.trim() || 'Partner A', tier: COUPLE_PLANS[coupleCombo].partnerA, diet: partnerADiet, style },
              { label: 'HERS', name: partnerBName.trim() || 'Partner B', tier: COUPLE_PLANS[coupleCombo].partnerB, diet: partnerBDiet, style },
            ]
          : [{ label: displayName.split(' ')[0].toUpperCase(), name: displayName, tier: selectedTier, diet, style }],
      billing_cycle: planMode === 'couple' ? 'monthly' : billing,
      monthly_value:
        planMode === 'couple'
          ? getCouplePrice(coupleCombo)
          : getTierPrice(selectedTier, 'monthly'),
      is_paused_tomorrow: false,
      referral_code_used: appliedReferral?.code,
      gym_partner_id: appliedReferral?.gym_partner_id,
      delivered_today: false,
      cooler_bag_collected: false,
      active: true,
      start_date: new Date().toISOString().slice(0, 10),
      commission_month_index: 1,
    };

    onCreateSubscription(newSub, appliedReferral?.code);
    setConfirmedSub(newSub);
  };

  if (confirmedSub) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-8 sm:p-10 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-3xl font-bold text-slate-900">
            Subscription Added to Tomorrow&apos;s Kitchen Tally
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Welcome, <span className="font-semibold text-slate-900">{confirmedSub.customer_name}</span>. Your first insulated bag for{' '}
            <span className="font-semibold text-slate-900">{confirmedSub.zone}</span> ({confirmedSub.building}) is queued for thermal labeling.
          </p>
        </div>
        <div className="mx-auto max-w-sm rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-1.5 font-mono-tabular">
          <div className="flex justify-between"><span className="text-slate-500">Order ID</span><span className="font-semibold">{confirmedSub.id}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Plan</span><span className="font-semibold">{confirmedSub.is_couple ? `COUPLE (${confirmedSub.couple_combo?.replace('_', ' + ')})` : confirmedSub.tier}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Promo Code</span><span className="font-semibold">{confirmedSub.referral_code_used || 'None'}</span></div>
          <div className="flex justify-between border-t border-slate-200 pt-1.5"><span className="text-slate-500">Total Payable</span><span className="font-bold text-emerald-700">{formatINR(finalTotal)}</span></div>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoToMenu}
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Preview Tomorrow&apos;s Menu
          </button>
          <button
            type="button"
            onClick={() => setConfirmedSub(null)}
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Configure Another Plan
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* AI Macro Onboarding Calculator */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
              <Calculator className="h-3.5 w-3.5" />
              AI Macro Onboarding
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold text-slate-900">
              Find your exact daily calorie &amp; protein tier
            </h2>
          </div>
          <p className="text-xs text-slate-500">Mifflin-St Jeor + Indian protein coaching</p>
        </div>

        <form onSubmit={handleCalculateMacros} className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Height (cm)</span>
            <input
              type="number"
              min={120}
              max={230}
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono-tabular focus:border-slate-900 focus:outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Weight (kg)</span>
            <input
              type="number"
              min={35}
              max={220}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono-tabular focus:border-slate-900 focus:outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Age</span>
            <input
              type="number"
              min={14}
              max={90}
              value={age}
              onChange={(e) => setAge(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono-tabular focus:border-slate-900 focus:outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Gender</span>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'male' | 'female')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Activity</span>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as 'sedentary' | 'light' | 'moderate' | 'intense')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="sedentary">Desk job</option>
              <option value="light">1–2x gym/wk</option>
              <option value="moderate">3–5x gym/wk</option>
              <option value="intense">6x+ / athlete</option>
            </select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">Goal</span>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as 'cut' | 'lean' | 'bulk')}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="cut">Fat Loss (Cut)</option>
              <option value="lean">Lean Fit</option>
              <option value="bulk">Muscle Gain (Bulk)</option>
            </select>
          </label>

          <div className="col-span-2 sm:col-span-3 lg:col-span-6 flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="submit"
              disabled={calcLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 min-h-[44px] cursor-pointer"
            >
              {calcLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
              {calcLoading ? 'Calculating with AI...' : 'Compute My Macros'}
            </button>
            {calcError && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {calcError}
              </p>
            )}
          </div>
        </form>

        {calcResult && (
          <div className="mt-6 rounded-2xl bg-slate-900 p-5 sm:p-6 text-white space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-xs text-emerald-400 font-medium">Recommended tier</p>
                <h3 className="font-display text-3xl font-bold">
                  {PLAN_PRICING[calcResult.recommendedTier].name}
                </h3>
              </div>
              <p className="font-mono-tabular text-sm text-slate-300">
                BMR {calcResult.bmr} · TDEE {calcResult.tdee} kcal
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-tabular">
              <div className="rounded-xl bg-slate-800 p-3">
                <p className="text-[11px] text-slate-400">Calories</p>
                <p className="text-lg font-bold text-white">{calcResult.targetCalories} kcal</p>
              </div>
              <div className="rounded-xl bg-slate-800 p-3">
                <p className="text-[11px] text-slate-400">Protein</p>
                <p className="text-lg font-bold text-emerald-400">{calcResult.proteinGrams}g</p>
              </div>
              <div className="rounded-xl bg-slate-800 p-3">
                <p className="text-[11px] text-slate-400">Carbs</p>
                <p className="text-lg font-bold text-white">{calcResult.carbsGrams}g</p>
              </div>
              <div className="rounded-xl bg-slate-800 p-3">
                <p className="text-[11px] text-slate-400">Fat</p>
                <p className="text-lg font-bold text-white">{calcResult.fatGrams}g</p>
              </div>
            </div>

            <div className="space-y-1 text-sm text-slate-300">
              <p><strong className="text-white">Why this fits:</strong> {calcResult.rationale}</p>
              <p><strong className="text-emerald-300">Coach tip:</strong> {calcResult.indianDietTip}</p>
            </div>
          </div>
        )}
      </section>

      {/* Plan Selection Mode Toggle */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex rounded-xl bg-slate-200/80 p-1 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setPlanMode('single')}
              className={`flex-1 sm:flex-none rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                planMode === 'single' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Individual Plan
            </button>
            <button
              type="button"
              onClick={() => setPlanMode('couple')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                planMode === 'couple' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <HeartHandshake className="h-4 w-4 text-emerald-600" />
              Power Couple Bag
            </button>
          </div>

          {planMode === 'single' && (
            <div className="inline-flex rounded-xl bg-slate-200/80 p-1 w-full sm:w-auto">
              {(['intro', 'weekly', 'monthly'] as BillingCycle[]).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setBilling(cycle)}
                  className={`flex-1 sm:flex-none rounded-lg px-3.5 py-2 text-xs font-semibold capitalize transition cursor-pointer whitespace-nowrap ${
                    billing === cycle ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cycle === 'intro' ? 'Intro Day' : cycle === 'weekly' ? 'Weekly (6d)' : `Monthly (${cycleDays}d)`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Individual Tiers */}
        {planMode === 'single' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['CUT', 'LEAN', 'BULK'] as PlanTier[]).map((tier) => {
              const plan = PLAN_PRICING[tier];
              const active = selectedTier === tier;
              const isRec = calcResult?.recommendedTier === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onSelectTier(tier)}
                  className={`text-left rounded-2xl p-6 transition cursor-pointer border ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className={active ? 'text-emerald-400 font-semibold' : 'text-slate-500 font-medium'}>
                      {tier}
                    </span>
                    {isRec && (
                      <span className={active ? 'text-amber-300 font-semibold' : 'text-emerald-700 font-semibold'}>
                        AI Recommended
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-bold">{plan.name}</h3>
                  <p className={`mt-1 text-xs leading-relaxed ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {plan.subtitle}
                  </p>
                  <div className={`mt-4 pt-4 border-t text-xs font-mono-tabular space-y-1 ${active ? 'border-slate-700 text-slate-200' : 'border-slate-100 text-slate-700'}`}>
                    <div className="flex justify-between"><span>Calories</span><span>{plan.kcalRange}</span></div>
                    <div className="flex justify-between"><span>Protein</span><span className={active ? 'text-emerald-400 font-bold' : 'text-emerald-700 font-bold'}>{plan.proteinRange}</span></div>
                    <div className="flex justify-between"><span>Per day</span><span>{formatINR(Math.round(getTierPrice(tier, 'monthly') / cycleDays))}/day</span></div>
                  </div>
                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="font-mono-tabular text-2xl font-bold">
                      {formatINR(getTierPrice(tier, billing))}
                    </span>
                    <span className={`text-xs ${active ? 'text-slate-400' : 'text-slate-500'}`}>
                      {billing === 'intro' ? '1 day trial' : billing === 'weekly' ? '6 days' : `${cycleDays} days`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          /* Power Couple Builder */
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['CUT_CUT', 'CUT_LEAN', 'LEAN_BULK'] as CoupleCombo[]).map((comboKey) => {
                const c = COUPLE_PLANS[comboKey];
                const active = coupleCombo === comboKey;
                const liveCouplePrice = getCouplePrice(comboKey);
                const liveSeparate = getTierPrice(c.partnerA, 'monthly') + getTierPrice(c.partnerB, 'monthly');
                const liveSavings = Math.max(0, liveSeparate - liveCouplePrice);
                return (
                  <button
                    key={comboKey}
                    type="button"
                    onClick={() => setCoupleCombo(comboKey)}
                    className={`text-left rounded-2xl p-6 transition cursor-pointer border ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                        : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className={active ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                        2 Goals · 1 Shared Bag
                      </span>
                      {c.tag && (
                        <span className={active ? 'text-amber-300 font-semibold' : 'text-amber-700 font-semibold'}>
                          {c.tag}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-3xl font-bold">{c.label}</h3>
                    <p className={`mt-2 text-xs font-mono-tabular ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                      Save {formatINR(liveSavings)}/mo vs separate ({formatINR(liveSeparate)})
                    </p>
                    <div className="mt-4 pt-4 border-t border-slate-700/30 flex items-baseline justify-between">
                      <span className="font-mono-tabular text-2xl font-bold">{formatINR(liveCouplePrice)}</span>
                      <span className={`text-xs ${active ? 'text-slate-400' : 'text-slate-500'}`}>/month ({cycleDays}d)</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-500">
                  Partner A (Label: HIS) · {COUPLE_PLANS[coupleCombo].partnerA}
                </p>
                <input
                  type="text"
                  value={partnerAName}
                  onChange={(e) => setPartnerAName(e.target.value)}
                  placeholder="Partner A name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  {(['chicken_egg', 'egg_only', 'veg_paneer_soya'] as DietPreference[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPartnerADiet(opt)}
                      className={`rounded-lg px-2 py-2 text-[11px] font-semibold border transition cursor-pointer ${
                        partnerADiet === opt ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {opt === 'chicken_egg' ? 'Chicken/Egg' : opt === 'egg_only' ? 'Egg Only' : 'Veg/Paneer'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-4 md:pt-0 md:pl-5 border-t md:border-t-0 md:border-l border-slate-100">
                <p className="text-xs font-semibold text-slate-500">
                  Partner B (Label: HERS) · {COUPLE_PLANS[coupleCombo].partnerB}
                </p>
                <input
                  type="text"
                  value={partnerBName}
                  onChange={(e) => setPartnerBName(e.target.value)}
                  placeholder="Partner B name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  {(['chicken_egg', 'egg_only', 'veg_paneer_soya'] as DietPreference[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPartnerBDiet(opt)}
                      className={`rounded-lg px-2 py-2 text-[11px] font-semibold border transition cursor-pointer ${
                        partnerBDiet === opt ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {opt === 'chicken_egg' ? 'Chicken/Egg' : opt === 'egg_only' ? 'Egg Only' : 'Veg/Paneer'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Preferences & Checkout */}
      <form onSubmit={handleConfirm} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
          <h3 className="font-display text-2xl font-bold text-slate-900">Preferences &amp; Delivery Drop</h3>

          {planMode === 'single' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">Protein Source</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['chicken_egg', 'egg_only', 'veg_paneer_soya'] as DietPreference[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDiet(opt)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer min-h-[42px] ${
                      diet === opt ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {DIET_LABELS[opt]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Kitchen Style</p>
            <div className="grid grid-cols-3 gap-2">
              {([
                { key: 'desi', label: 'Indian Desi' },
                { key: 'continental', label: 'Continental' },
                { key: 'mix', label: 'Mix Both' },
              ] as const).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStyle(opt.key)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition cursor-pointer min-h-[42px] ${
                    style === opt.key ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {planMode === 'single' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">Full Name</span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Karan Gill"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </label>
            )}
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">WhatsApp Number</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono-tabular focus:border-slate-900 focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-slate-700">Tricity Zone</span>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value as DeliveryZone)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
              >
                {DELIVERY_ZONES.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-slate-700">Society / Tower / Flat</span>
              <input
                type="text"
                required
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                placeholder="e.g. Tower D, Flat 503"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Summary & Promo */}
        <div className="lg:col-span-5 rounded-3xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <h3 className="font-display text-2xl font-bold">Order Summary</h3>

            {/* Promo box */}
            <div className="space-y-2">
              <label htmlFor="promo-code" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-emerald-400" />
                Gym Partner or Buddy Referral Code
              </label>
              <div className="flex gap-2">
                <input
                  id="promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="MMX-ZRK or BUDDY-RAHUL"
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm font-mono uppercase text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={applyPromo}
                  className="rounded-xl bg-slate-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-600 cursor-pointer whitespace-nowrap"
                >
                  Apply
                </button>
              </div>
              {promoError && <p className="text-xs text-amber-400">{promoError}</p>}
              {appliedReferral && (
                <p className="text-xs text-emerald-400">
                  Applied <strong>{appliedReferral.code}</strong>: {appliedReferral.reward_description}
                </p>
              )}
              {!appliedReferral && !promoError && (
                <p className="text-[11px] text-slate-400">
                  Active demo codes: MMX-ZRK · IRON-MOH · FIT-CHD · BUDDY-RAHUL
                </p>
              )}
            </div>

            <div className="space-y-2.5 pt-4 border-t border-slate-800 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>{planMode === 'couple' ? `Power Couple (${COUPLE_PLANS[coupleCombo].label})` : `${PLAN_PRICING[selectedTier].name} (${billing})`}</span>
                <span className="font-mono-tabular font-semibold text-white">{formatINR(basePrice)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Insulated cooler bag &amp; daily drop</span>
                <span className="font-mono-tabular text-emerald-400">Included</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Referral discount ({appliedReferral?.code})</span>
                  <span className="font-mono-tabular font-semibold">−{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-3 border-t border-slate-800">
                <span className="font-semibold">Total due</span>
                <span className="font-mono-tabular text-3xl font-bold text-white">{formatINR(finalTotal)}</span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 min-h-[48px] cursor-pointer"
          >
            Confirm Plan &amp; Queue Tomorrow&apos;s Bag
          </button>
        </div>
      </form>
    </div>
  );
};
