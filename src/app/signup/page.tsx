'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { MediaBackdrop } from '@/components/MediaBackdrop';
import { Navbar } from '@/components/Navbar';
import { clearClientSessionCache } from '@/lib/client-auth';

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
        setError(json.message ?? 'Could not create account.');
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
      <main className="grid flex-1 lg:grid-cols-12">
        {/* Left media panel (laptop) / Top banner (mobile) */}
        <div className="relative min-h-[190px] overflow-hidden lg:col-span-5 lg:min-h-full">
          <MediaBackdrop
            name="auth"
            overlayClassName="bg-gradient-to-t from-black/80 via-black/45 to-black/30"
          />
          <div className="relative z-10 flex h-full flex-col justify-end p-6 text-white sm:p-10 lg:p-12">
            <p className="font-ticket text-xs uppercase tracking-widest text-white/80">
              Create your account
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Personal guardrails built into every order.
            </h2>
            <p className="mt-2 hidden max-w-sm text-sm text-white/80 sm:block">
              Choose your diet, allergies, city, and budget once. Our server enforces them on
              web and MCP alike.
            </p>
          </div>
        </div>

        {/* Right form panel (laptop) / Bottom sheet (mobile) */}
        <div className="relative z-10 -mt-6 flex flex-1 items-start justify-center rounded-t-3xl bg-[var(--paper)] px-5 pb-12 pt-7 shadow-2xl lg:col-span-7 lg:mt-0 lg:items-center lg:rounded-none lg:px-12 lg:py-10 lg:shadow-none">
          <div className="w-full max-w-lg">
            <h1 className="font-display text-2xl font-bold sm:text-3xl">Sign up</h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Passwords must be 8+ characters (max 72 bytes).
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
                    className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2 text-sm"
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
                    className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2 text-sm"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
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
                    className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2 text-sm"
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
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="address" className="block text-sm font-medium">
                  Delivery address
                </label>
                <input
                  id="address"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2 text-sm"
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
                    className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2 text-sm capitalize"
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
                    Default budget (₹)
                  </label>
                  <input
                    id="budget"
                    type="number"
                    min={50}
                    step={1}
                    value={defaultBudget}
                    onChange={(e) => setDefaultBudget(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2 text-sm"
                    placeholder="500"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium">Blocked allergens</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALLERGENS.map((a) => {
                    const checked = allergens.includes(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleAllergen(a)}
                        className={`rounded-full border px-3 py-1 font-ticket text-xs transition ${
                          checked
                            ? 'border-[var(--chilli)] bg-[var(--chilli)] text-white'
                            : 'border-[var(--border)] bg-[var(--paper-elevated)] text-[var(--ink-muted)] hover:border-[var(--ink)]'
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
                <div className="rounded-lg border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3.5 py-2 text-sm text-[var(--chilli)]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="ui-btn-primary w-full disabled:opacity-50"
              >
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-[var(--ink-muted)]">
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
