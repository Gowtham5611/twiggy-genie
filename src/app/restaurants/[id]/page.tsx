'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Navbar } from '@/components/Navbar';

interface MenuDish {
  dish_id: string;
  name: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[] | null;
  price: number;
  prep_minutes: number;
  rating: number;
  eta_minutes: number;
  safety_status: 'safe' | 'blocked';
  safety_reasons: string[];
}

interface RestaurantInfo {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  untrusted_description: string;
  rating: number;
  open_hours: string;
  is_open: boolean;
  base_eta_minutes: number;
}

export default function RestaurantPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? '';
  const [restaurant, setRestaurant] = useState<RestaurantInfo | null>(null);
  const [menu, setMenu] = useState<MenuDish[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/restaurants/${encodeURIComponent(id)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message ?? 'Restaurant not found.');
        setRestaurant(json.restaurant);
        setMenu(json.menu ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load menu.'))
      .finally(() => setLoading(false));
  }, [id]);

  async function addDish(dish: MenuDish) {
    setAddingId(dish.dish_id);
    setToast(null);
    try {
      const res = await fetch('/api/cart/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dish_id: dish.dish_id, quantity: 1 }),
      });
      const json = await res.json();
      if (res.status === 401) {
        setToast({ kind: 'err', text: 'Please log in first to add dishes to your cart.' });
        return;
      }
      if (!res.ok) {
        setToast({ kind: 'err', text: json.message ?? 'Dish could not be added.' });
        return;
      }
      setToast({
        kind: 'ok',
        text: `Added ${dish.name} — ticket total now ₹${json.cart?.total ?? 0}.`,
      });
    } catch {
      setToast({ kind: 'err', text: 'Network error.' });
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link href="/explore" className="font-ticket text-xs text-[var(--ink-muted)] hover:underline">
          ← Back to Explore
        </Link>

        {loading ? (
          <div className="mt-6 h-60 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]" />
        ) : error || !restaurant ? (
          <div className="mt-6 rounded-lg border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 p-6 text-sm text-[var(--chilli)]">
            {error ?? 'Restaurant not found.'}
          </div>
        ) : (
          <>
            <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-ticket text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                    {restaurant.id} · {restaurant.city} · {restaurant.cuisine}
                  </p>
                  <h1 className="mt-1 font-display text-3xl font-bold">{restaurant.name}</h1>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    ★ {restaurant.rating.toFixed(1)} · ~{restaurant.base_eta_minutes} min · Hours {restaurant.open_hours}
                  </p>
                  <p className="mt-2 text-xs italic text-[var(--ink-muted)]">
                    {restaurant.untrusted_description}
                  </p>
                </div>
                <span
                  className={`rounded px-2.5 py-1 font-ticket text-xs font-bold uppercase ${
                    restaurant.is_open
                      ? 'bg-[var(--leaf)]/15 text-[var(--leaf)]'
                      : 'bg-[var(--chilli)]/15 text-[var(--chilli)]'
                  }`}
                >
                  {restaurant.is_open ? 'OPEN' : 'CLOSED'}
                </span>
              </div>
              {!restaurant.is_open && (
                <p className="mt-3 rounded border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3 py-2 text-xs text-[var(--chilli)]">
                  This restaurant is closed and cannot accept cart additions or orders.
                </p>
              )}
            </div>

            {toast && (
              <div
                className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border px-4 py-2.5 text-sm ${
                  toast.kind === 'ok'
                    ? 'border-[var(--leaf)]/40 bg-[var(--leaf)]/10 text-[var(--leaf)]'
                    : 'border-[var(--chilli)]/40 bg-[var(--chilli)]/10 text-[var(--chilli)]'
                }`}
              >
                <span>{toast.text}</span>
                {toast.kind === 'ok' && (
                  <Link href="/genie" className="font-semibold underline">
                    Review in Genie →
                  </Link>
                )}
              </div>
            )}

            <h2 className="mt-8 font-display text-xl font-bold">
              Safety-Checked Menu ({menu.length})
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {menu.map((dish) => {
                const blocked = dish.safety_status !== 'safe';
                return (
                  <li
                    key={dish.dish_id}
                    className={`ticket-stamp flex flex-col justify-between rounded-lg border p-4 font-ticket text-sm ${
                      blocked
                        ? 'border-[var(--chilli)]/40 bg-[var(--chilli)]/5'
                        : 'border-[var(--border)] bg-[var(--paper-elevated)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`font-semibold ${
                            blocked ? 'line-through decoration-[var(--chilli)] decoration-2 text-[var(--ink-muted)]' : ''
                          }`}
                        >
                          {dish.name}
                        </span>
                        <span className="shrink-0 font-bold">₹{dish.price}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1 text-[10px]">
                        <span className="rounded bg-[var(--paper)] px-1.5 py-0.5">
                          {dish.jain_friendly ? 'JAIN' : dish.veg_type.toUpperCase()}
                        </span>
                        <span className="rounded bg-[var(--paper)] px-1.5 py-0.5">
                          spice {dish.spice_level}/5
                        </span>
                        <span className="rounded bg-[var(--paper)] px-1.5 py-0.5">
                          ★ {dish.rating.toFixed(1)}
                        </span>
                        {dish.allergens && dish.allergens.length > 0 && (
                          <span className="rounded bg-[var(--turmeric)]/15 px-1.5 py-0.5 text-[var(--turmeric)]">
                            {dish.allergens.join(', ')}
                          </span>
                        )}
                      </div>
                      {blocked && (
                        <p className="mt-2 text-[11px] text-[var(--chilli)]">
                          ✕ {dish.safety_reasons.join(' ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-dashed border-[var(--border)] pt-2">
                      <span className="text-[10px] text-[var(--ink-muted)]">
                        {dish.dish_id} · {dish.prep_minutes}m prep
                      </span>
                      <button
                        type="button"
                        disabled={blocked || !restaurant.is_open || addingId === dish.dish_id}
                        onClick={() => void addDish(dish)}
                        className="rounded bg-[var(--ink)] px-3 py-1 text-xs font-semibold text-[var(--paper)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {addingId === dish.dish_id ? 'Adding…' : blocked ? 'Blocked' : '+ Add'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
