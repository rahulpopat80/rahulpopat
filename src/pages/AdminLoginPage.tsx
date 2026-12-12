import { useEffect, useState } from 'react';
import { signInWithPopup, type User } from 'firebase/auth';
import { Lock, LogOut } from 'lucide-react';
import type { PageRoute } from '../content/portfolioData';
import { ADMIN_EMAIL, auth, googleProvider } from '../firebase';

interface AdminLoginPageProps {
  authReady: boolean;
  authUser: User | null;
  isAdminAuthenticated: boolean;
  onSignOut: () => void;
  onNavigate: (route: PageRoute) => void;
}

export function AdminLoginPage({
  authReady,
  authUser,
  isAdminAuthenticated,
  onSignOut,
  onNavigate,
}: AdminLoginPageProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && isAdminAuthenticated) {
      onNavigate('/admin/inquiry');
    }
  }, [authReady, isAdminAuthenticated, onNavigate]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in popup was closed. Please try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'This domain is not yet authorized in Firebase Authentication. Add this domain under Firebase Console → Authentication → Settings → Authorized domains.',
        );
      } else if (code === 'auth/popup-blocked') {
        setError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setError('Could not sign in with Google. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isUnauthorizedSignedIn = authReady && Boolean(authUser) && !isAdminAuthenticated;

  return (
    <section
      aria-labelledby="admin-login-heading"
      className="flex-1 flex items-center justify-center bg-[#0B0B0C] py-14 lg:py-20"
    >
      <div className="mx-auto w-full max-w-[420px] px-6">
        <div className="rounded-lg border border-[#222226] bg-[#111113] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#27272A] bg-[#0B0B0C] text-white">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h1 id="admin-login-heading" className="text-xl font-semibold text-white">
                Admin Sign In
              </h1>
              <p className="text-xs text-[#71717A] font-mono">rahulpopat.in</p>
            </div>
          </div>

          {!authReady ? (
            <p className="mt-8 text-sm text-[#71717A]">Checking access…</p>
          ) : isUnauthorizedSignedIn ? (
            <div className="mt-7 space-y-5">
              <div
                role="alert"
                className="rounded-md border border-[#3F3F46] bg-[#18181B] px-4 py-3.5 text-xs leading-relaxed text-[#E4E4E7]"
              >
                <p className="font-semibold text-white">Access Restricted</p>
                <p className="mt-1.5 text-[#A1A1AA]">
                  Signed in as <span className="font-mono text-white">{authUser?.email}</span>.
                  Only the authorized administrator account (
                  <span className="font-mono text-white">{ADMIN_EMAIL}</span>) can manage
                  inquiries and projects.
                </p>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#27272A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out &amp; Switch Account
              </button>
            </div>
          ) : (
            <div className="mt-7 space-y-5">
              <p className="text-sm leading-relaxed text-[#A1A1AA]">
                Sign in with your authorized Google account to view inquiries and manage portfolio
                projects.
              </p>

              {error && (
                <p role="alert" className="text-xs text-[#E4E4E7] border-l-2 border-white pl-3">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-md bg-white px-5 py-3 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#E4E4E7] disabled:opacity-60"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.92 2.29-1.97 2.99v2.48h3.18c1.86-1.71 2.94-4.23 2.94-7.24 0-.42-.04-.82-.11-1.21h-.13z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.18-2.48c-.88.59-2 .94-3.33.94-2.56 0-4.73-1.73-5.51-4.05H3.38v2.55C5 19.79 8.33 22 12.17 22z"
                  />
                  <path
                    fill="currentColor"
                    d="M6.66 14.03a5.88 5.88 0 0 1 0-3.78V7.7H3.38a9.87 9.87 0 0 0 0 8.88l3.28-2.55z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 5.92c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.98 14.81 2 12.17 2 8.33 2 5 4.21 3.38 7.7l3.28 2.55c.78-2.32 2.95-4.33 5.51-4.33z"
                  />
                </svg>
                <span>{submitting ? 'Signing in…' : 'Sign in with Google'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
