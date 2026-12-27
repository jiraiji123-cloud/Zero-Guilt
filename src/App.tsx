import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  ChefHat,
  Dumbbell,
  Home,
  SlidersHorizontal,
  User as UserIcon,
  UtensilsCrossed,
} from 'lucide-react';
import {
  SEED_GYM_PARTNERS,
  SEED_MEAL_VOTES,
  SEED_MEALS,
  SEED_OUTSIDE_LOGS,
  SEED_REFERRALS,
  SEED_SUBSCRIPTIONS,
} from './data/seedData';
import type {
  AuthProfile,
  DeliveryZone,
  Meal,
  MealVote,
  MealVoteValue,
  OutsideMacroLog,
  PlanTier,
  Subscription,
  UserPreferences,
} from './types/schema';
import { ZeroGuiltLogo } from './components/ZeroGuiltLogo';
import { SavingsSlider } from './components/customer/SavingsSlider';
import { PlanBuilderCheckout } from './components/customer/PlanBuilderCheckout';
import { DailyMenuView } from './components/customer/DailyMenuView';
import { MealPhotoLogger } from './components/customer/MealPhotoLogger';
import { ProfileMembershipView } from './components/customer/ProfileMembershipView';
import { GoogleSignInModal } from './components/auth/GoogleSignInModal';
import { LegalPrivacyModal, type LegalTab } from './components/legal/LegalPrivacyModal';
import { GymPartnerDashboard } from './components/partner/GymPartnerDashboard';
import { KitchenAdminDashboard } from './components/admin/KitchenAdminDashboard';
import { OfflineIndicator, PWAInstallButton } from './components/PWAHelpers';

type AppSurface = 'customer' | 'operator';
type OperatorTab = 'gym_partner' | 'admin';
type CustomerTab = 'home' | 'menu' | 'plans' | 'logger' | 'profile';

const STORAGE_KEY = 'zero_guilt_state_v2';
const DEFAULT_USER_ID = 'u_demo';

const DEFAULT_PREFERENCES: UserPreferences = {
  morning_drop_alerts: true,
  cutoff_7pm_reminder: true,
  cooler_bag_reminder: true,
  allergy_notes: '',
  delivery_instructions: '',
};

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function App() {
  const saved = loadSavedState();

  const [surface, setSurface] = useState<AppSurface>('customer');
  const [operatorTab, setOperatorTab] = useState<OperatorTab>('gym_partner');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('home');
  const [planBuilderInitialMode, setPlanBuilderInitialMode] = useState<'single' | 'couple'>('single');
  const [selectedTier, setSelectedTier] = useState<PlanTier>(saved?.selectedTier || 'LEAN');

  const [authProfile, setAuthProfile] = useState<AuthProfile | null>(saved?.authProfile || null);
  const [preferences, setPreferences] = useState<UserPreferences>(
    saved?.preferences || DEFAULT_PREFERENCES
  );
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(
    saved?.subscriptions || SEED_SUBSCRIPTIONS
  );
  const [meals, setMeals] = useState<Meal[]>(saved?.meals || SEED_MEALS);
  const [votes, setVotes] = useState<MealVote[]>(saved?.votes || SEED_MEAL_VOTES);
  const [outsideLogs, setOutsideLogs] = useState<OutsideMacroLog[]>(
    saved?.outsideLogs || SEED_OUTSIDE_LOGS
  );
  const [referrals] = useState(SEED_REFERRALS);
  const [partners] = useState(SEED_GYM_PARTNERS);

  const [signInOpen, setSignInOpen] = useState(false);
  const [legalState, setLegalState] = useState<{ open: boolean; tab: LegalTab }>({
    open: false,
    tab: 'privacy',
  });

  // Persist locally (structured cleanly for drop-in Supabase tables later)
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          selectedTier,
          authProfile,
          preferences,
          subscriptions,
          meals,
          votes,
          outsideLogs,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedTier, authProfile, preferences, subscriptions, meals, votes, outsideLogs]);

  const activeUserId = authProfile?.id || DEFAULT_USER_ID;
  const demoCustomerSub =
    subscriptions.find((s) => s.user_id === activeUserId || s.user_id === DEFAULT_USER_ID) ||
    subscriptions[0];

  const handleTogglePauseTomorrow = () => {
    if (!demoCustomerSub) return;
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === demoCustomerSub.id
          ? { ...s, is_paused_tomorrow: !s.is_paused_tomorrow, pause_updated_at: 'Just now' }
          : s
      )
    );
  };

  const handleUpdateSubscriptionAddress = (
    subId: string,
    zone: DeliveryZone,
    building: string,
    phone: string
  ) => {
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === subId ? { ...s, zone, building, phone } : s))
    );
    if (authProfile) {
      setAuthProfile({ ...authProfile, phone });
    }
  };

  const handleVoteMeal = (mealId: string, voteValue: MealVoteValue) => {
    setVotes((prev) => {
      const existing = prev.find((v) => v.meal_id === mealId && v.user_id === activeUserId);
      if (existing) {
        return prev.map((v) => (v.id === existing.id ? { ...v, vote: voteValue } : v));
      }
      return [
        ...prev,
        {
          id: `v_${Date.now()}`,
          meal_id: mealId,
          user_id: activeUserId,
          vote: voteValue,
          created_at: new Date().toISOString().slice(0, 10),
        },
      ];
    });
  };

  const handleCreateSubscription = (newSub: Subscription) => {
    const ownedSub: Subscription = authProfile
      ? { ...newSub, user_id: authProfile.id, customer_name: newSub.is_couple ? newSub.customer_name : authProfile.name }
      : newSub;
    setSubscriptions((prev) => [ownedSub, ...prev]);
  };

  const handleToggleDelivered = (subId: string) => {
    setSubscriptions((prev) =>
      prev.map((s) => (s.id === subId ? { ...s, delivered_today: !s.delivered_today } : s))
    );
  };

  const handleToggleBagCollected = (subId: string) => {
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === subId ? { ...s, cooler_bag_collected: !s.cooler_bag_collected } : s
      )
    );
  };

  const handleToggleLockMeal = (mealId: string) => {
    setMeals((prev) =>
      prev.map((m) =>
        m.id === mealId ? { ...m, is_locked_next_week: !m.is_locked_next_week } : m
      )
    );
  };

  const handleShuffleNextWeek = () => {
    setMeals((prev) => {
      const updated = [...prev];
      for (const slotNum of [1, 2, 3, 4] as const) {
        const indices = updated
          .map((m, idx) => ({ m, idx }))
          .filter(({ m }) => m.slot_number === slotNum && !m.is_locked_next_week && m.day_index > 0);
        if (indices.length < 2) continue;
        const rotatedVariants = indices.map(({ m }) => m.variants);
        const first = rotatedVariants.shift()!;
        rotatedVariants.push(first);
        indices.forEach(({ idx }, i) => {
          updated[idx] = { ...updated[idx], variants: rotatedVariants[i] };
        });
      }
      return updated;
    });
  };

  const handleAddOutsideLog = (log: OutsideMacroLog) => {
    setOutsideLogs((prev) => [log, ...prev]);
  };

  const handleDeleteOutsideLog = (id: string) => {
    setOutsideLogs((prev) => prev.filter((l) => l.id !== id));
  };

  const handleExportData = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      profile: authProfile,
      preferences,
      selectedTier,
      active_subscription: demoCustomerSub,
      outside_macro_logs: outsideLogs,
      meal_votes: votes.filter((v) => v.user_id === activeUserId),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zero-guilt-my-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccountData = () => {
    setAuthProfile(null);
    setPreferences(DEFAULT_PREFERENCES);
    setOutsideLogs([]);
    setVotes(SEED_MEAL_VOTES);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const openPlans = (mode: 'single' | 'couple') => {
    setSurface('customer');
    setPlanBuilderInitialMode(mode);
    setCustomerTab('plans');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openOperator = (tab: OperatorTab) => {
    setOperatorTab(tab);
    setSurface('operator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLegal = (tab: LegalTab) => {
    setLegalState({ open: true, tab });
  };

  const CUSTOMER_NAV: { id: CustomerTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
    { id: 'plans', label: 'Plans', icon: SlidersHorizontal },
    { id: 'logger', label: 'AI Log', icon: Camera },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      {/* Clean Consumer Top Bar (or Operator Bar when in Operator Portal) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => {
              setSurface('customer');
              setCustomerTab('home');
            }}
            className="cursor-pointer shrink-0"
          >
            <ZeroGuiltLogo size="sm" />
          </button>

          {surface === 'customer' ? (
            <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
              {CUSTOMER_NAV.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCustomerTab(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1 transition cursor-pointer border-b-2 ${
                    customerTab === item.id
                      ? 'text-slate-900 border-emerald-600'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          ) : (
            <div className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setOperatorTab('gym_partner')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  operatorTab === 'gym_partner' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Dumbbell className="h-3.5 w-3.5 text-emerald-600" />
                Gym Partners
              </button>
              <button
                type="button"
                onClick={() => setOperatorTab('admin')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  operatorTab === 'admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ChefHat className="h-3.5 w-3.5 text-emerald-600" />
                Kitchen &amp; Labels
              </button>
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {surface === 'customer' ? (
              <>
                <PWAInstallButton compact />
                {authProfile ? (
                  <button
                    type="button"
                    onClick={() => setCustomerTab('profile')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 hover:bg-slate-50 transition whitespace-nowrap cursor-pointer min-h-[38px]"
                  >
                    <span className="h-6 w-6 rounded-md bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {authProfile.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline">{authProfile.name.split(' ')[0]}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSignInOpen(true)}
                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 transition whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
                  >
                    Sign In
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => setSurface('customer')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 transition whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Customer App
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Operator Tab Switcher (only shown inside Operator Portal) */}
      {surface === 'operator' && (
        <div className="md:hidden max-w-7xl w-full mx-auto px-4 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/80">
            <button
              type="button"
              onClick={() => setOperatorTab('gym_partner')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
                operatorTab === 'gym_partner' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Dumbbell className="h-3.5 w-3.5 text-emerald-600" />
              Gym Partners
            </button>
            <button
              type="button"
              onClick={() => setOperatorTab('admin')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
                operatorTab === 'admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <ChefHat className="h-3.5 w-3.5 text-emerald-600" />
              Kitchen &amp; Labels
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={`flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 ${
          surface === 'customer' ? 'pb-24 md:pb-12' : 'pb-12'
        }`}
      >
        {surface === 'customer' && customerTab === 'home' && (
          <SavingsSlider
            selectedTier={selectedTier}
            onStartOnboarding={() => openPlans('single')}
            onExploreMenu={() => setCustomerTab('menu')}
            onOpenCoupleBuilder={() => openPlans('couple')}
          />
        )}

        {surface === 'customer' && customerTab === 'plans' && (
          <PlanBuilderCheckout
            key={planBuilderInitialMode}
            referrals={referrals}
            selectedTier={selectedTier}
            onSelectTier={setSelectedTier}
            initialMode={planBuilderInitialMode}
            onCreateSubscription={handleCreateSubscription}
            onGoToMenu={() => setCustomerTab('menu')}
          />
        )}

        {surface === 'customer' && customerTab === 'menu' && (
          <DailyMenuView
            meals={meals}
            votes={votes}
            currentUserId={activeUserId}
            selectedTier={selectedTier}
            isPausedTomorrow={demoCustomerSub?.is_paused_tomorrow ?? false}
            onTogglePauseTomorrow={handleTogglePauseTomorrow}
            onVoteMeal={handleVoteMeal}
          />
        )}

        {surface === 'customer' && customerTab === 'logger' && (
          <MealPhotoLogger
            selectedTier={selectedTier}
            outsideLogs={outsideLogs}
            onAddLog={handleAddOutsideLog}
            onDeleteLog={handleDeleteOutsideLog}
          />
        )}

        {surface === 'customer' && customerTab === 'profile' && (
          <ProfileMembershipView
            authProfile={authProfile}
            subscription={demoCustomerSub}
            preferences={preferences}
            onOpenSignIn={() => setSignInOpen(true)}
            onSignOut={() => setAuthProfile(null)}
            onUpdateSubscriptionAddress={handleUpdateSubscriptionAddress}
            onTogglePauseTomorrow={handleTogglePauseTomorrow}
            onUpdatePreferences={setPreferences}
            onOpenPlans={openPlans}
            onOpenLegal={openLegal}
            onExportData={handleExportData}
            onDeleteAccountData={handleDeleteAccountData}
            onOpenOperatorPortal={() => openOperator('gym_partner')}
          />
        )}

        {surface === 'operator' && operatorTab === 'gym_partner' && (
          <GymPartnerDashboard partners={partners} subscriptions={subscriptions} />
        )}

        {surface === 'operator' && operatorTab === 'admin' && (
          <KitchenAdminDashboard
            subscriptions={subscriptions}
            meals={meals}
            votes={votes}
            onToggleDelivered={handleToggleDelivered}
            onToggleBagCollected={handleToggleBagCollected}
            onToggleLockMeal={handleToggleLockMeal}
            onShuffleNextWeek={handleShuffleNextWeek}
          />
        )}
      </main>

      {/* Consumer Footer with Privacy, Terms, Play Store & Separate Operator Access */}
      <footer
        className={`border-t border-slate-200 bg-white mt-auto ${
          surface === 'customer' ? 'pb-20 md:pb-0' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <ZeroGuiltLogo size="sm" subtitle="Zirakpur · Mohali · Chandigarh" />
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => openLegal('privacy')}
              className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => openLegal('terms')}
              className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              Terms &amp; Refunds
            </button>
            <button
              type="button"
              onClick={() => openLegal('playstore')}
              className="hover:text-slate-900 cursor-pointer whitespace-nowrap"
            >
              Play Store Info
            </button>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">|</span>
            <button
              type="button"
              onClick={() => openOperator('gym_partner')}
              className="font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer whitespace-nowrap"
            >
              Gym Partner Portal
            </button>
            <button
              type="button"
              onClick={() => openOperator('admin')}
              className="font-semibold text-slate-700 hover:text-emerald-700 cursor-pointer whitespace-nowrap"
            >
              Kitchen Console
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Navigation (5 Customer Tabs) */}
      {surface === 'customer' && (
        <nav
          aria-label="Mobile customer navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        >
          <div className="grid grid-cols-5 h-16 items-center">
            {CUSTOMER_NAV.map(({ id, label, icon: Icon }) => {
              const active = customerTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setCustomerTab(id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition ${
                    active ? 'text-emerald-700 font-bold' : 'text-slate-500 font-medium'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-[10px] tracking-tight">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Modals */}
      <GoogleSignInModal
        isOpen={signInOpen}
        onClose={() => setSignInOpen(false)}
        onSignIn={(profile) => {
          setAuthProfile(profile);
          setCustomerTab('profile');
        }}
        onOpenPrivacy={() => openLegal('privacy')}
      />

      <LegalPrivacyModal
        key={legalState.tab}
        isOpen={legalState.open}
        initialTab={legalState.tab}
        onClose={() => setLegalState((s) => ({ ...s, open: false }))}
      />

      <OfflineIndicator />
    </div>
  );
}
