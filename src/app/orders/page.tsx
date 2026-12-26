'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { OrderMapStatus } from '@/components/scenes/DeliveryMapScene';
import { Navbar } from '@/components/Navbar';
import { getClientSession } from '@/lib/client-auth';
import { formatOrderTicketCode } from '@/lib/format-reply';

const DeliveryMapScene = dynamic(
  () => import('@/components/scenes/DeliveryMapScene').then((m) => m.DeliveryMapScene),
  { ssr: false },
);

const PASS_STATES = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'] as const;

interface OrderItem {
  dish_id: string;
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

interface OrderSummary {
  id: string;
  restaurant_name: string;
  status: (typeof PASS_STATES)[number] | 'CANCELLED';
  delivery_address: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  eta_minutes: number;
  timestamps: {
    placed_at: string;
    delivered_at: string;
    cancelled_at: string | null;
  };
  items: OrderItem[];
}

const STATUS_LABELS: Record<string, string> = {
  PLACED: 'Placed',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const STEP_HINTS: Record<string, string> = {
  PLACED: 'Ticket clipped',
  ACCEPTED: 'Chef ready',
  PREPARING: 'Cooking fresh',
  OUT_FOR_DELIVERY: 'Rider en route',
  DELIVERED: 'At your door',
};

function formatStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase());
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const sseRef = useRef<EventSource | null>(null);

  function loadOrders() {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    getClientSession()
      .then(async (sess) => {
        if (!sess.authenticated) {
          setUnauth(true);
          return;
        }
        const res = await fetch('/api/orders', { signal: controller.signal });
        if (res.status === 401) {
          setUnauth(true);
          return;
        }
        const json = await res.json();
        if (!res.ok) throw new Error(json.message ?? 'Could not load orders.');
        const list = (json.orders ?? []) as OrderSummary[];
        setOrders(list);
        const firstActive = list.find(
          (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED',
        );
        if (firstActive) setSelectedId(firstActive.id);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setError('Orders took too long to load. Please retry.');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load orders.');
        }
      })
      .finally(() => {
        clearTimeout(timer);
        setLoading(false);
      });
  }

  useEffect(() => {
    loadOrders();
  }, []);

  // Subscribe to SSE live tracking for the selected active order
  useEffect(() => {
    if (sseRef.current) {
      sseRef.current.close();
      sseRef.current = null;
    }
    if (!selectedId) return;

    const es = new EventSource(`/api/orders/${encodeURIComponent(selectedId)}/stream`);
    sseRef.current = es;
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as { order?: OrderSummary };
        if (!data.order) return;
        const updated = data.order;
        setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        if (updated.status === 'DELIVERED' || updated.status === 'CANCELLED') {
          es.close();
        }
      } catch {}
    };
    es.onerror = () => {
      es.close();
    };
    return () => {
      es.close();
    };
  }, [selectedId]);

  async function cancelOrder(orderId: string) {
    setCancellingId(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message ?? 'Could not cancel order.');
        return;
      }
      if (json.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? json.order : o)));
      }
    } catch {
      setError('Network error while cancelling.');
    } finally {
      setCancellingId(null);
    }
  }

  const focusedOrder =
    orders.find((o) => o.id === selectedId) ??
    orders.find((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED') ??
    orders[0] ??
    null;
  const mapStatus: OrderMapStatus = focusedOrder ? focusedOrder.status : 'IDLE';

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <DeliveryMapScene status={mapStatus} etaMinutes={focusedOrder?.eta_minutes ?? null} />
      <Navbar />
      <main className="relative z-10 mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="kp-panel flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[var(--border)] px-5 py-4 shadow-sm">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-[var(--turmeric)]">
              Live order tracker
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold">Your Orders</h1>
          </div>
          <div className="flex items-center gap-3">
            {focusedOrder && focusedOrder.status !== 'DELIVERED' && focusedOrder.status !== 'CANCELLED' && (
              <span className="rounded-full border border-[var(--leaf)]/40 bg-[var(--leaf)]/12 px-3.5 py-1.5 font-ticket text-xs font-bold text-[var(--leaf)]">
                Est. arrival: ~{focusedOrder.eta_minutes} min
              </span>
            )}
            <Link
              href="/genie"
              className="rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)]"
            >
              New order →
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="kp-panel mt-6 h-40 animate-pulse rounded-xl border border-[var(--border)]" />
        ) : unauth ? (
          <div className="kp-panel-strong mt-6 rounded-2xl border border-[var(--border)] p-10 text-center shadow-sm">
            <h2 className="font-display text-2xl font-bold">Log in to track your orders</h2>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Sign in to see live 5-step progress, estimated arrival times, and past kitchen tickets.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/login"
                className="rounded-lg bg-[var(--chilli)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-5 py-2.5 text-sm font-semibold hover:border-[var(--ink)]"
              >
                Sign up
              </Link>
            </div>
          </div>
        ) : error && orders.length === 0 ? (
          <div className="kp-panel-strong mt-6 rounded-2xl border border-[var(--chilli)]/40 p-8 text-center">
            <p className="font-display text-lg font-bold text-[var(--chilli)]">{error}</p>
            <button
              type="button"
              onClick={() => loadOrders()}
              className="mt-4 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)]"
            >
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="kp-panel-strong mt-6 rounded-2xl border border-dashed border-[var(--border)] p-10 text-center shadow-sm">
            <p className="font-display text-lg font-bold">No tickets on the pass yet</p>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Place your first order in Genie or Explore to watch live SSE tracking here.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {error && (
              <div className="kp-panel rounded-md border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-4 py-2.5 text-sm text-[var(--chilli)]">
                {error}
              </div>
            )}

            {orders.map((order) => {
              const stageIdx =
                order.status === 'CANCELLED' ? -1 : PASS_STATES.indexOf(order.status);
              const cancellable =
                order.status === 'PLACED' ||
                order.status === 'ACCEPTED' ||
                order.status === 'PREPARING';
              const isLive = selectedId === order.id && order.status !== 'DELIVERED' && order.status !== 'CANCELLED';

              return (
                <article
                  key={order.id}
                  className="kp-panel-strong ticket-stamp rounded-xl border border-[var(--border)] p-5 font-ticket text-sm shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Ticket {formatOrderTicketCode(order.id)}{' '}
                        {isLive && <span className="ml-2 text-[var(--leaf)]">● Updating live</span>}
                      </p>
                      <h2 className="font-display text-xl font-bold">{order.restaurant_name}</h2>
                      <p className="text-sm text-[var(--ink-muted)]">{order.delivery_address}</p>
                    </div>
                    <div className="text-right">
                      <span
                        className={`inline-block rounded px-2.5 py-1 text-xs font-bold ${
                          order.status === 'CANCELLED'
                            ? 'bg-[var(--chilli)]/15 text-[var(--chilli)]'
                            : order.status === 'DELIVERED'
                              ? 'bg-[var(--leaf)] text-white'
                              : 'bg-[var(--turmeric)]/20 text-[var(--turmeric)]'
                        }`}
                      >
                        {formatStatusLabel(order.status)}
                      </span>
                      <p className="mt-1 text-lg font-bold">₹{order.total}</p>
                      {order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
                        <p className="text-xs text-[var(--ink-muted)]">ETA ~{order.eta_minutes} min</p>
                      )}
                    </div>
                  </div>

                  {/* Large 5-station Kitchen Pass timeline */}
                  {order.status !== 'CANCELLED' && (
                    <ol
                      aria-label={`Order status progress: ${formatStatusLabel(order.status)}`}
                      className="mt-5 grid gap-2.5 sm:grid-cols-5"
                    >
                      {PASS_STATES.map((st, idx) => {
                        const done = idx <= stageIdx;
                        const current = idx === stageIdx;
                        return (
                          <li
                            key={st}
                            className={`flex items-center gap-2.5 rounded-xl border p-3 sm:flex-col sm:items-center sm:gap-1.5 sm:text-center ${
                              current
                                ? 'border-[var(--leaf)] bg-[var(--leaf)]/14 shadow-sm'
                                : done
                                  ? 'border-[var(--leaf)]/40 bg-[var(--paper)]'
                                  : 'border-[var(--border)] bg-[var(--paper)]/50 opacity-70'
                            }`}
                          >
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                                done
                                  ? 'bg-[var(--leaf)] text-white'
                                  : 'border border-[var(--border)] bg-[var(--paper-elevated)] text-[var(--ink-muted)]'
                              }`}
                            >
                              {done ? '✓' : idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`text-xs font-bold ${
                                  done ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'
                                }`}
                              >
                                {formatStatusLabel(st)}
                              </p>
                              <p className="text-[11px] text-[var(--ink-muted)]">
                                {STEP_HINTS[st]}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  <ul className="mt-4 space-y-1 border-t border-dashed border-[var(--border)] pt-3 text-xs">
                    {order.items.map((item, i) => (
                      <li key={`${item.dish_id}_${i}`} className="flex justify-between">
                        <span>
                          {item.quantity}× {item.name}
                        </span>
                        <span>₹{item.line_total}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[var(--border)] pt-3 text-xs">
                    {order.status === 'DELIVERED' ? (
                      <span className="rounded bg-[var(--leaf)]/15 px-3 py-1 font-semibold text-[var(--leaf)]">
                        ✓ Delivered
                      </span>
                    ) : order.status === 'CANCELLED' ? (
                      <span className="rounded bg-[var(--chilli)]/15 px-3 py-1 font-semibold text-[var(--chilli)]">
                        Cancelled
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedId(order.id)}
                        className="rounded border border-[var(--border)] px-3 py-1 hover:border-[var(--ink)]"
                      >
                        {isLive ? 'Streaming live…' : 'Track live'}
                      </button>
                    )}
                    {cancellable && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => void cancelOrder(order.id)}
                        className="rounded border border-[var(--chilli)]/50 px-3 py-1 text-[var(--chilli)] hover:bg-[var(--chilli)]/10 disabled:opacity-50"
                      >
                        {cancellingId === order.id ? 'Cancelling…' : 'Cancel order'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
