'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Navbar } from '@/components/Navbar';
import type { Diet } from '@/db/schema';
import { evaluateDishSafety } from '@/services/safety';

const DIETS: Diet[] = ['veg', 'jain', 'eggetarian', 'nonveg'];
const ALLERGENS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'soy', 'egg', 'shellfish'] as const;

interface GroupData {
  id: string;
  title: string;
  status: 'OPEN' | 'ORDERED' | 'EXPIRED';
  expires_at: string;
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
    is_open: boolean;
    untrusted_description: string;
  };
  items: Array<{
    id: string;
    guest_name: string;
    guest_diet: Diet;
    guest_allergens: string[];
    dish_name: string;
    quantity: number;
    line_total: number;
  }>;
  menu: Array<{
    dish_id: string;
    name: string;
    price: number;
    veg_type: 'veg' | 'egg' | 'nonveg';
    jain_friendly: boolean;
    spice_level: number;
    allergens: string[] | null;
  }>;
  subtotal: number;
  delivery_fee: number;
  total: number;
}

export default function GuestGroupPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? '';
  const [group, setGroup] = useState<GroupData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guestName, setGuestName] = useState('');
  const [diet, setDiet] = useState<Diet>('veg');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/groups/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message ?? 'Invalid group link.');
        setGroup(json.group);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load group.'))
      .finally(() => setLoading(false));
  }, [token]);

  function toggleAllergen(a: string) {
    setAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  async function addItem(dishId: string, dishName: string) {
    if (!guestName.trim()) {
      setMsg({ kind: 'err', text: 'Enter your name first so your allergies are tracked on your item.' });
      return;
    }
    setAddingId(dishId);
    setMsg(null);
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(token)}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guest_name: guestName.trim(),
          diet,
          allergens,
          dish_id: dishId,
          quantity: 1,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg({ kind: 'err', text: json.message ?? 'Could not add dish.' });
        return;
      }
      setGroup(json.group);
      setMsg({ kind: 'ok', text: `Added ${dishName} for ${guestName.trim()}. Only the organiser can approve.` });
    } catch {
      setMsg({ kind: 'err', text: 'Network error.' });
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {loading ? (
          <p className="font-ticket text-sm text-[var(--ink-muted)]">Loading shared ticket…</p>
        ) : error || !group ? (
          <div className="rounded-lg border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 p-6 text-sm text-[var(--chilli)]">
            {error ?? 'Group order not found.'}
          </div>
        ) : (
          <>
            {/* Live Diners Joining Strip (original SVG avatars appear as friends add dishes) */}
            <section
              aria-label="Diners on this shared ticket"
              className="mb-5 rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-ticket text-xs font-bold uppercase tracking-wider text-[var(--leaf)]">
                  Table diners ({new Set(group.items.map((i) => i.guest_name)).size || 0})
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Each friend&apos;s allergies are checked on their own dishes
                </p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {[...new Set(group.items.map((i) => i.guest_name))].length === 0 ? (
                  <p className="text-sm text-[var(--ink-muted)]">
                    No diners yet — add your name and pick a dish below to pull up a chair.
                  </p>
                ) : (
                  [...new Set(group.items.map((i) => i.guest_name))].map((name, idx) => (
                    <div key={name} className="kp-diner-join flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--paper)] py-1 pl-1 pr-3">
                      <svg viewBox="0 0 36 36" className="h-8 w-8 shrink-0" aria-hidden="true">
                        <circle cx="18" cy="18" r="18" fill={idx % 3 === 0 ? '#f7e3bd' : idx % 3 === 1 ? '#e2efe7' : '#fae1df'} />
                        <circle cx="18" cy="14" r="6" fill="#f3c59f" stroke="#1b1917" strokeWidth="1.4" />
                        <path d="M8 30 C8 22 28 22 28 30 Z" fill={idx % 2 === 0 ? '#1e5e39' : '#b8291e'} stroke="#1b1917" strokeWidth="1.4" />
                      </svg>
                      <span className="text-sm font-semibold">{name}</span>
                    </div>
                  ))
                )}
              </div>
            </section>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
                    Shared Guest Ticket · Only Organiser Can Approve
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold">{group.title}</h1>
                  <p className="text-sm text-[var(--ink-muted)]">
                    {group.restaurant.name} ({group.restaurant.cuisine}) · Expires{' '}
                    {new Date(group.expires_at).toLocaleTimeString()}
                  </p>
                </div>
                <span className="rounded bg-[var(--paper)] px-2.5 py-1 font-ticket text-xs font-bold uppercase">
                  {group.status}
                </span>
              </div>
            </div>

            {/* Guest profile selector */}
            <section className="ticket-stamp mt-5 rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
              <p className="font-ticket text-xs font-bold uppercase text-[var(--ink-muted)]">
                Your Name &amp; Allergy Profile (enforced on your own items)
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name (e.g. Asha)"
                  className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
                />
                <select
                  aria-label="Your diet"
                  value={diet}
                  onChange={(e) => setDiet(e.target.value as Diet)}
                  className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm capitalize"
                >
                  {DIETS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {ALLERGENS.map((a) => {
                  const active = allergens.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAllergen(a)}
                      className={`rounded-full px-2.5 py-1 font-ticket text-[11px] ${
                        active
                          ? 'bg-[var(--chilli)] text-white'
                          : 'border border-[var(--border)] text-[var(--ink-muted)]'
                      }`}
                    >
                      {active ? '✕ ' : '+ '}
                      {a}
                    </button>
                  );
                })}
              </div>
            </section>

            {msg && (
              <div
                className={`mt-4 rounded-md border px-4 py-2 text-sm ${
                  msg.kind === 'ok'
                    ? 'border-[var(--leaf)]/40 bg-[var(--leaf)]/10 text-[var(--leaf)]'
                    : 'border-[var(--chilli)]/40 bg-[var(--chilli)]/10 text-[var(--chilli)]'
                }`}
              >
                {msg.text}
              </div>
            )}

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
              {/* Menu */}
              <ul className="grid gap-3 sm:grid-cols-2">
                {group.menu.map((dish) => {
                  const safety = evaluateDishSafety(
                    {
                      id: dish.dish_id,
                      name: dish.name,
                      vegType: dish.veg_type,
                      jainFriendly: dish.jain_friendly,
                      allergens: dish.allergens,
                      restaurantIsOpen: group.restaurant.is_open,
                    },
                    { diet, allergens },
                  );
                  return (
                    <li
                      key={dish.dish_id}
                      className={`ticket-stamp rounded-lg border p-3 font-ticket text-xs ${
                        safety.safe
                          ? 'border-[var(--border)] bg-[var(--paper-elevated)]'
                          : 'border-[var(--chilli)]/40 bg-[var(--chilli)]/5'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={safety.safe ? 'font-semibold' : 'line-through text-[var(--ink-muted)]'}>
                          {dish.name}
                        </span>
                        <span className="font-bold">₹{dish.price}</span>
                      </div>
                      {!safety.safe && (
                        <p className="mt-1 text-[10px] text-[var(--chilli)]">
                          ✕ {safety.reasons.join(' ')}
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={!safety.safe || group.status !== 'OPEN' || addingId === dish.dish_id}
                        onClick={() => void addItem(dish.dish_id, dish.name)}
                        className="mt-2 w-full rounded bg-[var(--ink)] py-1.5 font-semibold text-[var(--paper)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {addingId === dish.dish_id ? 'Adding…' : safety.safe ? '+ Add for me' : 'Blocked'}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {/* Shared ticket */}
              <aside className="ticket-stamp h-fit rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4 font-ticket text-xs">
                <p className="border-b border-dashed border-[var(--border)] pb-2 font-bold uppercase">
                  Group Ticket ({group.items.length})
                </p>
                {group.items.length === 0 ? (
                  <p className="py-4 text-[var(--ink-muted)]">No friend items yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {group.items.map((item) => (
                      <li key={item.id} className="border-b border-dashed border-[var(--border)] pb-2">
                        <div className="flex justify-between">
                          <span className="font-semibold">
                            {item.quantity}× {item.dish_name}
                          </span>
                          <span>₹{item.line_total}</span>
                        </div>
                        <p className="text-[10px] text-[var(--ink-muted)]">
                          {item.guest_name} ({item.guest_diet}
                          {item.guest_allergens.length > 0 ? `, no ${item.guest_allergens.join('/')}` : ''})
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex justify-between text-sm font-bold">
                  <span>TOTAL</span>
                  <span>₹{group.total}</span>
                </div>
                <p className="mt-2 text-[10px] text-[var(--ink-muted)]">
                  Only the organiser can place this order. No organiser credentials are shared with this page.
                </p>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
