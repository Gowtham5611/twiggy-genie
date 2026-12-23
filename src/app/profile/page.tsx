'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Navbar } from '@/components/Navbar';

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'] as const;
const DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'] as const;
const ALLERGENS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'soy', 'egg', 'shellfish'] as const;

interface UserProfile {
  email: string;
  name: string;
  address: string;
  city: string;
  diet: string;
  allergens: string[];
  default_budget: number | null;
}

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [unauth, setUnauth] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>({
    email: '',
    name: '',
    address: '',
    city: 'Bengaluru',
    diet: 'veg',
    allergens: [],
    default_budget: null,
  });

  useEffect(() => {
    fetch('/api/auth/me')
      .then(async (res) => {
        if (res.status === 401) {
          setUnauth(true);
          return;
        }
        const json = await res.json();
        if (json.user) setProfile(json.user);
      })
      .catch(() => setError('Could not load profile.'))
      .finally(() => setLoading(false));
  }, []);

  function toggleAllergen(item: string) {
    setProfile((prev) => ({
      ...prev,
      allergens: prev.allergens.includes(item)
        ? prev.allergens.filter((a) => a !== item)
        : [...prev.allergens, item],
    }));
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profile.name,
          address: profile.address,
          city: profile.city,
          diet: profile.diet,
          allergens: profile.allergens,
          default_budget: profile.default_budget,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message ?? 'Could not save profile.');
        return;
      }
      setProfile(json.user);
      setStatus('Saved. Every cart and order check now uses this profile.');
    } catch {
      setError('Network error.');
    } finally {
      setSaving(false);
    }
  }

  async function onLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-xl px-6 py-10">
        {loading ? (
          <p className="font-ticket text-sm text-[var(--ink-muted)]">Loading profile…</p>
        ) : unauth ? (
          <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--paper-elevated)] p-8 text-center">
            <h1 className="font-display text-2xl font-bold">Sign in to manage your profile</h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Set your delivery address, diet, allergens, and default budget.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/login"
                className="rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)]"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-md border border-[var(--border)] px-4 py-2 text-sm font-semibold"
              >
                Sign up
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
                  Safety Profile
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold">{profile.name || 'Your Profile'}</h1>
                <p className="text-xs text-[var(--ink-muted)]">{profile.email}</p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--chilli)] hover:bg-[var(--chilli)]/10"
              >
                Log out
              </button>
            </div>

            <form onSubmit={onSave} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium">
                    Name
                  </label>
                  <input
                    id="name"
                    required
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="city" className="block text-sm font-medium">
                    City
                  </label>
                  <select
                    id="city"
                    value={profile.city}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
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
                <label htmlFor="address" className="block text-sm font-medium">
                  Delivery Address
                </label>
                <input
                  id="address"
                  required
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="diet" className="block text-sm font-medium">
                    Diet
                  </label>
                  <select
                    id="diet"
                    value={profile.diet}
                    onChange={(e) => setProfile({ ...profile, diet: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm capitalize"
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
                    Default Budget (₹)
                  </label>
                  <input
                    id="budget"
                    type="number"
                    min={50}
                    step={1}
                    value={profile.default_budget ?? ''}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        default_budget: e.target.value ? Number.parseInt(e.target.value, 10) : null,
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium">Blocked Allergens</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALLERGENS.map((a) => {
                    const checked = profile.allergens.includes(a);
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

              {status && (
                <div className="rounded-md border border-[var(--leaf)]/40 bg-[var(--leaf)]/10 px-3 py-2 text-sm text-[var(--leaf)]">
                  {status}
                </div>
              )}
              {error && (
                <div className="rounded-md border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3 py-2 text-sm text-[var(--chilli)]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-md bg-[var(--ink)] px-4 py-2.5 text-sm font-semibold text-[var(--paper)] hover:opacity-90 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save safety profile'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
