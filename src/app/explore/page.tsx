'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CartSheet, type SheetCartState } from '@/components/CartSheet';
import { CuisinePhoto } from '@/components/CuisinePhoto';
import { Navbar } from '@/components/Navbar';
import { getClientSession } from '@/lib/client-auth';

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'] as const;
const CUISINES = [
  '',
  'South Indian',
  'North Indian',
  'Chinese',
  'Biryani',
  'Street Food',
  'Healthy',
  'Seafood',
  'Desserts',
] as const;

interface RestaurantItem {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  rating: number;
  eta_minutes: number;
  is_open: boolean;
  open_hours: string;
  price_band: number;
  matching_dish_count: number;
  untrusted_description: string;
  top_dishes: Array<{ dish_id: string; name: string; price: number; spice_level: number }>;
}

export default function ExplorePage() {
  const router = useRouter();
  const [city, setCity] = useState('Bengaluru');
  const [cuisine, setCuisine] = useState('');
  const [query, setQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [jainOnly, setJainOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxEta, setMaxEta] = useState('');
  const [openOnly, setOpenOnly] = useState(true);
  const [cityCuisines, setCityCuisines] = useState<string[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantItem[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<SheetCartState | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10_000);
    fetch(`/api/catalog/restaurants?city=${encodeURIComponent(city)}&limit=30&open_only=true`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        const found = [
          ...new Set(
            ((json.restaurants ?? []) as Array<{ cuisine?: string }>)
              .map((r) => r.cuisine)
              .filter((c): c is string => Boolean(c)),
          ),
        ].sort();
        setCityCuisines(found);
        setCuisine((cur) => (cur && !found.includes(cur) ? '' : cur));
      })
      .catch(() => {})
      .finally(() => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [city]);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12_000);
    const params = new URLSearchParams({ city, limit: '24', open_only: String(openOnly) });
    if (cuisine) params.set('cuisine', cuisine);
    if (query.trim()) params.set('query', query.trim());
    if (vegOnly) params.set('veg_only', 'true');
    if (jainOnly) params.set('jain_only', 'true');
    if (maxPrice.trim()) params.set('max_price', maxPrice.trim());
    if (minRating.trim()) params.set('min_rating', minRating.trim());
    if (maxEta.trim()) params.set('max_eta_minutes', maxEta.trim());

    setLoading(true);
    setError(null);
    fetch(`/api/restaurants?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.message ?? 'Could not load restaurants.');
        setRestaurants(json.restaurants ?? []);
        setNote(json.note ?? null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setError('Restaurants took too long to load. Please retry.');
          return;
        }
        setError(err instanceof Error ? err.message : 'Failed to load restaurants.');
      })
      .finally(() => {
        window.clearTimeout(timer);
        setLoading(false);
      });

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [city, cuisine, query, vegOnly, jainOnly, maxPrice, minRating, maxEta, openOnly, reloadTick]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const q = sp.get('query');
      const c = sp.get('cuisine');
      const ci = sp.get('city');
      if (q) setQuery(q);
      if (c) setCuisine(c);
      if (ci && (CITIES as readonly string[]).includes(ci)) setCity(ci);
    }
    void getClientSession().then((sess) => {
      if (!sess.authenticated) return;
      fetch('/api/cart')
        .then(async (res) => {
          if (!res.ok) return;
          const json = await res.json();
          if (json.cart) setCart(json.cart);
        })
        .catch(() => {});
    });
  }, []);

  function surpriseMe() {
    const safeOpen = restaurants.filter((r) => r.is_open && r.matching_dish_count > 0);
    if (safeOpen.length === 0) return;
    const pick = safeOpen[Math.floor(Math.random() * safeOpen.length)]!;
    router.push(`/restaurants/${pick.id}`);
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--paper)]">
      <Navbar />
      <main className="ui-shell py-10 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
              Safety-checked menus in {city}
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Explore restaurants
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={restaurants.filter((r) => r.is_open && r.matching_dish_count > 0).length === 0}
              onClick={() => surpriseMe()}
              className="ui-btn-secondary disabled:opacity-45"
            >
              Surprise me within my budget
            </button>
            <Link href="/genie" className="ui-btn-primary">
              Ask Genie →
            </Link>
          </div>
        </div>

        {/* Sticky filter bar */}
        <div className="sticky top-[57px] z-20 -mx-4 mt-6 border-b border-[var(--border)] bg-[var(--paper)]/94 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
          {cityCuisines.length > 0 && (
            <div className="flex flex-wrap gap-2" aria-label={`Cuisines available in ${city}`}>
              <button
                type="button"
                onClick={() => setCuisine('')}
                className={`rounded-full border px-3 py-1 font-ticket text-xs transition ${
                  cuisine === ''
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                    : 'border-[var(--border)] bg-[var(--paper-elevated)] text-[var(--ink)]'
                }`}
              >
                All ({city})
              </button>
              {cityCuisines.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCuisine(c === cuisine ? '' : c)}
                  className={`rounded-full border px-3 py-1 font-ticket text-xs transition ${
                    cuisine === c
                      ? 'border-[var(--chilli)] bg-[var(--chilli)] text-white'
                      : 'border-[var(--border)] bg-[var(--paper-elevated)] text-[var(--ink)] hover:border-[var(--ink)]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <section
            aria-label="Filters"
            className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-8"
          >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dish or restaurant…"
            className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm lg:col-span-2"
          />
          <select
            aria-label="City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Cuisine"
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
            className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
          >
            {CUISINES.filter((c) => !c || cityCuisines.length === 0 || cityCuisines.includes(c)).map((c) => (
              <option key={c || 'all'} value={c}>
                {c || 'All cuisines'}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={50}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max dish ₹"
            aria-label="Max dish price"
            className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
          />
          <select
            aria-label="Minimum rating"
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
          >
            <option value="">Any rating</option>
            <option value="3.5">3.5+ ★</option>
            <option value="4.0">4.0+ ★</option>
            <option value="4.5">4.5+ ★</option>
          </select>
          <select
            aria-label="Max delivery time"
            value={maxEta}
            onChange={(e) => setMaxEta(e.target.value)}
            className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
          >
            <option value="">Any ETA</option>
            <option value="25">≤ 25 min</option>
            <option value="30">≤ 30 min</option>
            <option value="40">≤ 40 min</option>
            <option value="60">≤ 60 min</option>
          </select>
          <div className="flex flex-wrap items-center gap-2 font-ticket text-xs">
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} />
              Veg
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={jainOnly} onChange={(e) => setJainOnly(e.target.checked)} />
              Jain
            </label>
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
              Open
            </label>
          </div>
        </section>
        </div>

        {note && (
          <div className="mt-4 rounded-md border border-[var(--turmeric)]/50 bg-[var(--turmeric)]/10 px-4 py-2.5 text-sm text-[var(--turmeric)]">
            {note}
          </div>
        )}

        {error && (
          <div className="kp-panel-strong mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-4 py-3 text-sm text-[var(--chilli)]">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="rounded border border-[var(--chilli)]/50 px-3 py-1 text-xs font-semibold hover:bg-[var(--chilli)]/10"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]"
              />
            ))}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-[var(--border)] bg-[var(--paper-elevated)] p-10 text-center">
            <p className="font-display text-lg font-bold">No matching restaurants</p>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Try loosening your cuisine, price, or diet filters.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => (
              <Link
                key={r.id}
                href={`/restaurants/${r.id}`}
                className="group ui-card overflow-hidden hover:-translate-y-0.5 hover:border-[var(--ink)]/35 hover:shadow-md"
              >
                <CuisinePhoto cuisine={r.cuisine} showIllustrative className="h-36 w-full">
                  <span
                    className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 font-ticket text-[10px] font-bold uppercase backdrop-blur-sm ${
                      r.is_open
                        ? 'bg-emerald-600/85 text-white'
                        : 'bg-red-700/85 text-white'
                    }`}
                  >
                    {r.is_open ? 'OPEN' : 'CLOSED'}
                  </span>
                </CuisinePhoto>

                <div className="flex flex-col justify-between p-4">
                  <div>
                    <h2 className="truncate font-display text-lg font-bold leading-snug">
                      {r.name}
                    </h2>
                    <p className="mt-0.5 font-ticket text-xs text-[var(--ink-muted)]">
                      {r.cuisine} · ★ {r.rating.toFixed(1)} · ~{r.eta_minutes}m
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {r.untrusted_description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 font-ticket text-xs">
                    <span className="text-[var(--ink-muted)]">
                      {r.matching_dish_count} safe dish{r.matching_dish_count === 1 ? '' : 'es'}
                    </span>
                    {r.top_dishes[0] && (
                      <span className="font-bold text-[var(--ink)]">
                        from ₹{r.top_dishes[0].price}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {cart && cart.items.length > 0 && (
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="fixed bottom-20 right-4 z-30 flex items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 font-ticket text-xs font-bold text-[var(--paper)] shadow-lg md:bottom-6"
          >
            <span>Ticket ({cart.items.reduce((s, i) => s + i.quantity, 0)})</span>
            <span>₹{cart.total}</span>
          </button>
        )}

        <CartSheet
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          cart={cart}
          onCartUpdated={setCart}
        />
      </main>
    </div>
  );
}
