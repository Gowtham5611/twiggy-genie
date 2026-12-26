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

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'] as const;
const DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'] as const;
const ALLERGENS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'soy', 'egg', 'shellfish'] as const;

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState<string>('Bengaluru');
  const [diet, setDiet] = useState<string>('veg');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [defaultBudget, setDefaultBudget] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mood, setMood] = useState<HatchMood>('idle');

  function toggleAllergen(item: string) {
    setAllergens((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item],
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const parsedBudget = defaultBudget.trim() ? Number.parseInt(defaultBudget, 10) : null;
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          address,
          city,
          diet,
          allergens,
          default_budget: parsedBudget,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMood('error');
        setError(json.message ?? 'Could not create account.');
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
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end lg:grid lg:grid-cols-12 lg:items-center lg:gap-6 lg:px-6 lg:py-3">
        <div className="lg:col-span-5">
          <AuthSplashArt mood={mood} />
        </div>

        <div className="lg:col-span-7 lg:mx-auto lg:w-full lg:max-w-xl">
          <FormPeekChef mood={mood} />
          <div className="animate-sheet-up rounded-t-3xl border border-white/25 bg-[var(--paper-elevated)]/96 p-4 pb-6 shadow-2xl backdrop-blur-md lg:rounded-3xl lg:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="font-display text-xl font-bold sm:text-2xl">Sign up</h1>
              <span className="font-ticket text-[11px] uppercase tracking-widest text-[var(--leaf)]">
                Diet &amp; allergy guards on
              </span>
            </div>

            <form onSubmit={onSubmit} className="mt-3 space-y-2.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="block text-xs font-medium">
                    Name
                  </label>
                  <input
                    id="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 text-sm"
                    placeholder="Gowtham R"
                  />
                </div>
                <div>
                  <label htmlFor="city" className="block text-xs font-medium">
                    City
                  </label>
                  <select
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 text-sm"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="email" className="block text-xs font-medium">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="password" className="block text-xs font-medium">
                    Password <span className="text-[11px] text-[var(--ink-muted)]">(8+ chars)</span>
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onFocus={() => setMood('password')}
                    onBlur={() => setMood((m) => (m === 'password' ? 'idle' : m))}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setMood('password');
                    }}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="address" className="block text-xs font-medium">
                  Delivery Address
                </label>
                <input
                  id="address"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 text-sm"
                  placeholder="12 MG Road, Indiranagar"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="diet" className="block text-xs font-medium">
                    Diet
                  </label>
                  <select
                    id="diet"
                    value={diet}
                    onChange={(e) => setDiet(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 text-sm capitalize"
                  >
                    {DIETS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="budget" className="block text-xs font-medium">
                    Default Budget (₹)
                  </label>
                  <input
                    id="budget"
                    type="number"
                    min={50}
                    step={1}
                    value={defaultBudget}
                    onChange={(e) => setDefaultBudget(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 text-sm"
                    placeholder="500"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium">Blocked Allergens</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {ALLERGENS.map((a) => {
                    const checked = allergens.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleAllergen(a)}
                        className={`rounded-full border px-2.5 py-0.5 font-ticket text-[11px] transition-colors ${
                          checked
                            ? 'border-[var(--chilli)] bg-[var(--chilli)] text-white'
                            : 'border-[var(--border)] bg-[var(--paper)] text-[var(--ink-muted)] hover:border-[var(--ink)]'
                        }`}
                      >
                        {checked ? '✕ ' : '+ '}
                        {a}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3 py-1.5 text-xs text-[var(--chilli)]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[var(--chilli)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>

            <p className="mt-3 text-center text-xs text-[var(--ink-muted)]">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-[var(--chilli)] hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
