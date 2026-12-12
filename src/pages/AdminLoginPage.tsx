import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import type { PageRoute } from '../content/portfolioData';

interface AdminLoginPageProps {
  isAuthenticated: boolean;
  onLoginSuccess: (token: string, username: string) => void;
  onNavigate: (route: PageRoute) => void;
}

export function AdminLoginPage({
  isAuthenticated,
  onLoginSuccess,
  onNavigate,
}: AdminLoginPageProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      onNavigate('/admin/inquiry');
      return;
    }
    let cancelled = false;
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: { configured?: boolean }) => {
        if (!cancelled) {
          setConfigured(Boolean(data.configured));
          setLoadingStatus(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to reach server. Please refresh.');
          setLoadingStatus(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, onNavigate]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || !trimmedPass) {
      setError('Enter both username and password.');
      return;
    }

    if (!configured && trimmedPass !== confirmPassword.trim()) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = configured ? '/api/admin/login' : '/api/admin/setup';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password: trimmedPass }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        token?: string;
        username?: string;
        error?: string;
      };

      if (!response.ok || !data.token || !data.username) {
        setError(data.error || 'Authentication failed.');
        setSubmitting(false);
        return;
      }

      onLoginSuccess(data.token, data.username);
      onNavigate('/admin/inquiry');
    } catch {
      setError('Connection error. Please try again.');
      setSubmitting(false);
    }
  };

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
                {configured ? 'Admin Sign In' : 'Admin Setup'}
              </h1>
              <p className="text-xs text-[#71717A] font-mono">rahulpopat.in</p>
            </div>
          </div>

          {loadingStatus ? (
            <p className="mt-8 text-sm text-[#71717A]">Checking access…</p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
              {!configured && (
                <p className="rounded-md border border-[#27272A] bg-[#141416] px-3.5 py-2.5 text-xs leading-relaxed text-[#A1A1AA]">
                  First-time setup: create your admin username and password to secure Inquiries and
                  Projects.
                </p>
              )}

              <div>
                <label htmlFor="admin-username" className="block text-xs font-medium text-[#A1A1AA]">
                  Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                  placeholder="Enter username"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-medium text-[#A1A1AA]">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete={configured ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                  placeholder="Enter password"
                />
              </div>

              {!configured && (
                <div>
                  <label
                    htmlFor="admin-confirm-password"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-2 w-full rounded-md border border-[#27272A] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                    placeholder="Re-enter password"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs text-[#E4E4E7] border-l-2 border-white pl-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#E4E4E7] disabled:opacity-60"
              >
                {submitting
                  ? 'Verifying…'
                  : configured
                    ? 'Sign In'
                    : 'Create Credentials & Sign In'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
