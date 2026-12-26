'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { MediaBackdrop } from '@/components/MediaBackdrop';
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

  function loadGroup() {
    if (!token) return;
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12_000);
    fetch(`/api/groups/${encodeURIComponent(token)}`, { signal: controller.signal, cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message ?? 'Invalid group link.');
        setGroup(json.group);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setError('Shared ticket took too long to load. Please retry.');
        } else {
          setError(err instanceof Error ? err.message : 'Could not load group.');
        }
      })
      .finally(() => {
        window.clearTimeout(timer);
        setLoading(false);
      });
  }

  useEffect(() => {
    loadGroup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    <div className="min-h-screen overflow-x-clip bg-[var(--paper)]">
      <Navbar />
      <section className="relative flex min-h-[180px] items-end overflow-hidden sm:min-h-[210px]">
        <MediaBackdrop
          name="group"
          overlayClassName="bg-gradient-to-t from-black/80 via-black/48 to-black/30"
        />
        <div className="ui-shell relative z-10 flex flex-wrap items-end justify-between gap-4 py-6 text-white sm:py-8">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-white/80">
              Shared guest ticket · Only organiser can approve
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              {group?.title ?? 'Shared Group Order'}
            </h1>
          </div>
          {group && group.items.length > 0 && (
            <div className="flex -space-x-2" aria-label="Friends at this table">
              {[...new Set(group.items.map((i) => i.guest_name))].slice(0, 6).map((name) => (
                <span
                  key={name}
                  title={name}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/80 bg-[var(--leaf)] font-ticket text-xs font-bold text-white"
                >
                  {(name.trim()[0] ?? 'F').toUpperCase()}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <main className="ui-shell py-8">
        {loading ? (
          <p className="ui-card p-6 font-ticket text-sm text-[var(--ink-muted)]">
            Loading shared ticket…
          </p>
        ) : error || !group ? (
          <div className="ui-card border-[var(--chilli)]/40 p-6 text-sm text-[var(--chilli)]">
            <p>{error ?? 'Group order not found.'}</p>
            <button
              type="button"
              onClick={() => loadGroup()}
              className="ui-btn-secondary mt-4"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="ui-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
                    Shared Guest Ticket · Only Organiser Can Approve
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold">{group.title}</h2>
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
