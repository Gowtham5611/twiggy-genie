'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AuthSplashArt, type HatchMood } from '@/components/scenes/AuthHatchScene';
import { Navbar } from '@/components/Navbar';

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
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 lg:px-6 lg:py-8">
        {/* Left / Top splash art */}
        <div className="lg:col-span-5">
          <AuthSplashArt mood={mood} />
        </div>

        {/* Right (laptop) / Bottom sheet (phone) rounded form card */}
        <div className="animate-sheet-up rounded-t-3xl border border-white/25 bg-[var(--paper-elevated)]/95 p-6 shadow-2xl backdrop-blur-md lg:col-span-7 lg:mx-auto lg:w-full lg:max-w-xl lg:rounded-3xl lg:p-8">
          <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
            Create your account
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">Sign up</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Your diet, allergens, and budget are enforced in server code on every order.
          </p>

          <form onSubmit={onSubmit} className="mt-5 space-y-3.5">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="block text-sm font-medium">
                  Name
                </label>
                <input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-sm"
                  placeholder="Gowtham R"
                />
              </div>
              <div>
                <label htmlFor="city" className="block text-sm font-medium">
                  City
                </label>
                <select
                  id="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-sm"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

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
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium">
                Password <span className="text-xs text-[var(--ink-muted)]">(8 chars min, max 72 bytes)</span>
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
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="address" className="block text-sm font-medium">
                Delivery Address
              </label>
              <input
                id="address"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-sm"
                placeholder="12 MG Road, Indiranagar"
              />
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label htmlFor="diet" className="block text-sm font-medium">
                  Diet
                </label>
                <select
                  id="diet"
                  value={diet}
                  onChange={(e) => setDiet(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-sm capitalize"
                >
                  {DIETS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="budget" className="block text-sm font-medium">
                  Default Budget (₹, optional)
                </label>
                <input
                  id="budget"
                  type="number"
                  min={50}
                  step={1}
                  value={defaultBudget}
                  onChange={(e) => setDefaultBudget(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2 text-sm"
                  placeholder="500"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium">Blocked Allergens</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {ALLERGENS.map((a) => {
                  const checked = allergens.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAllergen(a)}
                      className={`rounded-full border px-3 py-1 font-ticket text-xs transition-colors ${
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
              <div className="rounded-xl border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3.5 py-2 text-sm text-[var(--chilli)]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[var(--chilli)] px-4 py-3 text-base font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-[var(--ink-muted)]">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-[var(--chilli)] hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
