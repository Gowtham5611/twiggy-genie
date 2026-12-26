'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { MediaBackdrop } from '@/components/MediaBackdrop';
import { Navbar } from '@/components/Navbar';
import { clearClientSessionCache } from '@/lib/client-auth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message ?? 'Could not log in.');
        return;
      }
      clearClientSessionCache();
      router.push('/genie');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--paper)]">
      <Navbar />
      <main className="grid flex-1 lg:grid-cols-2">
        {/* Left media panel (laptop) / Top banner (mobile) */}
        <div className="relative min-h-[210px] overflow-hidden lg:min-h-full">
          <MediaBackdrop
            name="auth"
            overlayClassName="bg-gradient-to-t from-black/80 via-black/45 to-black/30"
          />
          <div className="relative z-10 flex h-full flex-col justify-end p-6 text-white sm:p-10 lg:p-14">
            <p className="font-ticket text-xs uppercase tracking-widest text-white/80">
              Twiggy Genie
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Your tastes, allergies &amp; budget saved safely.
            </h2>
            <p className="mt-3 hidden max-w-md text-sm leading-relaxed text-white/80 sm:block">
              Sign in once — every search, cart add, preview, and MCP tool call verifies
              your rules on the server.
            </p>
          </div>
        </div>

        {/* Right form panel (laptop) / Bottom sheet (mobile) */}
        <div className="relative z-10 -mt-6 flex flex-1 items-start justify-center rounded-t-3xl bg-[var(--paper)] px-5 pb-12 pt-8 shadow-2xl lg:mt-0 lg:items-center lg:rounded-none lg:px-12 lg:py-12 lg:shadow-none">
          <div className="w-full max-w-md">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">Log in</h1>
            <p className="mt-1.5 text-sm text-[var(--ink-muted)]">
              Welcome back. Continue to your safe kitchen pass.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2.5 text-base focus:border-[var(--ink)] focus:outline-none"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2.5 text-base focus:border-[var(--ink)] focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3.5 py-2.5 text-sm text-[var(--chilli)]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="ui-btn-primary w-full disabled:opacity-50"
              >
                {loading ? 'Logging in…' : 'Log in'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[var(--ink-muted)]">
              New to Twiggy Genie?{' '}
              <Link href="/signup" className="font-semibold text-[var(--chilli)] hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
