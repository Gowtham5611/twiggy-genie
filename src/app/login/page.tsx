'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  AuthSplashArt,
  FormPeekChef,
  type HatchMood,
} from '@/components/scenes/AuthHatchScene';
import { Navbar } from '@/components/Navbar';
import { clearClientSessionCache } from '@/lib/client-auth';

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
      clearClientSessionCache();
      setMood('success');
      router.push('/genie');
      router.refresh();
    } catch {
      setMood('error');
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      <AuthHatchScene mood={mood} />
      <Navbar />
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 lg:px-6 lg:py-4">
        <div className="lg:col-span-6">
          <AuthSplashArt mood={mood} />
        </div>

        <div className="lg:col-span-6 lg:mx-auto lg:w-full lg:max-w-md">
          <FormPeekChef mood={mood} />
          <div className="animate-sheet-up rounded-t-3xl border border-white/25 bg-[var(--paper-elevated)]/96 p-5 pb-6 shadow-2xl backdrop-blur-md lg:rounded-3xl lg:p-6">
            <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
              Welcome back
            </p>
            <h1 className="mt-0.5 font-display text-2xl font-bold">Log in</h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Sign in to order with your saved diet, allergen, and budget guards.
            </p>

            <form onSubmit={onSubmit} className="mt-4 space-y-3.5">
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
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-base focus:border-[var(--chilli)] focus:outline-none"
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
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-base focus:border-[var(--chilli)] focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3.5 py-2 text-sm text-[var(--chilli)]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[var(--chilli)] px-4 py-2.5 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading ? 'Logging in…' : 'Log in'}
              </button>
            </form>

            <p className="mt-4 text-center text-sm text-[var(--ink-muted)]">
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
