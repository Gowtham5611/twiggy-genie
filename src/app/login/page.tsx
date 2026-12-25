'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { HatchMood } from '@/components/scenes/AuthHatchScene';
import { Navbar } from '@/components/Navbar';

const AuthHatchScene = dynamic(
  () => import('@/components/scenes/AuthHatchScene').then((m) => m.AuthHatchScene),
  { ssr: false },
);

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mood, setMood] = useState<HatchMood>('idle');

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
        setMood('error');
        setError(json.message ?? 'Could not log in.');
        return;
      }
      setMood('success');
      router.push('/genie');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-md px-6 py-12">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-6 shadow-sm">
          <AuthHatchScene mood={mood} />
          <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
            Welcome back
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">Log in</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Sign in to order with your saved diet, allergen, and budget guards.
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
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm focus:border-[var(--ink)] focus:outline-none"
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
                onFocus={() => setMood('password')}
                onBlur={() => setMood((m) => (m === 'password' ? 'idle' : m))}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setMood('password');
                }}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm focus:border-[var(--ink)] focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-md border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3 py-2 text-sm text-[var(--chilli)]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[var(--ink)] px-4 py-2.5 text-sm font-semibold text-[var(--paper)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[var(--ink-muted)]">
            New to Twiggy Genie?{' '}
            <Link href="/signup" className="font-semibold text-[var(--chilli)] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
