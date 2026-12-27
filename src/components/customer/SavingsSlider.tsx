import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { formatINR, IMAGE_ASSETS, PLAN_PRICING } from '../../data/seedData';
import type { DynamicPricingConfig, PlanTier } from '../../types/schema';

interface SavingsSliderProps {
  selectedTier: PlanTier;
  pricingConfig?: DynamicPricingConfig;
  onStartOnboarding: () => void;
  onExploreMenu: () => void;
  onOpenCoupleBuilder: () => void;
}

export const SavingsSlider: React.FC<SavingsSliderProps> = ({
  selectedTier,
  pricingConfig,
  onStartOnboarding,
  onExploreMenu,
  onOpenCoupleBuilder,
}) => {
  const [swiggySpend, setSwiggySpend] = useState(19500);
  const [cookSpend, setCookSpend] = useState(13500);
  const zeroGuiltCost = pricingConfig
    ? selectedTier === 'CUT'
      ? pricingConfig.cutMonthly
      : selectedTier === 'LEAN'
        ? pricingConfig.leanMonthly
        : pricingConfig.bulkMonthly
    : PLAN_PRICING[selectedTier].monthly;
  const startingMonthly = pricingConfig ? pricingConfig.cutMonthly : PLAN_PRICING.CUT.monthly;
  const cycleDays = pricingConfig ? pricingConfig.cycleDays : 26;
  const cutoffTime = pricingConfig ? pricingConfig.cutoffTime.replace(' IST', '') : '7:00 PM';
  const coupleCutLeanSavings = pricingConfig
    ? Math.max(0, pricingConfig.cutMonthly + pricingConfig.leanMonthly - pricingConfig.coupleCutLean)
    : 1460;
  const maxBaseline = Math.max(swiggySpend, cookSpend);
  const monthlySavingsSwiggy = swiggySpend - zeroGuiltCost;
  const annualSavings = Math.max(0, monthlySavingsSwiggy * 12);
  const cookSavings = cookSpend - zeroGuiltCost;

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="overflow-hidden rounded-3xl bg-slate-900 text-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-medium tracking-wide text-emerald-400">
                Zirakpur · Mohali · Chandigarh
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[0.98] tracking-tight text-white">
                Zero Guilt. Zero Cooking. Full-Day Protein.
              </h1>
              <p className="max-w-lg text-sm sm:text-base text-slate-300 leading-relaxed">
                Four fresh, macro-weighed Indian meals delivered daily in an insulated bag from{' '}
                <span className="font-mono-tabular font-semibold text-white">{formatINR(startingMonthly)}/mo</span> ({cycleDays} days). Cheaper than ordering on Swiggy/Zomato or hiring a cook plus groceries.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartOnboarding}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 min-h-[44px] cursor-pointer whitespace-nowrap"
              >
                Calculate My Macros
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onExploreMenu}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 min-h-[44px] cursor-pointer whitespace-nowrap"
              >
                View 7-Day Menu
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[340px] lg:min-h-full bg-slate-800">
            <img
              src={IMAGE_ASSETS.hero}
              alt="Four Zero Guilt matte-black meal prep trays beside an insulated cooler bag"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent lg:bg-gradient-to-r lg:from-slate-900/50 lg:via-transparent lg:to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-100">
              <span>Morning Salad · Lunch · Snack + Stevia Dessert · Dinner</span>
              <span className="font-mono-tabular font-semibold text-emerald-300 hidden sm:inline">95–165g Protein/day</span>
            </div>
          </div>
        </div>
      </section>

      {/* Key Metrics Row (Full Width below hero) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl bg-slate-200 border border-slate-200">
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Starting monthly</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">{formatINR(startingMonthly)}</p>
          <p className="mt-0.5 text-xs text-slate-500">{formatINR(Math.round(startingMonthly / cycleDays))}/day · {cycleDays} days</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Daily meals</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">4 Trays</p>
          <p className="mt-0.5 text-xs text-slate-500">Zero cooking or dishes</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Daily cutoff</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">{cutoffTime}</p>
          <p className="mt-0.5 text-xs text-slate-500">1-tap skip for tomorrow</p>
        </div>
        <div className="bg-white p-5">
          <p className="text-xs text-slate-500">Couple bag savings</p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-700">{formatINR(coupleCutLeanSavings)}/mo</p>
          <p className="mt-0.5 text-xs text-slate-500">2 goals, 1 cooler bag</p>
        </div>
      </section>

      {/* Interactive Monthly Spend Comparison Slider */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-emerald-700">Interactive cost breakdown</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-slate-900">
              See how much you save every month
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Comparing against your <span className="font-semibold text-slate-800">{PLAN_PRICING[selectedTier].name}</span> plan ({formatINR(zeroGuiltCost)}/mo)
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Sliders */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="swiggy-slider" className="text-sm font-semibold text-slate-800">
                  Your Swiggy / Zomato monthly spend
                </label>
                <span className="font-mono-tabular text-base font-bold text-slate-900">{formatINR(swiggySpend)}</span>
              </div>
              <input
                id="swiggy-slider"
                type="range"
                min={15000}
                max={25000}
                step={500}
                value={swiggySpend}
                onChange={(e) => setSwiggySpend(Number(e.target.value))}
                className="zg-slider w-full"
              />
              <div className="mt-1.5 flex justify-between text-[11px] font-mono-tabular text-slate-400">
                <span>₹15,000</span>
                <span>₹20,000</span>
                <span>₹25,000</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="cook-slider" className="text-sm font-semibold text-slate-800">
                  Cook salary + groceries + gas
                </label>
                <span className="font-mono-tabular text-base font-bold text-slate-900">{formatINR(cookSpend)}</span>
              </div>
              <input
                id="cook-slider"
                type="range"
                min={12500}
                max={19000}
                step={500}
                value={cookSpend}
                onChange={(e) => setCookSpend(Number(e.target.value))}
                className="zg-slider w-full"
              />
              <div className="mt-1.5 flex justify-between text-[11px] font-mono-tabular text-slate-400">
                <span>₹12,500</span>
                <span>₹15,500</span>
                <span>₹19,000</span>
              </div>
            </div>

            {/* Visual comparison bars */}
            <div className="space-y-4 pt-2">
              {[
                { label: 'Swiggy / Zomato', amount: swiggySpend, note: 'High oil, hidden calories', barClass: 'bg-slate-400' },
                { label: 'Cook + Groceries', amount: cookSpend, note: 'Bazar runs, no macro accuracy', barClass: 'bg-amber-500' },
                { label: `Zero Guilt (${selectedTier})`, amount: zeroGuiltCost, note: '4 fresh meals · Exact macros', barClass: 'bg-emerald-600' },
              ].map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-semibold text-slate-900">
                      {row.label} <span className="font-normal text-slate-400">· {row.note}</span>
                    </span>
                    <span className="font-mono-tabular font-bold text-slate-900">{formatINR(row.amount)}/mo</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${row.barClass}`}
                      style={{ width: `${Math.min(100, (row.amount / maxBaseline) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Savings readout */}
          <div className="lg:col-span-6 rounded-2xl bg-slate-900 p-6 sm:p-8 text-white space-y-6">
            <div>
              <p className="text-xs text-emerald-400 font-medium">You keep in your pocket</p>
              <p className="mt-1 font-display text-5xl sm:text-6xl font-extrabold text-white tabular-nums">
                {formatINR(Math.max(0, monthlySavingsSwiggy))}
                <span className="ml-1 text-xl font-sans font-medium text-slate-400">/mo</span>
              </p>
              <p className="mt-2 text-sm text-slate-300">
                That is <span className="font-mono-tabular font-bold text-emerald-300">{formatINR(annualSavings)}</span> saved every year vs. Swiggy/Zomato
                {cookSavings > 0 ? ` — and ${formatINR(cookSavings)}/mo less than a home cook + groceries.` : '.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-800 text-xs text-slate-300">
              <div className="flex items-start gap-2">
                <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Egg-driven protein &amp; mustard-oil desi cooking</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Morning thermal-bag doorstep drop</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Independent HIS / HERS couple bag options</span>
              </div>
              <div className="flex items-start gap-2">
                <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Stevia sugar-free evening dessert daily</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onStartOnboarding}
                className="flex-1 min-w-[160px] rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition cursor-pointer"
              >
                Pick My Plan
              </button>
              <button
                type="button"
                onClick={onOpenCoupleBuilder}
                className="flex-1 min-w-[160px] rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition cursor-pointer"
              >
                Power Couple Bag
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
