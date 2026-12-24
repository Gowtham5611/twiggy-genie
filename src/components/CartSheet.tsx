'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export interface SheetCartItem {
  item_id: string;
  dish_id: string;
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  safety_status: 'safe' | 'blocked';
  safety_reasons: string[];
}

export interface SheetCartState {
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
    is_open: boolean;
    eta_minutes: number;
  } | null;
  items: SheetCartItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  above_high_value_threshold: boolean;
  all_items_safe: boolean;
}

interface CartSheetProps {
  open: boolean;
  onClose: () => void;
  cart: SheetCartState | null;
  onCartUpdated: (next: SheetCartState) => void;
  onOrderPlaced?: (order: { id: string; restaurant_name: string; total: number; status: string; eta_minutes: number }) => void;
}

export function CartSheet({
  open,
  onClose,
  cart,
  onCartUpdated,
  onOrderPlaced,
}: CartSheetProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    confirmation_id: string | null;
    requires_high_value_ack: boolean;
    total: number;
    budget_warning?: string | null;
  } | null>(null);
  const [orderPlaced, setOrderPlaced] = useState<{ id: string; total: number; status: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [holdPct, setHoldPct] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setHoldPct(0);
      setErr(null);
    }
  }, [open]);

  if (!open) return null;

  async function updateQty(itemId: string, quantity: number) {
    setBusyId(itemId);
    setErr(null);
    setPreview(null);
    try {
      const res = await fetch(`/api/cart/items/${encodeURIComponent(itemId)}`, {
        method: quantity === 0 ? 'DELETE' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: quantity === 0 ? undefined : JSON.stringify({ quantity }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not update cart.');
      if (json.cart) onCartUpdated(json.cart);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Cart update failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function requestPreview(ackHighValue = false) {
    setBusyId('preview');
    setErr(null);
    try {
      const res = await fetch('/api/orders/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acknowledge_high_value: ackHighValue }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not preview order.');
      setPreview({
        confirmation_id: json.confirmation_id,
        requires_high_value_ack: Boolean(json.requires_high_value_ack),
        total: json.cart?.total ?? cart?.total ?? 0,
        budget_warning: json.budget_warning ?? null,
      });
      if (json.cart) onCartUpdated(json.cart);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Preview failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmOrder() {
    if (!preview) return;
    if (preview.requires_high_value_ack) {
      await requestPreview(true);
      return;
    }
    if (!preview.confirmation_id) return;
    setBusyId('place');
    setErr(null);
    try {
      const res = await fetch('/api/orders/place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation_id: preview.confirmation_id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not place demo order.');
      if (json.order) {
        setOrderPlaced({ id: json.order.id, total: json.order.total, status: json.order.status });
        setPreview(null);
        onOrderPlaced?.(json.order);
        onCartUpdated({
          restaurant: null,
          items: [],
          subtotal: 0,
          delivery_fee: 0,
          total: 0,
          above_high_value_threshold: false,
          all_items_safe: true,
        });
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Order failed.');
    } finally {
      setBusyId(null);
      setHoldPct(0);
    }
  }

  function startHold() {
    if (busyId) return;
    setHoldPct(0);
    const t0 = Date.now();
    holdIntervalRef.current = window.setInterval(() => {
      setHoldPct(Math.min(100, ((Date.now() - t0) / 550) * 100));
    }, 30);
    holdTimerRef.current = window.setTimeout(() => {
      stopHold();
      void confirmOrder();
    }, 550);
  }

  function stopHold() {
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    if (holdIntervalRef.current) window.clearInterval(holdIntervalRef.current);
    holdTimerRef.current = null;
    holdIntervalRef.current = null;
    setHoldPct(0);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Your kitchen ticket cart"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5 font-ticket text-sm shadow-2xl md:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border)] md:hidden" />
        <div className="flex items-center justify-between border-b border-dashed border-[var(--border)] pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest">Kitchen Ticket</p>
            <p className="text-[11px] text-[var(--ink-muted)]">
              {cart?.restaurant
                ? `${cart.restaurant.name} · ETA ~${cart.restaurant.eta_minutes}m`
                : 'Empty ticket'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[var(--border)] px-2.5 py-1 text-xs"
          >
            Close
          </button>
        </div>

        {err && (
          <div className="mt-3 rounded-md border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3 py-2 text-xs text-[var(--chilli)]">
            {err}
          </div>
        )}

        {orderPlaced ? (
          <div className="animate-stamp-slam mt-4 rounded-lg border-2 border-[var(--leaf)] bg-[var(--leaf)]/10 p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--leaf)]">
              ✓ STAMPED · {orderPlaced.status}
            </p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Demo order placed — no payment charged (₹{orderPlaced.total}).
            </p>
            <Link
              href="/orders"
              onClick={onClose}
              className="mt-3 inline-block rounded-md bg-[var(--leaf)] px-4 py-2 text-xs font-bold text-white"
            >
              Track Live Order →
            </Link>
          </div>
        ) : !cart || cart.items.length === 0 ? (
          <p className="py-10 text-center text-xs text-[var(--ink-muted)]">
            Your ticket is empty. Add safe dishes from Explore or ask Genie.
          </p>
        ) : (
          <>
            <ul className="mt-3 space-y-2.5">
              {cart.items.map((item) => (
                <li
                  key={item.item_id}
                  className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate font-semibold ${
                        item.safety_status === 'blocked' ? 'line-through text-[var(--chilli)]' : ''
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="text-[10px] text-[var(--ink-muted)]">
                      ₹{item.unit_price} each ·{' '}
                      {item.jain_friendly ? 'JAIN' : item.veg_type.toUpperCase()} · spice{' '}
                      {item.spice_level}/5
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Decrease quantity of ${item.name}`}
                      disabled={busyId === item.item_id}
                      onClick={() => void updateQty(item.item_id, item.quantity - 1)}
                      className="h-7 w-7 rounded border border-[var(--border)] font-bold hover:border-[var(--ink)] disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase quantity of ${item.name}`}
                      disabled={busyId === item.item_id}
                      onClick={() => void updateQty(item.item_id, item.quantity + 1)}
                      className="h-7 w-7 rounded border border-[var(--border)] font-bold hover:border-[var(--ink)] disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>

                  <span className="w-12 text-right font-bold">₹{item.line_total}</span>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-1 text-xs">
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Subtotal</span>
                <span>₹{cart.subtotal}</span>
              </div>
              <div className="flex justify-between text-[var(--ink-muted)]">
                <span>Delivery fee (free ≥ ₹500)</span>
                <span>{cart.delivery_fee === 0 ? 'FREE' : `₹${cart.delivery_fee}`}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2 text-base font-bold">
                <span>TOTAL</span>
                <span>₹{cart.total}</span>
              </div>
            </div>

            <p className="mt-3 rounded bg-[var(--paper)] px-2.5 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Demo order, no payment
            </p>

            {!preview ? (
              <button
                type="button"
                disabled={busyId === 'preview'}
                onClick={() => void requestPreview(false)}
                className="mt-3 w-full rounded-md bg-[var(--ink)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--paper)] disabled:opacity-50"
              >
                {busyId === 'preview' ? 'Preparing Preview…' : 'Preview Demo Order'}
              </button>
            ) : (
              <div className="mt-3 space-y-2 rounded-md border border-[var(--turmeric)]/50 bg-[var(--turmeric)]/10 p-3">
                {preview.budget_warning && (
                  <p className="text-[11px] text-[var(--chilli)]">{preview.budget_warning}</p>
                )}
                <button
                  type="button"
                  disabled={busyId === 'place' || busyId === 'preview'}
                  onMouseDown={startHold}
                  onMouseUp={stopHold}
                  onMouseLeave={stopHold}
                  onTouchStart={startHold}
                  onTouchEnd={stopHold}
                  onKeyDown={(e) => {
                    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold();
                  }}
                  onKeyUp={stopHold}
                  onClick={(e) => {
                    if (e.detail === 0) void confirmOrder();
                  }}
                  className="relative w-full overflow-hidden rounded-md bg-[var(--ink)] px-3 py-3 text-xs font-bold uppercase tracking-wider text-[var(--paper)] select-none disabled:opacity-50"
                >
                  <span
                    className="absolute inset-y-0 left-0 bg-[var(--leaf)] transition-all duration-75"
                    style={{ width: `${holdPct}%` }}
                  />
                  <span className="relative z-10">
                    {busyId === 'place'
                      ? 'Stamping…'
                      : preview.requires_high_value_ack
                        ? 'Hold to Acknowledge >₹2,000'
                        : 'Hold to Stamp Demo Order'}
                  </span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
