import React, { useState } from 'react';
import { Clock, Flame, PauseCircle, PlayCircle, ThumbsDown, ThumbsUp, Minus } from 'lucide-react';
import { DIET_SHORT_LABELS } from '../../data/seedData';
import type { DietPreference, Meal, MealVote, MealVoteValue, PlanTier } from '../../types/schema';

interface DailyMenuViewProps {
  meals: Meal[];
  votes: MealVote[];
  currentUserId: string;
  selectedTier: PlanTier;
  isPausedTomorrow: boolean;
  onTogglePauseTomorrow: () => void;
  onVoteMeal: (mealId: string, vote: MealVoteValue) => void;
}

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DailyMenuView: React.FC<DailyMenuViewProps> = ({
  meals,
  votes,
  currentUserId,
  selectedTier,
  isPausedTomorrow,
  onTogglePauseTomorrow,
  onVoteMeal,
}) => {
  const [selectedDay, setSelectedDay] = useState(0);
  const [dietView, setDietView] = useState<DietPreference>('chicken_egg');

  const dayMeals = meals
    .filter((m) => m.day_index === selectedDay)
    .sort((a, b) => a.slot_number - b.slot_number);

  const totalKcal = dayMeals.reduce(
    (sum, m) => sum + m.variants[dietView].macros_by_tier[selectedTier].kcal,
    0
  );
  const totalProtein = dayMeals.reduce(
    (sum, m) => sum + m.variants[dietView].macros_by_tier[selectedTier].protein,
    0
  );
  const totalCarbs = dayMeals.reduce(
    (sum, m) => sum + m.variants[dietView].macros_by_tier[selectedTier].carbs,
    0
  );
  const totalFat = dayMeals.reduce(
    (sum, m) => sum + m.variants[dietView].macros_by_tier[selectedTier].fat,
    0
  );

  const getUserVote = (mealId: string): MealVoteValue | undefined => {
    return votes.find((v) => v.meal_id === mealId && v.user_id === currentUserId)?.vote;
  };

  const getReRequestCount = (mealId: string): number => {
    return votes.filter((v) => v.meal_id === mealId && v.vote === 're_request').length;
  };

  return (
    <div className="space-y-6">
      {/* 7:00 PM Cutoff Card */}
      <section
        className={`rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
          isPausedTomorrow ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'
        }`}
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            7:00 PM Cutoff · Tomorrow&apos;s Delivery
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {isPausedTomorrow ? 'Tomorrow’s insulated bag is paused' : 'Scheduled for 7:00 AM doorstep drop'}
          </h2>
          <p className="text-xs text-slate-600">
            {isPausedTomorrow
              ? 'Your day credit is safely extended and removed from tonight’s kitchen tally.'
              : 'Travelling or eating out? Pause tomorrow in one tap before 7:00 PM.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onTogglePauseTomorrow}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition min-h-[46px] whitespace-nowrap shrink-0 cursor-pointer ${
            isPausedTomorrow
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          {isPausedTomorrow ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
          {isPausedTomorrow ? 'Resume Tomorrow' : 'Pause Tomorrow'}
        </button>
      </section>

      {/* Day & Diet Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {DAY_LABELS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setSelectedDay(idx)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                selectedDay === idx
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-400'
              }`}
            >
              {label}
              {idx === 0 ? ' · Today' : idx === 1 ? ' · Tmrw' : ''}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl bg-slate-200/80 p-1 w-full md:w-auto">
          {(['chicken_egg', 'egg_only', 'veg_paneer_soya'] as DietPreference[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setDietView(opt)}
              className={`flex-1 md:flex-none rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                dietView === opt ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {DIET_SHORT_LABELS[opt]}
            </button>
          ))}
        </div>
      </div>

      {/* Day Macro Totals Bar */}
      <div className="grid grid-cols-4 gap-px overflow-hidden rounded-2xl bg-slate-200 border border-slate-200 font-mono-tabular">
        <div className="bg-white px-4 py-3">
          <p className="text-[11px] font-sans text-slate-500">{selectedTier} Calories</p>
          <p className="text-lg font-bold text-slate-900">{totalKcal}</p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[11px] font-sans text-slate-500">Protein</p>
          <p className="text-lg font-bold text-emerald-700">{totalProtein}g</p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[11px] font-sans text-slate-500">Carbs</p>
          <p className="text-lg font-bold text-slate-900">{totalCarbs}g</p>
        </div>
        <div className="bg-white px-4 py-3">
          <p className="text-[11px] font-sans text-slate-500">Fat</p>
          <p className="text-lg font-bold text-slate-900">{totalFat}g</p>
        </div>
      </div>

      {/* 4 Daily Meal Slots */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {dayMeals.map((meal) => {
          const variant = meal.variants[dietView];
          const macros = variant.macros_by_tier[selectedTier];
          const userVote = getUserVote(meal.id);
          const reReqCount = getReRequestCount(meal.id);

          return (
            <article key={meal.id} className="overflow-hidden rounded-2xl bg-white border border-slate-200 flex flex-col">
              <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                <img
                  src={meal.image_url}
                  alt={variant.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                  <div>
                    <p className="text-[11px] font-mono-tabular font-semibold tracking-wide text-emerald-300">
                      {meal.slot_label} · {meal.time_hint}
                    </p>
                    <h3 className="text-lg font-bold leading-snug">{variant.name}</h3>
                  </div>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      <Flame className="h-3.5 w-3.5" />
                      {meal.spice_level}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{meal.style}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{macros.weightGrams}g tray</span>
                    {meal.is_locked_next_week && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-emerald-700">Locked favorite</span>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-slate-600">{variant.egg_driven_note}</p>

                  <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 font-mono-tabular text-xs">
                    <div>
                      <span className="text-slate-400 block font-sans text-[10px]">kcal</span>
                      <span className="font-bold text-slate-900">{macros.kcal}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-sans text-[10px]">Protein</span>
                      <span className="font-bold text-emerald-700">{macros.protein}g</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-sans text-[10px]">Carbs</span>
                      <span className="font-bold text-slate-900">{macros.carbs}g</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block font-sans text-[10px]">Fat</span>
                      <span className="font-bold text-slate-900">{macros.fat}g</span>
                    </div>
                  </div>
                </div>

                {/* One-tap Rating Loop */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => onVoteMeal(meal.id, 're_request')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-semibold border transition min-h-[38px] cursor-pointer ${
                        userVote === 're_request'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Re-request
                    </button>
                    <button
                      type="button"
                      onClick={() => onVoteMeal(meal.id, 'okay')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-semibold border transition min-h-[38px] cursor-pointer ${
                        userVote === 'okay'
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                      Okay
                    </button>
                    <button
                      type="button"
                      onClick={() => onVoteMeal(meal.id, 'skip')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[11px] font-semibold border transition min-h-[38px] cursor-pointer ${
                        userVote === 'skip'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-amber-400'
                      }`}
                    >
                      <ThumbsDown className="h-3.5 w-3.5" />
                      Skip
                    </button>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-slate-500 whitespace-nowrap">
                    {reReqCount} loves
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
