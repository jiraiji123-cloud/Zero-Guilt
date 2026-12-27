import React, { useState } from 'react';
import { AlertCircle, Loader2, ShieldCheck, X } from 'lucide-react';
import type { AuthProfile } from '../../types/schema';
import { signInWithGoogleFirebase } from '../../lib/firebase';
import { ZeroGuiltLogo } from '../ZeroGuiltLogo';

interface GoogleSignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignIn: (profile: AuthProfile) => void;
  onOpenPrivacy: () => void;
}

export const GoogleSignInModal: React.FC<GoogleSignInModalProps> = ({
  isOpen,
  onClose,
  onSignIn,
  onOpenPrivacy,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      const profile = await signInWithGoogleFirebase();
      onSignIn(profile);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing.');
      } else if (msg.includes('popup-blocked')) {
        setError('Browser blocked the Google sign-in popup. Please allow popups for this site and try again.');
      } else if (msg.includes('unauthorized-domain')) {
        setError('This preview domain is not yet authorized in Firebase Auth > Settings > Authorized domains.');
      } else {
        setError(msg || 'Google sign-in failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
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

        <div className="space-y-1.5">
          <h2 id="signin-title" className="font-display text-3xl font-bold text-slate-900">
            Sign in to Zero Guilt
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Sync your active meal plan, 7:00 PM delivery pauses, AI photo macro logs, and meal ratings securely with your Google account.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-bold text-slate-900 shadow-xs hover:bg-slate-50 transition min-h-[50px] disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
          )}
          {loading ? 'Opening Google Sign-In...' : 'Continue with Google'}
        </button>

        <p className="text-[11px] text-slate-500 flex items-start gap-2 pt-2 border-t border-slate-100">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>
            Authenticated via Firebase Google Sign-In. By continuing, you agree to our{' '}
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
            . Export or delete your account anytime inside Profile.
          </span>
        </p>
      </div>
    </div>
  );
};
