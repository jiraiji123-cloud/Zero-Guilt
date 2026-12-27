import React, { useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  Download,
  ExternalLink,
  LogOut,
  MapPin,
  PauseCircle,
  PlayCircle,
  Share2,
  Shield,
  Smartphone,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { DELIVERY_ZONES, DIET_LABELS, formatINR, PLAN_PRICING } from '../../data/seedData';
import type {
  AuthProfile,
  DeliveryZone,
  Subscription,
  UserPreferences,
} from '../../types/schema';
import type { LegalTab } from '../legal/LegalPrivacyModal';

interface ProfileMembershipViewProps {
  authProfile: AuthProfile | null;
  subscription: Subscription | undefined;
  preferences: UserPreferences;
  onOpenSignIn: () => void;
  onSignOut: () => void;
  onUpdateSubscriptionAddress: (subId: string, zone: DeliveryZone, building: string, phone: string) => void;
  onTogglePauseTomorrow: () => void;
  onUpdatePreferences: (prefs: UserPreferences) => void;
  onOpenPlans: (mode: 'single' | 'couple') => void;
  onOpenLegal: (tab: LegalTab) => void;
  onExportData: () => void;
  onDeleteAccountData: () => void;
  onOpenOperatorPortal: () => void;
}

export const ProfileMembershipView: React.FC<ProfileMembershipViewProps> = ({
  authProfile,
  subscription,
  preferences,
  onOpenSignIn,
  onSignOut,
  onUpdateSubscriptionAddress,
  onTogglePauseTomorrow,
  onUpdatePreferences,
  onOpenPlans,
  onOpenLegal,
  onExportData,
  onDeleteAccountData,
  onOpenOperatorPortal,
}) => {
  const [zone, setZone] = useState<DeliveryZone>(subscription?.zone || 'Sushma Joynest');
  const [building, setBuilding] = useState(subscription?.building || '');
  const [phone, setPhone] = useState(subscription?.phone || authProfile?.phone || '');
  const [savedAddressToast, setSavedAddressToast] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const firstName = (authProfile?.name || subscription?.customer_name || 'MEMBER')
    .split(' ')[0]
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 8);
  const buddyCode = `ZERO-${firstName || 'FIT'}100`;
  const whatsappBuddyUrl = `https://wa.me/?text=${encodeURIComponent(
    `Try Zero Guilt Tricity (4 fresh high-protein Indian meals/day)! Use my buddy code ${buddyCode} for ₹250 off your Intro Day or 1 free day on Monthly.`
  )}`;

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscription) return;
    onUpdateSubscriptionAddress(subscription.id, zone, building.trim() || 'Main Lobby Drop', phone.trim());
    setSavedAddressToast(true);
    setTimeout(() => setSavedAddressToast(false), 2000);
  };

  const handleCopyRef = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(buddyCode).catch(() => {});
    }
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 1800);
  };

  const daysRemaining = 19; // Seeded active cycle preview
  const planMeta = subscription ? PLAN_PRICING[subscription.tier] : PLAN_PRICING.LEAN;
  const estMonthlySavings = Math.max(0, 19500 - (subscription?.monthly_value || planMeta.monthly));

  return (
    <div className="space-y-6">
      {/* Account Identity Card */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {authProfile?.picture ? (
            <img
              src={authProfile.picture}
              alt={authProfile.name}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-2xl object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="h-14 w-14 rounded-2xl bg-slate-900 text-white font-display text-2xl font-extrabold flex items-center justify-center shrink-0">
              {(authProfile?.name || 'ZG').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 space-y-0.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 truncate">
              {authProfile ? authProfile.name : 'Guest Member'}
            </h1>
            <p className="text-xs text-slate-500 truncate">
              {authProfile
                ? `${authProfile.email} · ${authProfile.provider === 'google' ? 'Google Account' : 'Local Profile'}`
                : 'Sign in with Google to save your membership, pauses, and macro logs'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {authProfile ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[42px]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer min-h-[44px]"
            >
              <UserCheck className="h-4 w-4 text-emerald-400" />
              Sign in with Google
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Membership + Delivery Address */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Membership */}
          <section className="rounded-3xl bg-slate-900 text-white p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-emerald-400">Active membership</p>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold">
                  {subscription?.is_couple
                    ? `Power Couple (${subscription.couple_combo?.replace('_', ' + ')})`
                    : `${planMeta.name}`}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {subscription ? DIET_LABELS[subscription.diet] : 'Chicken + Egg'} · Indian Desi · 4 trays daily
                </p>
              </div>
              <span className="font-mono-tabular text-xl font-bold text-white">
                {formatINR(subscription?.monthly_value || planMeta.monthly)}
                <span className="text-xs font-sans font-normal text-slate-400">/mo</span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 font-mono-tabular">
              <div className="rounded-xl bg-slate-800 p-3.5">
                <p className="font-sans text-[11px] text-slate-400">Days left</p>
                <p className="text-lg font-bold text-white mt-0.5">{daysRemaining} / 26</p>
              </div>
              <div className="rounded-xl bg-slate-800 p-3.5">
                <p className="font-sans text-[11px] text-slate-400">Daily protein</p>
                <p className="text-lg font-bold text-emerald-400 mt-0.5">{planMeta.targetProtein}g</p>
              </div>
              <div className="rounded-xl bg-slate-800 p-3.5">
                <p className="font-sans text-[11px] text-slate-400">Est. saved</p>
                <p className="text-lg font-bold text-white mt-0.5">{formatINR(estMonthlySavings)}</p>
              </div>
            </div>

            {/* Member Benefits */}
            <div className="flex flex-wrap gap-2 pt-1 text-xs text-slate-300">
              <span>Free insulated bag swaps</span>
              <span aria-hidden="true">·</span>
              <span>7 PM skip credit rollover</span>
              <span aria-hidden="true">·</span>
              <span>AI photo macro logger included</span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onTogglePauseTomorrow}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition min-h-[42px] cursor-pointer ${
                  subscription?.is_paused_tomorrow
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-slate-800 text-white hover:bg-slate-700'
                }`}
              >
                {subscription?.is_paused_tomorrow ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4 text-amber-400" />}
                {subscription?.is_paused_tomorrow ? 'Resume Tomorrow' : 'Pause Tomorrow'}
              </button>
              <button
                type="button"
                onClick={() => onOpenPlans('single')}
                className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 min-h-[42px] cursor-pointer"
              >
                Switch / Upgrade Plan
              </button>
              <button
                type="button"
                onClick={() => onOpenPlans('couple')}
                className="rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-slate-800 min-h-[42px] cursor-pointer"
              >
                Add Partner Bag
              </button>
            </div>
          </section>

          {/* Saved Delivery Address */}
          <form onSubmit={handleSaveAddress} className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-emerald-600" />
                Saved Delivery Drop
              </h3>
              {savedAddressToast && (
                <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" /> Saved
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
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
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">WhatsApp / Phone</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono-tabular focus:border-slate-900 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700">Society / Tower / Flat</span>
                <input
                  type="text"
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  placeholder="Tower C, Flat 704"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700">Drop Instructions (Optional)</span>
                <input
                  type="text"
                  value={preferences.delivery_instructions}
                  onChange={(e) =>
                    onUpdatePreferences({ ...preferences, delivery_instructions: e.target.value })
                  }
                  placeholder="Leave with security guard if before 7:15 AM"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </label>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer min-h-[42px]"
            >
              Update Delivery Address
            </button>
          </form>
        </div>

        {/* Right: Buddy Referral, Alerts, Privacy & Play Store Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Buddy Referral Perk */}
          <section className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-emerald-700">Member referral perk</p>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Give ₹250 off, earn 1 free day
              </h3>
              <p className="text-xs text-slate-500">
                Share your code with gym buddies in Tricity. Each active monthly referral extends your plan by 1 free day.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 rounded-xl bg-slate-100 px-4 py-2.5 font-mono-tabular text-sm font-bold text-slate-900">
                {buddyCode}
              </div>
              <button
                type="button"
                onClick={handleCopyRef}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer min-h-[42px]"
              >
                {copiedRef ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedRef ? 'Copied' : 'Copy'}
              </button>
            </div>
            <a
              href={whatsappBuddyUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share on WhatsApp
            </a>
          </section>

          {/* Notifications & Dietary Notes */}
          <section className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Bell className="h-4 w-4 text-slate-700" />
              Alerts &amp; Allergies
            </h3>
            <div className="space-y-2.5 text-xs">
              {([
                { key: 'morning_drop_alerts', label: 'Morning bag drop alert (7:00 AM)' },
                { key: 'cutoff_7pm_reminder', label: 'Daily 6:30 PM pause reminder' },
                { key: 'cooler_bag_reminder', label: 'Cooler bag return reminder' },
              ] as const).map((item) => (
                <label key={item.key} className="flex items-center justify-between gap-3 py-1 cursor-pointer">
                  <span className="text-slate-700 font-medium">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={preferences[item.key]}
                    onChange={(e) =>
                      onUpdatePreferences({ ...preferences, [item.key]: e.target.checked })
                    }
                    className="h-4 w-4 accent-emerald-600 rounded"
                  />
                </label>
              ))}
            </div>
            <label className="block space-y-1 pt-2 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-700">Allergy / Spice Note</span>
              <input
                type="text"
                value={preferences.allergy_notes}
                onChange={(e) =>
                  onUpdatePreferences({ ...preferences, allergy_notes: e.target.value })
                }
                placeholder="e.g. No peanuts, less green chilli"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-slate-900 focus:outline-none"
              />
            </label>
          </section>

          {/* Privacy, Data Safety & Play Store Controls */}
          <section className="rounded-3xl bg-white border border-slate-200 p-6 space-y-3">
            <h3 className="font-display text-xl font-bold text-slate-900 flex items-center gap-2">
              <Shield className="h-4 w-4 text-emerald-600" />
              Privacy &amp; Data Controls
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="w-full py-2.5 flex items-center justify-between text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
              >
                <span>Privacy Policy</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="w-full py-2.5 flex items-center justify-between text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
              >
                <span>Terms &amp; 7 PM Refund Policy</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('playstore')}
                className="w-full py-2.5 flex items-center justify-between text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
                  Android / Play Store Readiness
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={onExportData}
                className="w-full py-2.5 flex items-center justify-between text-slate-700 hover:text-slate-900 font-medium cursor-pointer"
              >
                <span>Export My Data (JSON)</span>
                <Download className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete((v) => !v)}
                className="w-full py-2.5 flex items-center justify-between text-red-700 hover:text-red-800 font-semibold cursor-pointer"
              >
                <span>Delete My Account &amp; Data</span>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {confirmDelete && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 space-y-2.5 text-xs text-red-800">
                <p>
                  This clears your signed-in profile, meal votes, outside photo macro logs, and saved preferences from this device (per Google Play Data Safety guidelines).
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteAccountData();
                      setConfirmDelete(false);
                    }}
                    className="rounded-lg bg-red-600 px-3 py-2 font-bold text-white hover:bg-red-700 cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg bg-white border border-red-200 px-3 py-2 font-semibold text-red-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onOpenOperatorPortal}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-900 underline cursor-pointer"
              >
                Gym Partner or Kitchen Operator? Open Operator Portal
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
