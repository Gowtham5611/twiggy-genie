'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Navbar } from '@/components/Navbar';
import { PRESET_AVATARS, PresetAvatarArt, UserAvatar } from '@/components/UserAvatar';

const ProfilePantryScene = dynamic(
  () => import('@/components/scenes/ProfilePantryScene').then((m) => m.ProfilePantryScene),
  { ssr: false },
);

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
  avatar_preset?: string | null;
  has_avatar_upload?: boolean;
}

async function resizeImageToSquareDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable in this browser.');
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = Math.floor((bitmap.width - side) / 2);
  const sy = Math.floor((bitmap.height - side) / 2);
  // Drawing to canvas strips all EXIF/GPS/camera metadata automatically.
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
  const webp = canvas.toDataURL('image/webp', 0.85);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85);
}

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [unauth, setUnauth] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const [profile, setProfile] = useState<UserProfile>({
    email: '',
    name: '',
    address: '',
    city: 'Bengaluru',
    diet: 'veg',
    allergens: [],
    default_budget: null,
    avatar_preset: 'chef',
    has_avatar_upload: false,
  });

  async function selectPresetAvatar(preset: string) {
    setAvatarBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preset }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not save avatar.');
      setProfile((p) => ({
        ...p,
        avatar_preset: json.avatar_preset,
        has_avatar_upload: false,
      }));
      setAvatarVersion((v) => v + 1);
      setStatus(`Avatar updated to ${preset}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update avatar.');
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleAvatarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Avatar file must be 2 MB or smaller.');
      return;
    }
    setAvatarBusy(true);
    try {
      const dataUrl = await resizeImageToSquareDataUrl(file);
      const res = await fetch('/api/auth/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data_url: dataUrl }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not upload avatar.');
      setProfile((p) => ({ ...p, has_avatar_upload: true }));
      setAvatarVersion((v) => v + 1);
      setStatus('Private avatar uploaded (resized to 128×128 square, metadata stripped).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setAvatarBusy(false);
    }
  }

  function loadProfile() {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12_000);
    fetch('/api/auth/me', { signal: controller.signal, cache: 'no-store' })
      .then(async (res) => {
        if (res.status === 401) {
          setUnauth(true);
          return;
        }
        if (!res.ok) throw new Error('Could not load profile.');
        const json = await res.json();
        if (json.user) setProfile(json.user);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setError('Profile took too long to load. Please retry.');
        } else {
          setError(err instanceof Error ? err.message : 'Could not load profile.');
        }
      })
      .finally(() => {
        window.clearTimeout(timer);
        setLoading(false);
      });
  }

  useEffect(() => {
    loadProfile();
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
    <div className="relative min-h-screen overflow-x-hidden">
      <ProfilePantryScene
        diet={profile.diet}
        allergens={profile.allergens}
        avatarPreset={profile.avatar_preset}
        hasAvatarUpload={profile.has_avatar_upload}
        avatarVersion={avatarVersion}
      />
      <Navbar />
      <main className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {loading ? (
          <p className="kp-panel rounded-xl border border-[var(--border)] p-6 font-ticket text-sm text-[var(--ink-muted)]">
            Loading profile…
          </p>
        ) : error && !unauth && !profile.email ? (
          <div className="kp-panel-strong rounded-2xl border border-[var(--chilli)]/40 p-8 text-center shadow-sm">
            <p className="text-sm font-semibold text-[var(--chilli)]">{error}</p>
            <button
              type="button"
              onClick={() => loadProfile()}
              className="mt-4 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)]"
            >
              Retry
            </button>
          </div>
        ) : unauth ? (
          <div className="kp-panel-strong rounded-2xl border border-dashed border-[var(--border)] p-8 text-center shadow-sm">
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
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left column: Avatar & Safety Summary */}
            <aside className="kp-panel-strong h-fit rounded-2xl border border-[var(--border)] p-6 shadow-sm lg:col-span-4">
              <div className="flex flex-col items-center text-center">
                <div className="kp-avatar-wave shrink-0">
                  <UserAvatar
                    preset={profile.avatar_preset}
                    hasUpload={profile.has_avatar_upload}
                    size={84}
                    cacheKey={avatarVersion}
                  />
                </div>
                <h1 className="mt-3 font-display text-2xl font-bold">{profile.name || 'Your Profile'}</h1>
                <p className="text-xs text-[var(--ink-muted)]">{profile.email}</p>

                <dl className="mt-5 w-full space-y-2.5 border-t border-[var(--border)] pt-4 text-left font-ticket text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--ink-muted)]">Diet</dt>
                    <dd className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 font-bold uppercase text-[var(--leaf)]">
                      {profile.diet}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--ink-muted)]">City</dt>
                    <dd className="font-semibold">{profile.city}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--ink-muted)]">Default budget</dt>
                    <dd className="font-semibold">
                      {profile.default_budget ? `₹${profile.default_budget}` : 'None'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--ink-muted)]">Blocked allergens</dt>
                    <dd className="mt-1.5 flex flex-wrap gap-1.5">
                      {profile.allergens.length === 0 ? (
                        <span className="text-[var(--ink-muted)]">None selected</span>
                      ) : (
                        profile.allergens.map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-[var(--chilli)]/15 px-2 py-0.5 font-semibold text-[var(--chilli)]"
                          >
                            {a}
                          </span>
                        ))
                      )}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={onLogout}
                  className="mt-6 w-full rounded-md border border-[var(--border)] px-3 py-2 text-xs font-semibold text-[var(--chilli)] hover:bg-[var(--chilli)]/10"
                >
                  Log out
                </button>
              </div>
            </aside>

            {/* Right column: Settings Form */}
            <div className="kp-panel-strong rounded-2xl border border-[var(--border)] p-6 shadow-sm lg:col-span-8">
              <div className="border-b border-[var(--border)] pb-3">
                <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
                  Safety Profile
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-bold">Safety &amp; delivery</h2>
              </div>

            <div className="mt-5 rounded-lg border border-dashed border-[var(--border)] bg-[var(--paper)]/75 p-3.5">
              <p className="font-ticket text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Your Avatar (Private to your account)
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {PRESET_AVATARS.map((id) => {
                  const selected = !profile.has_avatar_upload && (profile.avatar_preset ?? 'chef') === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={avatarBusy}
                      aria-pressed={selected}
                      aria-label={`Choose ${id} avatar`}
                      onClick={() => void selectPresetAvatar(id)}
                      className={`h-10 w-10 overflow-hidden rounded-full border-2 p-0.5 transition-transform hover:scale-105 disabled:opacity-50 ${
                        selected ? 'border-[var(--leaf)]' : 'border-transparent'
                      }`}
                    >
                      <PresetAvatarArt id={id} />
                    </button>
                  );
                })}
                <label className="ml-auto cursor-pointer rounded-md border border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1.5 font-ticket text-[11px] font-semibold hover:border-[var(--ink)]">
                  {avatarBusy ? 'Saving…' : 'Upload JPG/PNG/WebP'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleAvatarUpload(e)}
                    disabled={avatarBusy}
                    className="sr-only"
                  />
                </label>
              </div>
              <p className="mt-1.5 text-[10px] text-[var(--ink-muted)]">
                Max 2 MB. Resized client-side to a 128×128 square (metadata stripped) and served privately to your account only.
              </p>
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
          </div>
        )}
      </main>
    </div>
  );
}
