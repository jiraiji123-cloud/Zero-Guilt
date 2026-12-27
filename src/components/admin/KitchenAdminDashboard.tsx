import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  ClipboardList,
  Lock,
  Printer,
  Shuffle,
  Square,
  ThumbsUp,
  Truck,
  Unlock,
} from 'lucide-react';
import { DELIVERY_ZONES, DIET_SHORT_LABELS } from '../../data/seedData';
import type {
  DeliveryZone,
  DietPreference,
  Meal,
  MealVote,
  PlanTier,
  Subscription,
} from '../../types/schema';

interface KitchenAdminDashboardProps {
  subscriptions: Subscription[];
  meals: Meal[];
  votes: MealVote[];
  onToggleDelivered: (subId: string) => void;
  onToggleBagCollected: (subId: string) => void;
  onToggleLockMeal: (mealId: string) => void;
  onShuffleNextWeek: () => void;
}

type AdminTab = 'tally' | 'votes' | 'labels' | 'routes';

interface ThermalLabelData {
  id: string;
  tier: PlanTier;
  partnerFlag: string | null;
  customerName: string;
  zone: DeliveryZone;
  building: string;
  slotLabel: string;
  dishName: string;
  kcal: number;
  protein: number;
  weightGrams: number;
  diet: DietPreference;
}

export const KitchenAdminDashboard: React.FC<KitchenAdminDashboardProps> = ({
  subscriptions,
  meals,
  votes,
  onToggleDelivered,
  onToggleBagCollected,
  onToggleLockMeal,
  onShuffleNextWeek,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('tally');
  const [labelZoneFilter, setLabelZoneFilter] = useState<'ALL' | DeliveryZone>('ALL');
  const [labelSlotFilter, setLabelSlotFilter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [shuffleToast, setShuffleToast] = useState(false);

  // Tomorrow's menu day = index 1 (Tue)
  const tomorrowMeals = useMemo(
    () => meals.filter((m) => m.day_index === 1).sort((a, b) => a.slot_number - b.slot_number),
    [meals]
  );

  // Live 7:00 PM Auto-Tally calculation
  const tally = useMemo(() => {
    const activeSubs = subscriptions.filter((s) => s.active && !s.is_paused_tomorrow);
    const pausedCount = subscriptions.filter((s) => s.active && s.is_paused_tomorrow).length;

    const tierCounts: Record<PlanTier, number> = { CUT: 0, LEAN: 0, BULK: 0 };
    const proteinCounts: Record<DietPreference, number> = {
      chicken_egg: 0,
      egg_only: 0,
      veg_paneer_soya: 0,
    };

    let eggs = 0;
    let chickenG = 0;
    let paneerG = 0;
    let soyaG = 0;
    let dalBeansG = 0;
    let activeTrays = 0;

    for (const sub of activeSubs) {
      for (const member of sub.members) {
        tierCounts[member.tier] += 1;
        proteinCounts[member.diet] += 1;
        const scale = member.tier === 'BULK' ? 1.45 : member.tier === 'LEAN' ? 1.2 : 1.0;

        for (const meal of tomorrowMeals) {
          const variant = meal.variants[member.diet];
          activeTrays += 1;
          eggs += Math.round(variant.raw_eggs_per_serving * (member.tier === 'BULK' ? 1.25 : 1));
          chickenG += variant.raw_chicken_g_per_serving * scale;
          paneerG += variant.raw_paneer_g_per_serving * scale;
          soyaG += variant.raw_soya_g_per_serving * scale;
          dalBeansG += variant.raw_dal_beans_g_per_serving * scale;
        }
      }
    }

    return {
      activeBags: activeSubs.length,
      singleBags: activeSubs.filter((s) => !s.is_couple).length,
      coupleBags: activeSubs.filter((s) => s.is_couple).length,
      pausedCount,
      activeTrays,
      tierCounts,
      proteinCounts,
      rawPrep: {
        eggsToBoil: eggs,
        chickenKg: (chickenG / 1000).toFixed(2),
        paneerKg: (paneerG / 1000).toFixed(2),
        soyaKg: (soyaG / 1000).toFixed(2),
        dalBeansKg: (dalBeansG / 1000).toFixed(2),
      },
    };
  }, [subscriptions, tomorrowMeals]);

  // Thermal labels for NIIMBOT B1 (50x30mm)
  const thermalLabels: ThermalLabelData[] = useMemo(() => {
    const activeSubs = subscriptions.filter((s) => s.active && !s.is_paused_tomorrow);
    const list: ThermalLabelData[] = [];
    for (const sub of activeSubs) {
      if (labelZoneFilter !== 'ALL' && sub.zone !== labelZoneFilter) continue;
      for (const member of sub.members) {
        for (const meal of tomorrowMeals) {
          if (labelSlotFilter !== 0 && meal.slot_number !== labelSlotFilter) continue;
          const variant = meal.variants[member.diet];
          const macros = variant.macros_by_tier[member.tier];
          list.push({
            id: `${sub.id}_${member.label}_${meal.id}`,
            tier: member.tier,
            partnerFlag: sub.is_couple ? member.label : null,
            customerName: sub.is_couple ? member.name : sub.customer_name,
            zone: sub.zone,
            building: sub.building,
            slotLabel: meal.slot_label,
            dishName: variant.name,
            kcal: macros.kcal,
            protein: macros.protein,
            weightGrams: macros.weightGrams,
            diet: member.diet,
          });
        }
      }
    }
    return list;
  }, [subscriptions, tomorrowMeals, labelZoneFilter, labelSlotFilter]);

  // Crowd Favorite Voting Summary
  const rankedDishes = useMemo(() => {
    return meals
      .map((meal) => {
        const mealVotes = votes.filter((v) => v.meal_id === meal.id);
        const reReq = mealVotes.filter((v) => v.vote === 're_request').length;
        const okay = mealVotes.filter((v) => v.vote === 'okay').length;
        const skip = mealVotes.filter((v) => v.vote === 'skip').length;
        return {
          meal,
          reReq,
          okay,
          skip,
          score: reReq * 2 + okay - skip * 2,
          total: mealVotes.length,
        };
      })
      .filter((row) => row.total > 0 || row.meal.is_locked_next_week)
      .sort((a, b) => b.score - a.score || b.reReq - a.reReq);
  }, [meals, votes]);

  const handleShuffle = () => {
    onShuffleNextWeek();
    setShuffleToast(true);
    setTimeout(() => setShuffleToast(false), 2200);
  };

  const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'tally', label: '7 PM Auto-Tally', icon: ClipboardList },
    { id: 'votes', label: 'Crowd Favorites', icon: ThumbsUp },
    { id: 'labels', label: 'NIIMBOT B1 Labels', icon: Printer },
    { id: 'routes', label: 'Delivery & Bags', icon: Truck },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Sidebar Nav */}
      <aside className="lg:col-span-3 rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="px-2 pt-1">
          <p className="text-xs font-medium text-slate-500">Kitchen Operations</p>
          <p className="text-xs text-slate-400">Tomorrow&apos;s prep · Cutoff 7:00 PM</p>
        </div>
        <nav className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-slate-100 px-2 text-xs font-mono-tabular space-y-1 text-slate-600">
          <div className="flex justify-between"><span>Active Bags</span><span className="font-bold text-slate-900">{tally.activeBags}</span></div>
          <div className="flex justify-between"><span>Total Trays</span><span className="font-bold text-slate-900">{tally.activeTrays}</span></div>
          <div className="flex justify-between"><span>Paused</span><span className="font-bold text-amber-700">{tally.pausedCount}</span></div>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="lg:col-span-9 space-y-6">
        {/* 1. 7:00 PM Auto-Tally */}
        {activeTab === 'tally' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-amber-700">Live after 7:00 PM cutoff</p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                  Tomorrow&apos;s Kitchen Auto-Tally
                </h1>
              </div>
              <p className="text-xs text-slate-500 font-mono-tabular">
                {tally.singleBags} single · {tally.coupleBags} couple bags · {tally.pausedCount} paused
              </p>
            </div>

            {/* Tier & Protein Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                <h2 className="text-sm font-bold text-slate-900">Meal Plan Tiers (Persons)</h2>
                <div className="grid grid-cols-3 gap-3 font-mono-tabular">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="font-sans text-[11px] text-slate-500">CUT</p>
                    <p className="text-2xl font-bold text-slate-900 mt-0.5">{tally.tierCounts.CUT}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="font-sans text-[11px] text-slate-500">LEAN</p>
                    <p className="text-2xl font-bold text-emerald-700 mt-0.5">{tally.tierCounts.LEAN}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="font-sans text-[11px] text-slate-500">BULK</p>
                    <p className="text-2xl font-bold text-slate-900 mt-0.5">{tally.tierCounts.BULK}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Couple insulated bags packed together: <strong className="font-mono-tabular text-slate-900">{tally.coupleBags} bags</strong> (labeled HIS / HERS).
                </p>
              </section>

              <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
                <h2 className="text-sm font-bold text-slate-900">Protein Split (Persons)</h2>
                <div className="space-y-3">
                  {([
                    { key: 'chicken_egg', label: 'Chicken + Egg', count: tally.proteinCounts.chicken_egg, color: 'bg-slate-900' },
                    { key: 'egg_only', label: 'Egg Only', count: tally.proteinCounts.egg_only, color: 'bg-amber-500' },
                    { key: 'veg_paneer_soya', label: 'Veg / Paneer-Soya', count: tally.proteinCounts.veg_paneer_soya, color: 'bg-emerald-600' },
                  ] as const).map((item) => {
                    const total = tally.proteinCounts.chicken_egg + tally.proteinCounts.egg_only + tally.proteinCounts.veg_paneer_soya;
                    const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
                    return (
                      <div key={item.key} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-800">{item.label}</span>
                          <span className="font-mono-tabular text-slate-600">{item.count} ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Raw Prep Procurement Checklist */}
            <section className="rounded-2xl bg-slate-900 text-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold">Total Raw Prep Required (5:00 AM Fire-Up)</h2>
                <span className="font-mono-tabular text-xs text-emerald-400">
                  {tally.activeTrays} trays to seal
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 font-mono-tabular">
                <div className="rounded-xl bg-slate-800 p-4">
                  <p className="font-sans text-[11px] text-slate-400">Eggs to boil</p>
                  <p className="text-2xl font-bold text-amber-300 mt-1">{tally.rawPrep.eggsToBoil}</p>
                  <p className="font-sans text-[10px] text-slate-400 mt-0.5">{Math.ceil(tally.rawPrep.eggsToBoil / 30)} trays (30/ea)</p>
                </div>
                <div className="rounded-xl bg-slate-800 p-4">
                  <p className="font-sans text-[11px] text-slate-400">Chicken breast</p>
                  <p className="text-2xl font-bold text-white mt-1">{tally.rawPrep.chickenKg} kg</p>
                  <p className="font-sans text-[10px] text-slate-400 mt-0.5">To marinate</p>
                </div>
                <div className="rounded-xl bg-slate-800 p-4">
                  <p className="font-sans text-[11px] text-slate-400">Low-fat paneer</p>
                  <p className="text-2xl font-bold text-white mt-1">{tally.rawPrep.paneerKg} kg</p>
                  <p className="font-sans text-[10px] text-slate-400 mt-0.5">Cube &amp; sear</p>
                </div>
                <div className="rounded-xl bg-slate-800 p-4">
                  <p className="font-sans text-[11px] text-slate-400">Soya chunks</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-1">{tally.rawPrep.soyaKg} kg</p>
                  <p className="font-sans text-[10px] text-slate-400 mt-0.5">Boil &amp; squeeze</p>
                </div>
                <div className="rounded-xl bg-slate-800 p-4">
                  <p className="font-sans text-[11px] text-slate-400">Dal &amp; sprouts</p>
                  <p className="text-2xl font-bold text-white mt-1">{tally.rawPrep.dalBeansKg} kg</p>
                  <p className="font-sans text-[10px] text-slate-400 mt-0.5">Soak overnight</p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 2. Crowd Favorite Voting Summary */}
        {activeTab === 'votes' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-emerald-700">Live subscriber feedback loop</p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                  Crowd Favorite Dishes
                </h1>
              </div>
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="h-3.5 w-3.5 text-emerald-400" />
                {shuffleToast ? 'Shuffled Unlocked Slots' : 'Shuffle Unlocked Rotation'}
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Dish (Chicken / Main)</th>
                      <th className="px-3 py-3 font-semibold">Slot</th>
                      <th className="px-3 py-3 font-semibold text-right">Re-req</th>
                      <th className="px-3 py-3 font-semibold text-right">Okay</th>
                      <th className="px-3 py-3 font-semibold text-right">Skip</th>
                      <th className="px-5 py-3 font-semibold text-right">Next Week</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rankedDishes.map(({ meal, reReq, okay, skip }) => (
                      <tr key={meal.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{meal.variants.chicken_egg.name}</p>
                          <p className="text-[11px] text-slate-500">{meal.day_label} · Veg: {meal.variants.veg_paneer_soya.name}</p>
                        </td>
                        <td className="px-3 py-3 font-mono-tabular text-[11px] text-slate-600 whitespace-nowrap">
                          {meal.slot_label.split(' ')[0]}
                        </td>
                        <td className="px-3 py-3 text-right font-mono-tabular font-bold text-emerald-700">{reReq}</td>
                        <td className="px-3 py-3 text-right font-mono-tabular text-slate-600">{okay}</td>
                        <td className="px-3 py-3 text-right font-mono-tabular font-semibold text-amber-700">{skip}</td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onToggleLockMeal(meal.id)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap ${
                              meal.is_locked_next_week
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {meal.is_locked_next_week ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                            {meal.is_locked_next_week ? 'Locked' : 'Lock In'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. NIIMBOT B1 Thermal Label Preview (50x30mm) */}
        {activeTab === 'labels' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">50 × 30 mm thermal roll format</p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                  NIIMBOT B1 Tray Labels
                </h1>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Printer className="h-4 w-4 text-emerald-400" />
                Print {thermalLabels.length} Labels
              </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setLabelZoneFilter('ALL')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    labelZoneFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  All Zones
                </button>
                {DELIVERY_ZONES.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setLabelZoneFilter(z)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      labelZoneFilter === z ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>

              <select
                value={labelSlotFilter}
                onChange={(e) => setLabelSlotFilter(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
              >
                <option value={0}>All 4 Slots</option>
                <option value={1}>1/4 Morning Salad</option>
                <option value={2}>2/4 Lunch</option>
                <option value={3}>3/4 Evening Snack</option>
                <option value={4}>4/4 Dinner</option>
              </select>
            </div>

            {/* Boarding-Pass Thermal Stickers Grid */}
            <div id="thermal-print-area" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {thermalLabels.slice(0, 24).map((lbl) => (
                <div
                  key={lbl.id}
                  className="thermal-label-page rounded-lg border-2 border-slate-900 bg-white p-3 font-mono text-slate-950 flex flex-col justify-between aspect-[5/3]"
                >
                  {/* Top Band */}
                  <div className="flex items-center justify-between border-b-2 border-slate-900 pb-1">
                    <span className="font-display text-sm font-extrabold tracking-wide leading-none">
                      ZERO GUILT
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold leading-none">
                      <span className="bg-slate-950 text-white px-1.5 py-0.5">{lbl.tier}</span>
                      {lbl.partnerFlag && (
                        <span className="border border-slate-950 px-1 py-0.5">{lbl.partnerFlag}</span>
                      )}
                    </div>
                  </div>

                  {/* Customer & Dish */}
                  <div className="py-1 space-y-0.5 min-w-0">
                    <div className="flex items-baseline justify-between gap-2 text-[10px] leading-tight">
                      <span className="font-bold truncate">{lbl.customerName}</span>
                      <span className="text-[9px] text-slate-600 shrink-0">{lbl.zone}</span>
                    </div>
                    <p className="text-[9px] text-slate-600 truncate">{lbl.building}</p>
                    <p className="text-[10px] font-extrabold tracking-tight pt-0.5 leading-tight truncate">
                      {lbl.slotLabel}
                    </p>
                    <p className="text-[10px] font-sans font-semibold leading-tight line-clamp-1">
                      {lbl.dishName}
                    </p>
                  </div>

                  {/* Bottom Macro & Weight Cue */}
                  <div className="flex items-center justify-between border-t border-dashed border-slate-900 pt-1 text-[9px] font-bold tabular-nums leading-none">
                    <span>{lbl.kcal} kcal | {lbl.protein}g P</span>
                    <span>{lbl.weightGrams}g · {lbl.diet === 'veg_paneer_soya' ? 'VEG' : lbl.diet === 'egg_only' ? 'EGG' : 'CHK'}</span>
                  </div>
                </div>
              ))}
            </div>
            {thermalLabels.length > 24 && (
              <p className="text-xs text-slate-500">
                Showing first 24 of {thermalLabels.length} labels. Use zone or slot filters above to print specific batches.
              </p>
            )}
          </div>
        )}

        {/* 4. Delivery Route & Cooler Bag Tracker */}
        {activeTab === 'routes' && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-500">Corridor sequence</p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                Sushma Joynest → VIP Road → Aerocity → Baltana
              </h1>
            </div>

            <div className="space-y-5">
              {DELIVERY_ZONES.map((zone, zIdx) => {
                const stops = subscriptions.filter((s) => s.active && s.zone === zone);
                const deliveredCount = stops.filter((s) => !s.is_paused_tomorrow && s.delivered_today).length;
                const activeCount = stops.filter((s) => !s.is_paused_tomorrow).length;
                const bagCount = stops.filter((s) => s.cooler_bag_collected).length;

                return (
                  <section key={zone} className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                    <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-slate-900">
                        Stop {zIdx + 1}. {zone}
                      </h2>
                      <p className="font-mono-tabular text-xs text-slate-600">
                        Delivered {deliveredCount}/{activeCount} · Bags collected {bagCount}/{stops.length}
                      </p>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {stops.map((sub) => (
                        <div
                          key={sub.id}
                          className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            sub.is_paused_tomorrow ? 'opacity-60 bg-slate-50/40' : ''
                          }`}
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-bold text-slate-900">{sub.customer_name}</span>
                              <span className="text-xs text-slate-500 font-mono-tabular">
                                {sub.is_couple ? 'Couple Bag (2×4 trays)' : `${sub.tier} · ${DIET_SHORT_LABELS[sub.diet]}`}
                              </span>
                              {sub.is_paused_tomorrow && (
                                <span className="text-xs font-semibold text-amber-700">· Paused</span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500">
                              {sub.building} · {sub.phone}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={sub.is_paused_tomorrow}
                              onClick={() => onToggleDelivered(sub.id)}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition min-h-[40px] cursor-pointer disabled:opacity-40 ${
                                sub.delivered_today
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                              }`}
                            >
                              {sub.delivered_today ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                              Delivered
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleBagCollected(sub.id)}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border transition min-h-[40px] cursor-pointer ${
                                sub.cooler_bag_collected
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                              }`}
                            >
                              {sub.cooler_bag_collected ? <CheckSquare className="h-4 w-4 text-emerald-400" /> : <Square className="h-4 w-4" />}
                              Cooler Bag
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
