import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import type { AuthProfile } from '../../types/schema';
import { ZeroGuiltLogo } from '../ZeroGuiltLogo';

interface GoogleSignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignIn: (profile: AuthProfile) => void;
  onOpenPrivacy: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

function decodeJwtPayload(token: string): Record<string, string> | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export const GoogleSignInModal: React.FC<GoogleSignInModalProps> = ({
  isOpen,
  onClose,
  onSignIn,
  onOpenPrivacy,
}) => {
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();

  const [name, setName] = useState('Rohan Malhotra');
  const [email, setEmail] = useState('rohan.m@gmail.com');
  const [error, setError] = useState('');
  const [gsiReady, setGsiReady] = useState(false);

  useEffect(() => {
    if (!isOpen || !clientId) return;

    const timer = window.setInterval(() => {
      if (window.google?.accounts?.id && googleBtnRef.current) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (!response.credential) {
              setError('Google sign-in did not return credentials. Please try again.');
              return;
            }
            const payload = decodeJwtPayload(response.credential);
            if (!payload?.email) {
              setError('Could not read your Google account profile.');
              return;
            }
            onSignIn({
              id: payload.sub ? `g_${payload.sub}` : `g_${Date.now()}`,
              name: payload.name || payload.email.split('@')[0],
              email: payload.email,
              phone: '98765 41022',
              picture: payload.picture,
              provider: 'google',
              signed_in_at: new Date().toISOString(),
              accepted_privacy_version: '2026-12',
            });
            onClose();
          },
        });
        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          width: 320,
          text: 'continue_with',
        });
        setGsiReady(true);
        window.clearInterval(timer);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [isOpen, clientId, onSignIn, onClose]);

  if (!isOpen) return null;

  const handleLocalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName || !cleanEmail.includes('@')) {
      setError('Please enter a valid name and email address.');
      return;
    }
    onSignIn({
      id: 'u_demo',
      name: cleanName,
      email: cleanEmail,
      phone: '98765 41022',
      provider: 'local',
      signed_in_at: new Date().toISOString(),
      accepted_privacy_version: '2026-12',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-title"
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 sm:p-7 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <ZeroGuiltLogo size="md" subtitle="Member Access · Tricity" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-1">
          <h2 id="signin-title" className="font-display text-3xl font-bold text-slate-900">
            Sign in to Zero Guilt
          </h2>
          <p className="text-xs text-slate-500">
            Manage your active meal plan, pause deliveries before 7 PM, track macro logs, and earn free days with referrals.
          </p>
        </div>

        {/* Real Google Identity Services Button when VITE_GOOGLE_CLIENT_ID is set */}
        {clientId && (
          <div className="space-y-2">
            <div ref={googleBtnRef} className="flex justify-center min-h-[44px]" />
            {!gsiReady && (
              <p className="text-center text-xs text-slate-400">Loading Google Sign-In...</p>
            )}
            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-3 text-[11px] text-slate-400">or continue with local preview profile</span>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleLocalSubmit} className="space-y-3">
          {!clientId && (
            <button
              type="button"
              onClick={() => {
                onSignIn({
                  id: 'u_demo',
                  name: name.trim() || 'Rohan Malhotra',
                  email: email.trim() || 'rohan.m@gmail.com',
                  phone: '98765 41022',
                  provider: 'google',
                  signed_in_at: new Date().toISOString(),
                  accepted_privacy_version: '2026-12',
                });
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-xs hover:bg-slate-50 transition min-h-[48px] cursor-pointer"
            >
              {/* Google G mark */}
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </button>
          )}

          {!clientId && (
            <p className="text-[11px] text-slate-500 text-center">
              Preview mode active on this device. Set <code className="font-mono text-[10px]">VITE_GOOGLE_CLIENT_ID</code> for live Google OAuth in production builds.
            </p>
          )}

          <div className="pt-2 space-y-2.5">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Display Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                placeholder="Your full name"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">Email Address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                placeholder="you@gmail.com"
              />
            </label>
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 min-h-[46px] cursor-pointer"
          >
            Save &amp; Enter Member Hub
          </button>
        </form>

        <p className="text-[11px] text-slate-500 flex items-start gap-2 pt-2 border-t border-slate-100">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            By continuing, you agree to our{' '}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPrivacy();
              }}
              className="underline font-semibold text-slate-800 hover:text-emerald-700 cursor-pointer"
            >
              Privacy Policy &amp; Terms
            </button>
            . You can export or permanently delete your account data anytime.
          </span>
        </p>
      </div>
    </div>
  );
};
