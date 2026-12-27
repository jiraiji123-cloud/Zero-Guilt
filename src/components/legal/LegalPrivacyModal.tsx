import React, { useState } from 'react';
import { CheckCircle2, FileText, Lock, Shield, Smartphone, X } from 'lucide-react';

export type LegalTab = 'privacy' | 'terms' | 'playstore';

interface LegalPrivacyModalProps {
  isOpen: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export const LegalPrivacyModal: React.FC<LegalPrivacyModalProps> = ({
  isOpen,
  initialTab = 'privacy',
  onClose,
}) => {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Privacy Policy, Terms, and Play Store Readiness"
        className="w-full sm:max-w-2xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-emerald-600" />
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Privacy, Terms &amp; Play Store Info
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal dialog"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-100 shrink-0">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 w-full sm:w-auto">
            {([
              { id: 'privacy', label: 'Privacy Policy', icon: Lock },
              { id: 'terms', label: 'Terms & Refunds', icon: FileText },
              { id: 'playstore', label: 'Play Store Pre-Launch', icon: Smartphone },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  tab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-700 leading-relaxed">
          {tab === 'privacy' && (
            <>
              <div className="text-xs text-slate-500">
                Effective Date: 27 December 2026 · Controller: Zero Guilt Kitchens Tricity (Zirakpur, Mohali, Chandigarh)
              </div>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">1. Data We Collect</h3>
                <p>
                  To deliver your daily high-protein meals and personalize macros, we collect only: account identity (name, email, optional Google profile picture), delivery details (phone number, Tricity zone, society/tower/flat), dietary &amp; allergy notes, meal voting feedback, and optional body metrics you enter in the AI Macro Calculator.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">2. Camera &amp; Meal Photo Macro Logger</h3>
                <p>
                  Camera permission is requested strictly when you tap the Meal Photo Logger to estimate calories and protein for outside food. Photos are transmitted securely to our server-side AI endpoint solely for real-time nutritional estimation with server-side storage disabled (`store: false`). We never access your camera in the background.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">3. Google Sign-In &amp; Third-Party Sharing</h3>
                <p>
                  We do <strong>not</strong> sell your personal data, run third-party advertising SDKs, or share your contact information with unrelated marketers. If you redeem a Gym Partner referral code, only your active plan tier and anonymous referral count are visible to that partner for commission verification—never your phone number or address.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">4. Storage, Security &amp; Account Deletion</h3>
                <p>
                  In this pre-launch web app, profile and order records stay locally on your device. Before deleting your account, you can download a JSON copy from <strong>Profile → Privacy &amp; Data</strong>. Tapping <strong>Delete Account &amp; Data</strong> permanently removes your profile, subscription drafts, macro logs, and meal votes immediately.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">5. Grievance Officer &amp; Contact</h3>
                <p>
                  Email: <span className="font-mono text-xs text-slate-900">privacy@zeroguilt.in</span> · Location: VIP Road Kitchen Hub, Zirakpur, Punjab 140603, India. Requests are acknowledged within 48 hours.
                </p>
              </section>
            </>
          )}

          {tab === 'terms' && (
            <>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">26-Day Subscription &amp; Billing Cycle</h3>
                <p>
                  Monthly plans cover 26 fresh delivery days (Monday–Saturday, or scheduled 6 days/week). Intro Day trials are single-day tastings eligible for referral discounts (e.g. ₹100 off with a Gym Partner code).
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">7:00 PM Daily Pause Cutoff</h3>
                <p>
                  Pausing or skipping tomorrow&apos;s delivery before <strong>7:00 PM IST</strong> automatically removes your trays from the kitchen auto-tally and credits 1 extra day to your plan validity. Changes after 7:00 PM apply from the following delivery day since morning prep begins at 5:00 AM.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">Insulated Cooler Bags</h3>
                <p>
                  Each morning drop uses a reusable thermal cooler bag. Leave yesterday&apos;s empty bag at your doorstep or reception lobby for swap collection during the morning run.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">Allergens &amp; AI Macro Estimates</h3>
                <p>
                  All kitchen meals are prepared in a facility that handles eggs, dairy (paneer/curd), peanuts, soy, and gluten. Always record severe allergies inside your Profile preferences. AI Macro Calculator and photo estimates are informational wellness guides, not medical advice.
                </p>
              </section>
            </>
          )}

          {tab === 'playstore' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600">
                Pre-development readiness checklist for wrapping Zero Guilt into a Google Play Store Android app via <strong>Trusted Web Activity (TWA / Bubblewrap)</strong>:
              </p>

              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden">
                {[
                  { title: 'Web App Manifest & Standalone Display', detail: 'Configured in vite.config.ts with id, start_url, scope, and portrait icon set (192, 512, maskable).', done: true },
                  { title: 'Digital Asset Links Template', detail: 'public/.well-known/assetlinks.json ready — swap TODO with Play App Signing SHA-256 fingerprint.', done: true },
                  { title: 'In-App Account & Data Deletion', detail: 'Google Play policy compliant deletion & JSON export built inside Profile → Privacy & Data.', done: true },
                  { title: 'Privacy Policy & Camera Rationale', detail: 'Accessible from Profile and Footer. Discloses camera usage, zero ads, and server-side AI handling.', done: true },
                  { title: 'Separate Customer vs Operator Flows', detail: 'Clean consumer experience by default; Gym Partner & Kitchen Admin live in dedicated operator views.', done: true },
                  { title: 'Production Google OAuth & Database', detail: 'Set VITE_GOOGLE_CLIENT_ID + attach your Supabase / Firebase backend and host public /privacy URL.', done: false },
                ].map((item) => (
                  <div key={item.title} className="px-4 py-3 flex items-start gap-3 bg-white">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 mt-0.5 ${item.done ? 'text-emerald-600' : 'text-amber-500'}`}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{item.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-1">
                <p className="font-bold text-slate-900">Google Play Data Safety Declaration Summary</p>
                <p className="text-slate-600">
                  Data collected: Name, Email, Phone, Address (App functionality). Optional photos: processed ephemerally for AI macro estimation. Data sold or used for ads: <strong>None</strong>. Encryption in transit: <strong>Yes (HTTPS)</strong>. User deletion path: <strong>In-app &amp; privacy@zeroguilt.in</strong>.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
