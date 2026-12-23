'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navbar } from '@/components/Navbar';
import { VoiceControls, speakReplyIfSupported } from '@/components/VoiceControls';

interface ToolTraceEntry {
  tool: string;
  label: string;
  input: Record<string, unknown>;
  output: unknown;
  isError: boolean;
  duration_ms: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tool_trace?: ToolTraceEntry[] | null;
}

interface RestrictionsState {
  extraAllergens: string[];
  overrideDiet: string | null;
  maxBudget: number | null;
  pendingConfirmationId: string | null;
  pendingRequiresHighValueAck: boolean;
  pendingTotal: number | null;
}

interface CartItem {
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

interface CartState {
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
    is_open: boolean;
    eta_minutes: number;
  } | null;
  items: CartItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  above_high_value_threshold: boolean;
  all_items_safe: boolean;
}

interface PendingPreview {
  confirmation_id: string | null;
  requires_high_value_ack: boolean;
  total: number | null;
  exceeds_default_budget?: boolean;
  budget_warning?: string | null;
}

interface PlacedOrder {
  id: string;
  restaurant_name: string;
  total: number;
  status: string;
  eta_minutes: number;
}

interface UsualSuggestion {
  dish_id: string;
  name: string;
  restaurant_name: string;
  price: number;
  order_count: number;
  safe: boolean;
  blocked_reasons: string[];
}

export default function GeniePage() {
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [approving, setApproving] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [liveTools, setLiveTools] = useState<ToolTraceEntry[]>([]);
  const [activeToolLabel, setActiveToolLabel] = useState<string | null>(null);
  const [restrictions, setRestrictions] = useState<RestrictionsState | null>(null);
  const [cart, setCart] = useState<CartState | null>(null);
  const [pendingPreview, setPendingPreview] = useState<PendingPreview | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [usuals, setUsuals] = useState<UsualSuggestion[]>([]);
  const [input, setInput] = useState('');
  const [inputSource, setInputSource] = useState<'text' | 'voice'>('text');
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch('/api/chat')
      .then(async (res) => {
        if (res.status === 401) {
          setUnauth(true);
          return;
        }
        const json = await res.json();
        setConversationId(json.active_conversation_id ?? null);
        setMessages(json.messages ?? []);
        setRestrictions(json.restrictions ?? null);
        setCart(json.cart ?? null);
        if (
          json.restrictions?.pendingConfirmationId ||
          json.restrictions?.pendingRequiresHighValueAck
        ) {
          setPendingPreview({
            confirmation_id: json.restrictions.pendingConfirmationId,
            requires_high_value_ack: Boolean(json.restrictions.pendingRequiresHighValueAck),
            total: json.restrictions.pendingTotal ?? json.cart?.total ?? null,
          });
        }
      })
      .catch(() => setError('Could not load Genie chat.'))
      .finally(() => setLoading(false));

    fetch('/api/orders/usual?include_blocked=true')
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        setUsuals(json.usuals ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeToolLabel]);

  function startNewTicket() {
    setConversationId(null);
    setMessages([]);
    setRestrictions(null);
    setPendingPreview(null);
    setPlacedOrder(null);
    setError(null);
    setLiveTools([]);
  }

  function toggleTool(key: string) {
    setExpandedTools((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function sendMessage(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const currentSource = inputSource;
    setInput('');
    setInputSource('text');
    setVoiceTranscript(null);
    setError(null);
    setSending(true);
    setLiveTools([]);
    setActiveToolLabel('Connecting to MCP…');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
    };
    const assistantId = `a_${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: 'assistant', content: '', tool_trace: [] },
    ]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversation_id: conversationId,
          source: currentSource,
        }),
      });

      if (res.status === 401) {
        setUnauth(true);
        return;
      }
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.message ?? 'Chat request failed.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line);
          if (ev.type === 'meta') {
            setConversationId(ev.conversation_id);
            setRestrictions(ev.restrictions);
          } else if (ev.type === 'tool_start') {
            setActiveToolLabel(ev.label);
          } else if (ev.type === 'tool_end') {
            setActiveToolLabel(null);
            setLiveTools((prev) => [...prev, ev.entry]);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, tool_trace: [...(m.tool_trace ?? []), ev.entry] }
                  : m,
              ),
            );
          } else if (ev.type === 'delta') {
            setActiveToolLabel(null);
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + ev.text } : m)),
            );
          } else if (ev.type === 'cart') {
            setCart(ev.cart);
          } else if (ev.type === 'preview') {
            setPendingPreview(ev.preview);
          } else if (ev.type === 'order') {
            setPlacedOrder(ev.order);
            setPendingPreview(null);
          } else if (ev.type === 'done') {
            setConversationId(ev.result.conversation_id);
            setRestrictions(ev.result.restrictions);
            setPendingPreview(ev.result.pending_preview);
            if (ev.result.cart) setCart(ev.result.cart);
            if (ev.result.placed_order) setPlacedOrder(ev.result.placed_order);
            if (ttsEnabled && ev.result.reply) speakReplyIfSupported(ev.result.reply);
          } else if (ev.type === 'error') {
            setError(ev.message);
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Genie encountered an error.');
    } finally {
      setSending(false);
      setActiveToolLabel(null);
    }
  }

  async function triggerApproval() {
    if (!conversationId || approving || !pendingPreview) return;
    setApproving(true);
    setError(null);
    try {
      const res = await fetch('/api/chat/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation_id: conversationId,
          confirmation_id: pendingPreview.requires_high_value_ack
            ? null
            : pendingPreview.confirmation_id,
          acknowledge_high_value: pendingPreview.requires_high_value_ack,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message ?? 'Could not approve order.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `code_${Date.now()}`,
          role: 'assistant',
          content: json.reply,
          tool_trace: json.tool_trace,
        },
      ]);
      setPendingPreview(json.pending_preview);
      setRestrictions(json.restrictions);
      if (json.cart) setCart(json.cart);
      if (json.placed_order) setPlacedOrder(json.placed_order);
    } catch {
      setError('Network error while stamping order.');
    } finally {
      setApproving(false);
      setHoldProgress(0);
    }
  }

  function startHold() {
    if (approving || !pendingPreview) return;
    const started = Date.now();
    const duration = 650;
    holdIntervalRef.current = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((Date.now() - started) / duration) * 100));
      setHoldProgress(pct);
    }, 30);
    holdTimerRef.current = window.setTimeout(() => {
      stopHold();
      void triggerApproval();
    }, duration);
  }

  function stopHold() {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdIntervalRef.current) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setHoldProgress(0);
  }

  const hasSticky =
    restrictions &&
    (restrictions.extraAllergens.length > 0 ||
      Boolean(restrictions.overrideDiet) ||
      restrictions.maxBudget !== null);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {loading ? (
        <main className="mx-auto max-w-6xl px-6 py-16 font-ticket text-sm text-[var(--ink-muted)]">
          Loading kitchen pass…
        </main>
      ) : unauth ? (
        <main className="mx-auto max-w-lg px-6 py-20 text-center">
          <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--paper-elevated)] p-8">
            <h1 className="font-display text-2xl font-bold">Log in to order with Genie</h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Genie connects to our remote <code>/mcp</code> server using your personal token so
              your diet, allergen, and budget guards are enforced on every tool call.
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
        </main>
      ) : (
        <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[1fr_360px] lg:px-6">
          {/* Left: Streaming Genie Chat */}
          <section className="flex min-h-[70vh] flex-col rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
              <div>
                <h1 className="font-display text-lg font-bold">Genie Order Desk</h1>
                <p className="font-ticket text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                  Connected via /mcp · Approval enforced in code
                </p>
              </div>
              <button
                type="button"
                onClick={startNewTicket}
                className="rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--paper)]"
              >
                + New ticket
              </button>
            </div>

            {hasSticky && (
              <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--leaf)]/10 px-4 py-2 font-ticket text-xs">
                <span className="font-semibold text-[var(--leaf)]">SESSION GUARD:</span>
                {restrictions?.overrideDiet && (
                  <span className="rounded bg-[var(--leaf)] px-2 py-0.5 text-white">
                    diet: {restrictions.overrideDiet}
                  </span>
                )}
                {restrictions?.extraAllergens.map((a) => (
                  <span key={a} className="rounded bg-[var(--chilli)] px-2 py-0.5 text-white">
                    no {a}
                  </span>
                ))}
                {restrictions?.maxBudget !== null && (
                  <span className="rounded bg-[var(--turmeric)] px-2 py-0.5 text-white">
                    max ₹{restrictions?.maxBudget}
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {messages.length === 0 && (
                <div className="space-y-3">
                  {usuals.length > 0 && (
                    <div className="ticket-stamp rounded-lg border border-[var(--leaf)]/40 bg-[var(--leaf)]/5 p-4">
                      <p className="font-ticket text-[11px] font-bold uppercase tracking-widest text-[var(--leaf)]">
                        Your Usual (Re-checked Live)
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {usuals.map((u) => (
                          <button
                            key={u.dish_id}
                            type="button"
                            disabled={!u.safe}
                            onClick={() =>
                              setInput(
                                `Add my usual ${u.name} (${u.dish_id}) from ${u.restaurant_name} and preview my order.`,
                              )
                            }
                            title={u.safe ? 'Click to prefill Genie message' : u.blocked_reasons.join(' ')}
                            className={`rounded-md border px-2.5 py-1.5 font-ticket text-xs text-left ${
                              u.safe
                                ? 'border-[var(--leaf)]/50 bg-[var(--paper-elevated)] hover:border-[var(--ink)]'
                                : 'cursor-not-allowed border-[var(--chilli)]/40 bg-[var(--chilli)]/5 line-through opacity-75'
                            }`}
                          >
                            {u.name} · ₹{u.price} ({u.order_count}×)
                            {!u.safe && ' — blocked'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-lg border border-dashed border-[var(--border)] p-5 text-sm text-[var(--ink-muted)]">
                    <p className="font-medium text-[var(--ink)]">Try asking:</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      <li>&ldquo;Order something spicy under 300 that arrives in 30 minutes, no peanuts&rdquo;</li>
                      <li>&ldquo;Make it two&rdquo; (after an item is added)</li>
                      <li>&ldquo;Swap it for something less spicy&rdquo;</li>
                      <li>&ldquo;Something nice&rdquo; (asks one clarifying question)</li>
                    </ul>
                  </div>
                </div>
              )}

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  {m.tool_trace && m.tool_trace.length > 0 && (
                    <div className="mb-1.5 flex w-full max-w-[92%] flex-col gap-1">
                      {m.tool_trace.map((t, idx) => {
                        const key = `${m.id}_${idx}`;
                        const open = Boolean(expandedTools[key]);
                        return (
                          <div
                            key={key}
                            className="rounded border border-[var(--border)] bg-[var(--paper)] font-ticket text-[11px]"
                          >
                            <button
                              type="button"
                              onClick={() => toggleTool(key)}
                              className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left"
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    t.isError ? 'bg-[var(--chilli)]' : 'bg-[var(--leaf)]'
                                  }`}
                                />
                                <span className="font-medium">{t.label}</span>
                                <span className="text-[var(--ink-muted)]">({t.tool})</span>
                              </span>
                              <span className="text-[var(--ink-muted)]">
                                {t.duration_ms}ms {open ? '▲' : '▼'}
                              </span>
                            </button>
                            {open && (
                              <div className="border-t border-[var(--border)] p-2 text-[10px]">
                                <p className="mb-1 font-semibold uppercase text-[var(--ink-muted)]">
                                  Input
                                </p>
                                <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-[var(--paper-elevated)] p-2">
                                  {JSON.stringify(t.input, null, 2)}
                                </pre>
                                <p className="mb-1 mt-2 font-semibold uppercase text-[var(--ink-muted)]">
                                  Output
                                </p>
                                <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded bg-[var(--paper-elevated)] p-2">
                                  {JSON.stringify(t.output, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[var(--ink)] text-[var(--paper)]'
                        : 'border border-[var(--border)] bg-[var(--paper)] text-[var(--ink)]'
                    }`}
                  >
                    {m.content || (sending ? '…' : '')}
                  </div>
                </div>
              ))}

              {activeToolLabel && (
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--paper)] px-3 py-1 font-ticket text-xs text-[var(--ink-muted)]">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--turmeric)]" />
                  {activeToolLabel}
                </div>
              )}

              {error && (
                <div className="rounded-md border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3 py-2 text-sm text-[var(--chilli)]">
                  {error}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="space-y-2 border-t border-[var(--border)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <VoiceControls
                  disabled={sending}
                  ttsEnabled={ttsEnabled}
                  onToggleTts={() => setTtsEnabled((v) => !v)}
                  onTranscript={(transcript) => {
                    setVoiceTranscript(transcript);
                    setInput(transcript);
                    setInputSource('voice');
                  }}
                />
                {voiceTranscript && (
                  <span className="font-ticket text-[10px] text-[var(--turmeric)]">
                    Voice transcript ready — voice orders require Hold to Stamp Order button
                  </span>
                )}
              </div>
              <form onSubmit={sendMessage} className="flex gap-2">
                <input
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    setInputSource('text');
                    setVoiceTranscript(null);
                  }}
                  disabled={sending}
                  placeholder="Ask Genie (or tap Voice) to find food, swap items, or preview your order…"
                  className="flex-1 rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm focus:border-[var(--ink)] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)] hover:opacity-90 disabled:opacity-50"
                >
                  {sending ? '…' : 'Send'}
                </button>
              </form>
            </div>
          </section>

          {/* Right: Live Kitchen Pass Cart Ticket */}
          <aside className="flex flex-col gap-4">
            <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--paper-elevated)] p-4 font-ticket text-sm shadow-sm">
              <div className="flex items-center justify-between border-b border-dashed border-[var(--border)] pb-2">
                <span className="text-xs font-bold uppercase tracking-widest">
                  Live Kitchen Ticket
                </span>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  {cart?.restaurant ? `ETA ${cart.restaurant.eta_minutes}m` : 'EMPTY'}
                </span>
              </div>

              {cart?.restaurant && (
                <div className="mt-2 border-b border-dashed border-[var(--border)] pb-2">
                  <p className="font-semibold">{cart.restaurant.name}</p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {cart.restaurant.cuisine} · {cart.restaurant.city}
                  </p>
                </div>
              )}

              {!cart || cart.items.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
                  Dishes print onto this ticket as Genie adds them.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {cart.items.map((item) => (
                    <div
                      key={item.item_id}
                      className={`border-b border-dashed border-[var(--border)] pb-2 ${
                        item.safety_status === 'blocked' ? 'line-through opacity-70' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium">
                          {item.quantity}× {item.name}
                        </span>
                        <span>₹{item.line_total}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                        <span
                          className={`rounded px-1.5 py-0.5 ${
                            item.veg_type === 'veg'
                              ? 'bg-[var(--leaf)]/15 text-[var(--leaf)]'
                              : item.veg_type === 'egg'
                                ? 'bg-[var(--turmeric)]/20 text-[var(--turmeric)]'
                                : 'bg-[var(--chilli)]/15 text-[var(--chilli)]'
                          }`}
                        >
                          {item.jain_friendly ? 'JAIN' : item.veg_type.toUpperCase()}
                        </span>
                        <span className="rounded bg-[var(--paper)] px-1.5 py-0.5 text-[var(--ink-muted)]">
                          spice {item.spice_level}/5
                        </span>
                        {item.safety_status === 'safe' ? (
                          <span className="rounded bg-[var(--leaf)]/15 px-1.5 py-0.5 text-[var(--leaf)]">
                            ✓ ALLERGEN CHECKED
                          </span>
                        ) : (
                          <span className="rounded bg-[var(--chilli)]/15 px-1.5 py-0.5 text-[var(--chilli)]">
                            ✕ BLOCKED
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-[var(--ink-muted)]">
                      <span>Subtotal</span>
                      <span>₹{cart.subtotal}</span>
                    </div>
                    <div className="flex justify-between text-[var(--ink-muted)]">
                      <span>Delivery</span>
                      <span>{cart.delivery_fee === 0 ? 'FREE' : `₹${cart.delivery_fee}`}</span>
                    </div>
                    <div className="flex justify-between border-t border-[var(--border)] pt-2 text-sm font-bold">
                      <span>TOTAL</span>
                      <span>₹{cart.total}</span>
                    </div>
                  </div>
                </div>
              )}

              {pendingPreview && (
                <div className="mt-4 space-y-2 rounded-md border border-[var(--turmeric)]/50 bg-[var(--turmeric)]/10 p-3">
                  <p className="text-xs font-bold uppercase text-[var(--turmeric)]">
                    {pendingPreview.requires_high_value_ack
                      ? 'High-Value Gate (>₹2,000)'
                      : 'Awaiting Your Stamp'}
                  </p>
                  {pendingPreview.budget_warning && (
                    <p className="text-[11px] text-[var(--chilli)]">
                      {pendingPreview.budget_warning}
                    </p>
                  )}
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {pendingPreview.requires_high_value_ack
                      ? `Order total is ₹${pendingPreview.total}. Press and hold to acknowledge >₹2,000 before issuing confirmation.`
                      : `Hold to stamp order (₹${pendingPreview.total}) — or type "yes" in chat.`}
                  </p>
                  <button
                    type="button"
                    disabled={approving}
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
                      // Allow single accessible click via screen reader or assistive tech when detail === 0
                      if (e.detail === 0) void triggerApproval();
                    }}
                    className="relative w-full overflow-hidden rounded-md bg-[var(--ink)] px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--paper)] select-none disabled:opacity-50"
                  >
                    <span
                      className="absolute inset-y-0 left-0 bg-[var(--leaf)] transition-all duration-75"
                      style={{ width: `${holdProgress}%` }}
                    />
                    <span className="relative z-10">
                      {approving
                        ? 'Stamping…'
                        : pendingPreview.requires_high_value_ack
                          ? 'Hold to Acknowledge >₹2,000'
                          : 'Hold to Stamp Order'}
                    </span>
                  </button>
                </div>
              )}

              {placedOrder && (
                <div className="mt-4 rounded-md border border-[var(--leaf)] bg-[var(--leaf)]/10 p-3 text-xs">
                  <p className="font-bold uppercase text-[var(--leaf)]">
                    ✓ STAMPED · {placedOrder.status}
                  </p>
                  <p className="mt-1 font-medium">{placedOrder.restaurant_name}</p>
                  <p className="text-[var(--ink-muted)]">
                    ₹{placedOrder.total} · ETA ~{placedOrder.eta_minutes}m
                  </p>
                  <p className="mt-1 break-all text-[10px] text-[var(--ink-muted)]">
                    Order ID: {placedOrder.id}
                  </p>
                </div>
              )}
            </div>

            {liveTools.length > 0 && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-3 font-ticket text-[11px] text-[var(--ink-muted)]">
                Last turn: {liveTools.length} MCP tool call{liveTools.length === 1 ? '' : 's'}
              </div>
            )}
          </aside>
        </main>
      )}
    </div>
  );
}
