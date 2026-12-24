'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CartSheet, type SheetCartState } from '@/components/CartSheet';
import { DishArt } from '@/components/DishArt';
import { Navbar } from '@/components/Navbar';
import { SafetyPassport } from '@/components/SafetyPassport';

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
  score?: number;
  reasons?: string[];
  safety_status: 'safe' | 'blocked';
  safety_reasons: string[];
  inferred_allergens?: string[];
  allergen_data_status?: 'verified' | 'inferred_risk' | 'unknown';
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
  const [cart, setCart] = useState<SheetCartState | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    fetch('/api/cart')
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        if (json.cart) setCart(json.cart);
      })
      .catch(() => {});
  }, []);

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
      if (json.cart) setCart(json.cart);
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
            <ul className="kp-tilt-stage mt-3 grid gap-3 sm:grid-cols-2">
              {menu.map((dish) => {
                const blocked = dish.safety_status !== 'safe';
                const safeAlt = blocked ? menu.find((m) => m.safety_status === 'safe') : null;
                return (
                  <li
                    key={dish.dish_id}
                    className={`kp-card-3d ticket-stamp flex flex-col justify-between rounded-xl border p-4 font-ticket text-sm ${
                      blocked
                        ? 'border-[var(--chilli)]/40 bg-[var(--chilli)]/5'
                        : 'border-[var(--border)] bg-[var(--paper-elevated)]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <DishArt
                        name={dish.name}
                        cuisine={restaurant.cuisine}
                        blocked={blocked}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`font-semibold leading-snug ${
                              blocked
                                ? 'line-through decoration-[var(--chilli)] decoration-2 text-[var(--ink-muted)]'
                                : ''
                            }`}
                          >
                            {dish.name}
                          </span>
                          <span className="shrink-0 font-bold">₹{dish.price}</span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1 text-[10px]">
                          <span
                            className={`rounded px-1.5 py-0.5 font-bold ${
                              dish.veg_type === 'veg'
                                ? 'bg-[var(--leaf)]/15 text-[var(--leaf)]'
                                : dish.veg_type === 'egg'
                                  ? 'bg-[var(--turmeric)]/20 text-[var(--turmeric)]'
                                  : 'bg-[var(--chilli)]/15 text-[var(--chilli)]'
                            }`}
                          >
                            {dish.jain_friendly ? 'JAIN' : dish.veg_type.toUpperCase()}
                          </span>
                          <span className="rounded bg-[var(--paper)] px-1.5 py-0.5">
                            spice {dish.spice_level}/5
                          </span>
                          <span className="rounded bg-[var(--paper)] px-1.5 py-0.5">
                            ~{dish.eta_minutes}m
                          </span>
                          {!blocked ? (
                            <span className="rounded bg-[var(--leaf)]/15 px-1.5 py-0.5 text-[var(--leaf)]">
                              ✓ SAFE
                            </span>
                          ) : (
                            <span className="rounded bg-[var(--chilli)]/15 px-1.5 py-0.5 text-[var(--chilli)]">
                              ✕ BLOCKED
                            </span>
                          )}
                        </div>
                        {blocked && (
                          <div className="mt-2 space-y-1 text-[11px]">
                            <p className="text-[var(--chilli)]">
                              ✕ {dish.safety_reasons.join(' ')}
                            </p>
                            {safeAlt && restaurant.is_open && (
                              <button
                                type="button"
                                onClick={() => void addDish(safeAlt)}
                                className="font-semibold text-[var(--leaf)] underline"
                              >
                                Try safe alt: {safeAlt.name} (₹{safeAlt.price}) →
                              </button>
                            )}
                          </div>
                        )}
                        <SafetyPassport dish={dish} restaurantOpen={restaurant.is_open} />
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-dashed border-[var(--border)] pt-2">
                      <span className="text-[10px] text-[var(--ink-muted)]">
                        {dish.dish_id} · ★ {dish.rating.toFixed(1)} · {dish.prep_minutes}m prep
                      </span>
                      <button
                        type="button"
                        disabled={blocked || !restaurant.is_open || addingId === dish.dish_id}
                        onClick={() => void addDish(dish)}
                        className="rounded bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--paper)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {addingId === dish.dish_id ? 'Adding…' : blocked ? 'Blocked' : '+ Add'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            {cart && cart.items.length > 0 && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="fixed bottom-20 right-4 z-30 flex items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 font-ticket text-xs font-bold text-[var(--paper)] shadow-lg md:bottom-6"
              >
                <span>Open Ticket ({cart.items.reduce((s, i) => s + i.quantity, 0)})</span>
                <span>₹{cart.total}</span>
              </button>
            )}

            <CartSheet
              open={cartOpen}
              onClose={() => setCartOpen(false)}
              cart={cart}
              onCartUpdated={setCart}
            />
          </>
        )}
      </main>
    </div>
  );
}
