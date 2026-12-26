'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { MediaBackdrop } from '@/components/MediaBackdrop';
import { Navbar } from '@/components/Navbar';
import { getClientSession } from '@/lib/client-auth';

interface RestOption {
  id: string;
  name: string;
  city: string;
  cuisine: string;
}

interface OrganiserGroup {
  id: string;
  title: string;
  restaurant_name: string;
  status: string;
  expires_at: string;
  order_id: string | null;
}

export default function GroupOrganiserPage() {
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState<RestOption[]>([]);
  const [groups, setGroups] = useState<OrganiserGroup[]>([]);
  const [restaurantId, setRestaurantId] = useState('');
  const [title, setTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const [createdLink, setCreatedLink] = useState<string | null>(null);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [previewInfo, setPreviewInfo] = useState<{
    confirmation_id: string | null;
    requires_high_value_ack: boolean;
    total: number;
  } | null>(null);
  const [conflictWarning, setConflictWarning] = useState<{
    message: string;
    conflicts: Array<{ guest_name: string; dish_name: string; reasons: string[] }>;
  } | null>(null);
  const [orgConflictAcked, setOrgConflictAcked] = useState(false);
  const [orderDone, setOrderDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function loadGroups() {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 9000);
    try {
      const sess = await getClientSession();
      if (!sess.authenticated) {
        setUnauth(true);
        return;
      }
      const gRes = await fetch('/api/groups', { signal: controller.signal, cache: 'no-store' });
      if (gRes.status === 401) {
        setUnauth(true);
        return;
      }
      if (!gRes.ok) throw new Error('Could not load group orders.');
      const gJson = await gRes.json();
      if (gJson?.groups) setGroups(gJson.groups);

      const rRes = await fetch('/api/restaurants?city=Bengaluru&limit=20', {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (rRes.ok) {
        const rJson = await rRes.json();
        const list = (rJson?.restaurants ?? []) as RestOption[];
        setRestaurants(list);
        if (list[0]) setRestaurantId(list[0].id);
      }
    } catch (err) {
      setError(
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Loading timed out. Please retry.'
          : err instanceof Error
            ? err.message
            : 'Failed to load group orders.',
      );
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadGroups();
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!restaurantId) return;
    setCreating(true);
    setError(null);
    setPreviewInfo(null);
    setOrderDone(null);
    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurant_id: restaurantId,
          title: title.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not create group order.');
      const url = `${window.location.origin}${json.share_path}`;
      setCreatedLink(url);
      setCreatedToken(json.share_token);
      setGroups((prev) => [json.group, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating group order.');
    } finally {
      setCreating(false);
    }
  }

  async function handleCheckout(
    action: 'preview' | 'place',
    ackHighValue = false,
    ackOrganiserConflict = false,
  ) {
    if (!createdToken) return;
    setError(null);
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(createdToken)}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          confirmation_id: previewInfo?.confirmation_id ?? undefined,
          acknowledge_high_value: ackHighValue,
          acknowledge_organiser_conflict: ackOrganiserConflict,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Checkout failed.');
      if (json.requires_organiser_conflict_ack) {
        setConflictWarning({
          message: json.message,
          conflicts: json.organiser_conflicts ?? [],
        });
        setOrgConflictAcked(false);
        setPreviewInfo(null);
        return;
      }
      setConflictWarning(null);
      if (ackOrganiserConflict) setOrgConflictAcked(true);
      if (action === 'preview' && json.preview) {
        setPreviewInfo({
          confirmation_id: json.preview.confirmation_id,
          requires_high_value_ack: json.preview.requires_high_value_ack,
          total: json.preview.cart?.total ?? 0,
        });
      }
      if (action === 'place' && json.order) {
        const shortId = String(json.order.id ?? '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
        setOrderDone(`Order #${shortId} placed (₹${json.order.total})!`);
        setPreviewInfo(null);
        setOrgConflictAcked(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error during group checkout.');
    }
  }

  async function copyLink() {
    if (!createdLink) return;
    try {
      await navigator.clipboard.writeText(createdLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--paper)]">
      <Navbar />

      {/* Friends-dining video header */}
      <section className="relative flex min-h-[220px] items-end overflow-hidden sm:min-h-[250px]">
        <MediaBackdrop
          name="group"
          overlayClassName="bg-gradient-to-t from-black/80 via-black/48 to-black/30"
        />
        <div className="ui-shell relative z-10 flex flex-wrap items-end justify-between gap-4 py-8 text-white sm:py-10">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-white/80">
              Order together · Share a private expiring link
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Group Orders
            </h1>
          </div>
          {!unauth && groups.length > 0 && (
            <div className="flex -space-x-2" aria-label="Active group orders">
              {groups.slice(0, 5).map((g) => (
                <span
                  key={g.id}
                  title={g.title}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/80 bg-[var(--chilli)] font-ticket text-xs font-bold text-white"
                >
                  {(g.title.trim()[0] ?? 'G').toUpperCase()}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <main className="ui-shell max-w-4xl py-8 sm:py-10">
        {loading ? (
          <div className="ui-card p-6 font-ticket text-sm text-[var(--ink-muted)]">
            Loading your group orders…
          </div>
        ) : error && !unauth && groups.length === 0 && restaurants.length === 0 ? (
          <div className="ui-card border-[var(--chilli)]/40 p-6 text-center">
            <p className="text-sm text-[var(--chilli)]">{error}</p>
            <button
              type="button"
              onClick={() => void loadGroups()}
              className="ui-btn-secondary mt-3"
            >
              Retry
            </button>
          </div>
        ) : unauth ? (
          <div className="ui-card p-10 text-center">
            <p className="font-display text-2xl font-bold">Log in to host a group order</p>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Friends add items from an expiring share link — only you can preview and approve.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="/login" className="ui-btn-primary">
                Log in
              </Link>
              <Link href="/signup" className="ui-btn-secondary">
                Sign up
              </Link>
            </div>
          </div>
        ) : (
          <>
            <form
              onSubmit={onCreate}
              className="ui-card space-y-4 p-6"
            >
              <h2 className="font-display text-lg font-bold">Start a Shared Kitchen Ticket</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="rest" className="block text-xs font-medium text-[var(--ink-muted)]">
                    Open Restaurant
                  </label>
                  <select
                    id="rest"
                    value={restaurantId}
                    onChange={(e) => setRestaurantId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
                  >
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.cuisine})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="title" className="block text-xs font-medium text-[var(--ink-muted)]">
                    Title (optional)
                  </label>
                  <input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Friday Team Lunch"
                    className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)] disabled:opacity-50"
              >
                {creating ? 'Creating…' : 'Create Expiring Share Link (2h)'}
              </button>
            </form>

            {error && (
              <div className="mt-4 rounded-md border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-4 py-2.5 text-sm text-[var(--chilli)]">
                {error}
              </div>
            )}

            {createdLink && (
              <section className="mt-6 rounded-xl border border-[var(--leaf)]/50 bg-[var(--leaf)]/5 p-5 font-ticket text-sm">
                <p className="text-xs font-bold uppercase text-[var(--leaf)]">
                  Share this link with friends (stored hashed in DB)
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="break-all rounded bg-[var(--paper-elevated)] px-2.5 py-1.5 text-xs">
                    {createdLink}
                  </code>
                  <button
                    type="button"
                    onClick={() => void copyLink()}
                    className="rounded bg-[var(--leaf)] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    {copied ? 'Copied!' : 'Copy link'}
                  </button>
                  <Link
                    href={`/group/${createdToken}`}
                    className="rounded border border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1.5 text-xs font-semibold"
                  >
                    Open guest view →
                  </Link>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-dashed border-[var(--border)] pt-3">
                  <button
                    type="button"
                    onClick={() => void handleCheckout('preview', false, false)}
                    className="rounded bg-[var(--ink)] px-3 py-1.5 text-xs font-semibold text-[var(--paper)]"
                  >
                    Preview Group Order
                  </button>
                  {conflictWarning && (
                    <div className="w-full rounded border border-[var(--chilli)]/50 bg-[var(--chilli)]/10 p-3 text-xs text-[var(--chilli)]">
                      <p className="font-bold">Organiser Safety Conflict Warning</p>
                      <p className="mt-1">{conflictWarning.message}</p>
                      <button
                        type="button"
                        onClick={() => void handleCheckout('preview', false, true)}
                        className="mt-2 rounded bg-[var(--chilli)] px-3 py-1 font-semibold text-white"
                      >
                        I understand — Acknowledge &amp; Preview
                      </button>
                    </div>
                  )}
                  {previewInfo?.requires_high_value_ack && (
                    <button
                      type="button"
                      onClick={() => void handleCheckout('preview', true, orgConflictAcked)}
                      className="rounded bg-[var(--turmeric)] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Acknowledge &gt;₹2,000 (₹{previewInfo.total})
                    </button>
                  )}
                  {previewInfo?.confirmation_id && (
                    <button
                      type="button"
                      onClick={() => void handleCheckout('place', true, orgConflictAcked)}
                      className="rounded bg-[var(--leaf)] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Stamp &amp; Place Order (₹{previewInfo.total})
                    </button>
                  )}
                </div>

                {orderDone && (
                  <p className="mt-3 text-xs font-bold text-[var(--leaf)]">
                    ✓ {orderDone}{' '}
                    <Link href="/orders" className="underline">
                      Track live →
                    </Link>
                  </p>
                )}
              </section>
            )}

            <section className="kp-panel mt-8 rounded-2xl border border-[var(--border)] p-5 shadow-sm">
              <h2 className="font-display text-xl font-bold">Recent Group Orders ({groups.length})</h2>
              {groups.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--ink-muted)]">No group orders created yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 font-ticket text-xs">
                  {groups.map((g) => (
                    <li
                      key={g.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-4 py-3"
                    >
                      <div>
                        <p className="font-bold">{g.title}</p>
                        <p className="text-[var(--ink-muted)]">{g.restaurant_name}</p>
                      </div>
                      <span className="rounded bg-[var(--paper)] px-2 py-0.5 uppercase">
                        {g.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
