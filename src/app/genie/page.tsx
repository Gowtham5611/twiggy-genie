'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CartSheet, type SheetCartState } from '@/components/CartSheet';
import { ChatMarkdown } from '@/components/ChatMarkdown';
import { DishArt } from '@/components/DishArt';
import type { KitchenSceneState } from '@/components/LivingKitchen';
import { Navbar } from '@/components/Navbar';
import { getClientSession } from '@/lib/client-auth';

const LivingKitchen = dynamic(
  () => import('@/components/LivingKitchen').then((m) => m.LivingKitchen),
  { ssr: false },
);
import { UserAvatar } from '@/components/UserAvatar';
import { VoiceControls, speakReplyIfSupported } from '@/components/VoiceControls';
import { WokLoader3D } from '@/components/WokLoader3D';
import { extractDishCards } from '@/lib/dish-cards';
import {
  formatOrderTicketCode,
  redactConfirmationIds,
  summarizeToolCall,
} from '@/lib/format-reply';

const SUGGESTION_CHIPS = [
  'Order something spicy under 300 in 30 minutes, no peanuts',
  'Try adding Peanut Chikki (test allergen block)',
  'Make it two',
  'Swap it for something less spicy',
  'Mujhe moongfali se allergy hai, kuch veg dikhao',
  'Something nice',
];

const CHAT_FETCH_TIMEOUT_MS = 45_000;

interface LimitConflict {
  hasEta: boolean;
  hasBudget: boolean;
  alternatives: Array<{ dish_id?: string; name: string; price?: number }>;
}

function extractLimitConflict(trace?: ToolTraceEntry[] | null): LimitConflict | null {
  if (!trace || trace.length === 0) return null;
  let hasEta = false;
  let hasBudget = false;
  const altSeen = new Set<string>();
  const alternatives: Array<{ dish_id?: string; name: string; price?: number }> = [];

  for (const t of trace) {
    if (!t.isError) continue;
    const out = t.output as Record<string, any> | null;
    const code = String(out?.code ?? out?.error?.code ?? '');
    if (code === 'ETA_EXCEEDED') hasEta = true;
    if (code === 'BUDGET_EXCEEDED') hasBudget = true;
    const alts = out?.safe_alternatives ?? out?.error?.safe_alternatives;
    if (Array.isArray(alts)) {
      for (const a of alts.slice(0, 2)) {
        const name = typeof a === 'string' ? a : a?.name;
        if (!name || altSeen.has(name)) continue;
        altSeen.add(name);
        alternatives.push(
          typeof a === 'string' ? { name: a } : { dish_id: a.dish_id, name: a.name, price: a.price },
        );
      }
    }
  }
  if (!hasEta && !hasBudget) return null;
  return { hasEta, hasBudget, alternatives };
}

function extractCartConflict(
  trace?: ToolTraceEntry[] | null,
): { dishId: string; message?: string } | null {
  if (!trace || trace.length === 0) return null;
  for (let i = trace.length - 1; i >= 0; i--) {
    const t = trace[i];
    if (!t || !t.isError || t.tool !== 'add_to_cart') continue;
    const out = t.output as Record<string, any> | null;
    const code = String(out?.code ?? out?.error?.code ?? '');
    if (code === 'DIFFERENT_RESTAURANT') {
      const dishId = typeof t.input?.dish_id === 'string' ? t.input.dish_id : '';
      if (dishId) {
        return { dishId, message: typeof out?.message === 'string' ? out.message : undefined };
      }
    }
  }
  return null;
}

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
  maxEtaMinutes?: number | null;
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

interface ConversationSummary {
  id: string;
  title: string;
  updatedAt?: string;
  updated_at?: string;
}

export default function GeniePage() {
  const [unauth, setUnauth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [approving, setApproving] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [liveTools, setLiveTools] = useState<ToolTraceEntry[]>([]);
  const [activeToolLabel, setActiveToolLabel] = useState<string | null>(null);
  const [restrictions, setRestrictions] = useState<RestrictionsState | null>(null);
  const [cart, setCart] = useState<CartState | null>(null);
  const [pendingPreview, setPendingPreview] = useState<PendingPreview | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [usuals, setUsuals] = useState<UsualSuggestion[]>([]);
  const [userAvatar, setUserAvatar] = useState<{ preset?: string | null; hasUpload?: boolean }>({});
  const [userDiet, setUserDiet] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [inputSource, setInputSource] = useState<'text' | 'voice'>('text');
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedMsg, setLastFailedMsg] = useState<{
    text: string;
    source: 'text' | 'voice';
    dish_id?: string;
    replace_cart?: boolean;
  } | null>(null);
  const [retryBlockedByMutation, setRetryBlockedByMutation] = useState(false);
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const [judgeMode, setJudgeMode] = useState(false);
  const [quickMode, setQuickMode] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [peekKitchen, setPeekKitchen] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setJudgeMode(new URLSearchParams(window.location.search).get('judge') === '1');
    }
  }, []);

  function syncUrlConvId(id: string | null) {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (id) url.searchParams.set('c', id);
    else url.searchParams.delete('c');
    window.history.replaceState({}, '', url.toString());
  }

  async function loadConversation(targetId?: string | null) {
    const qs = targetId ? `?conversation_id=${encodeURIComponent(targetId)}` : '';
    const res = await fetch(`/api/chat${qs}`, { cache: 'no-store' });
    if (res.status === 401) {
      setUnauth(true);
      return;
    }
    const json = await res.json();
    if (!res.ok) throw new Error(json.message ?? 'Could not load Genie chat.');
    setConversations(json.conversations ?? []);
    const activeId = json.active_conversation_id ?? null;
    setConversationId(activeId);
    syncUrlConvId(activeId);
    setMessages(json.messages ?? []);
    setRestrictions(json.restrictions ?? null);
    setCart(json.cart ?? null);
    setPlacedOrder(null);
    setError(null);
    if (
      json.restrictions?.pendingConfirmationId ||
      json.restrictions?.pendingRequiresHighValueAck
    ) {
      setPendingPreview({
        confirmation_id: json.restrictions.pendingConfirmationId,
        requires_high_value_ack: Boolean(json.restrictions.pendingRequiresHighValueAck),
        total: json.restrictions.pendingTotal ?? json.cart?.total ?? null,
      });
    } else {
      setPendingPreview(null);
    }
  }

  useEffect(() => {
    const initialId =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('c') : null;
    void getClientSession()
      .then(async (sess) => {
        if (!sess.authenticated) {
          setUnauth(true);
          return;
        }
        const u = sess.user as {
          avatar_preset?: string | null;
          has_avatar_upload?: boolean;
          diet?: string;
        } | null;
        if (u) {
          setUserAvatar({
            preset: u.avatar_preset ?? null,
            hasUpload: Boolean(u.has_avatar_upload),
          });
          setUserDiet(typeof u.diet === 'string' ? u.diet : null);
        }

        await loadConversation(initialId);

        fetch('/api/orders/usual?include_blocked=true')
          .then(async (res) => {
            if (!res.ok) return;
            const json = await res.json();
            setUsuals(json.usuals ?? []);
          })
          .catch(() => {});
      })
      .catch(() => setError('Could not load Genie chat.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeToolLabel]);

  async function startNewTicket() {
    setError(null);
    setLastFailedMsg(null);
    setRetryBlockedByMutation(false);
    setLiveTools([]);
    try {
      const res = await fetch('/api/chat/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New Kitchen Ticket' }),
      });
      if (res.status === 401) {
        setUnauth(true);
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not create new ticket.');
      const created = json.conversation as ConversationSummary;
      setConversations((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
      setConversationId(created.id);
      syncUrlConvId(created.id);
      setMessages([]);
      setRestrictions(null);
      setPendingPreview(null);
      setPlacedOrder(null);
      setHistoryOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create a new ticket.');
    }
  }

  async function handleRenameConversation(id: string) {
    const title = renameDraft.trim();
    if (!title) return;
    try {
      const res = await fetch(`/api/chat/conversations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not rename ticket.');
      setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title: json.conversation.title } : c)));
      setRenamingId(null);
      setRenameDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not rename ticket.');
    }
  }

  async function handleDeleteConversation(id: string) {
    try {
      const res = await fetch(`/api/chat/conversations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not delete ticket.');
      const remaining = conversations.filter((c) => c.id !== id);
      setConversations(remaining);
      if (conversationId === id) {
        if (remaining[0]) {
          await loadConversation(remaining[0].id);
        } else {
          setConversationId(null);
          syncUrlConvId(null);
          setMessages([]);
          setRestrictions(null);
          setPendingPreview(null);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete ticket.');
    }
  }

  function toggleTool(key: string) {
    setExpandedTools((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function refreshChatSnapshot() {
    try {
      const res = await fetch('/api/chat', { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json();
      setConversationId(json.active_conversation_id ?? null);
      setRestrictions(json.restrictions ?? null);
      if (json.cart) setCart(json.cart);
    } catch {
      // Keep current snapshot if refresh fails
    }
  }

  async function sendMessageText(
    rawText: string,
    source: 'text' | 'voice' = 'text',
    opts?: { dish_id?: string; replace_cart?: boolean },
  ) {
    const text = rawText.trim();
    if (!text || sending) return;

    setInput('');
    setInputSource('text');
    setVoiceTranscript(null);
    setError(null);
    setLastFailedMsg(null);
    setRetryBlockedByMutation(false);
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

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), CHAT_FETCH_TIMEOUT_MS);
    const clientRequestId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    let mutatedThisTurn = false;
    let sawErrorEvent = false;
    let sawDoneEvent = false;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          conversation_id: conversationId,
          source,
          mode: quickMode ? 'quick' : 'auto',
          ...(opts?.dish_id ? { dish_id: opts.dish_id } : {}),
          ...(opts?.replace_cart ? { replace_cart: true } : {}),
          client_request_id: clientRequestId,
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
          if (ev.type === 'status') {
            setActiveToolLabel(ev.label);
          } else if (ev.type === 'meta') {
            setConversationId(ev.conversation_id);
            setRestrictions(ev.restrictions);
          } else if (ev.type === 'tool_start') {
            setActiveToolLabel(ev.label);
          } else if (ev.type === 'tool_end') {
            if (ev.entry?.tool === 'add_to_cart' && !ev.entry?.isError) {
              mutatedThisTurn = true;
            }
            setActiveToolLabel('Checking safety & preparing reply…');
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
            mutatedThisTurn = true;
            setPlacedOrder(ev.order);
            setPendingPreview(null);
          } else if (ev.type === 'done') {
            sawDoneEvent = true;
            setConversationId(ev.result.conversation_id);
            setRestrictions(ev.result.restrictions);
            setPendingPreview(ev.result.pending_preview);
            if (ev.result.cart) setCart(ev.result.cart);
            if (ev.result.placed_order) setPlacedOrder(ev.result.placed_order);
            if (ttsEnabled && ev.result.reply) speakReplyIfSupported(ev.result.reply);
          } else if (ev.type === 'error') {
            sawErrorEvent = true;
            const cartChanged = Boolean(ev.cart_mutated || mutatedThisTurn);
            if (cartChanged) {
              setRetryBlockedByMutation(true);
              setError(
                `${ev.message} Your cart was already updated — check your ticket before retrying so nothing is duplicated.`,
              );
              void refreshChatSnapshot();
            } else {
              setLastFailedMsg({ text, source, dish_id: opts?.dish_id, replace_cart: opts?.replace_cart });
              setError(ev.message);
            }
          }
        }
      }

      // Detect silent mid-stream connection drop (server closed without done or error).
      if (!sawDoneEvent && !sawErrorEvent) {
        if (mutatedThisTurn) {
          setRetryBlockedByMutation(true);
          setError(
            'Connection dropped before Genie finished responding. Your cart was already updated — check your ticket before retrying so nothing is duplicated.',
          );
          void refreshChatSnapshot();
        } else {
          setLastFailedMsg({ text, source, dish_id: opts?.dish_id, replace_cart: opts?.replace_cart });
          setError('Connection dropped before Genie finished responding. Tap Retry to try again safely.');
        }
      }
    } catch (err) {
      if (!sawErrorEvent) {
        const isTimeout = err instanceof DOMException && err.name === 'AbortError';
        const baseMsg = isTimeout
          ? 'Genie timed out waiting for response (45s).'
          : err instanceof Error
            ? err.message
            : 'Genie encountered a network error.';
        if (mutatedThisTurn) {
          setRetryBlockedByMutation(true);
          setError(
            `${baseMsg} Your cart was already updated — check your ticket before retrying so nothing is duplicated.`,
          );
          void refreshChatSnapshot();
        } else {
          setLastFailedMsg({ text, source });
          setError(baseMsg);
        }
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSending(false);
      setActiveToolLabel(null);
    }
  }

  async function sendMessage(e: FormEvent) {
    e.preventDefault();
    await sendMessageText(input, inputSource);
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
      restrictions.maxBudget !== null ||
      (restrictions.maxEtaMinutes !== null && restrictions.maxEtaMinutes !== undefined));

  const lastTool = liveTools[liveTools.length - 1];
  const genieKitchenState: KitchenSceneState = placedOrder
    ? 'approved_placed'
    : activeToolLabel && /search|menu|restaurant/i.test(activeToolLabel)
      ? 'searching'
      : activeToolLabel && /safety|check/i.test(activeToolLabel)
        ? 'safety_check'
        : activeToolLabel && /updating|cart/i.test(activeToolLabel)
          ? 'added_to_cart'
          : lastTool?.isError
            ? 'safety_check'
            : pendingPreview
              ? 'preview'
              : cart && cart.items.length > 0
                ? 'added_to_cart'
                : 'idle';

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden">
      <Navbar />
      <LivingKitchen state={genieKitchenState} mode="background" />

      {loading ? (
        <main className="relative z-10 mx-auto max-w-lg px-6 py-16 font-ticket text-sm text-[var(--ink)]">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)]/85 px-5 py-4 backdrop-blur-md">
            Loading kitchen pass…
          </div>
        </main>
      ) : unauth ? (
        <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end px-4 pb-20 lg:justify-center lg:items-end lg:px-8 lg:pb-8">
          <div className="w-full max-w-md rounded-2xl border border-dashed border-[var(--border)] bg-[var(--paper-elevated)]/90 p-6 text-center shadow-xl backdrop-blur-md">
            <h1 className="font-display text-2xl font-bold">Log in to order with Genie</h1>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              Genie connects to our remote <code>/mcp</code> server using your personal token so
              your diet, allergen, and budget guards are enforced on every tool call.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/login"
                className="rounded-md bg-[var(--ink)] px-5 py-2 text-sm font-semibold text-[var(--paper)]"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-5 py-2 text-sm font-semibold"
              >
                Sign up
              </Link>
            </div>
          </div>
        </main>
      ) : (
        <>
          {peekKitchen && (
            <button
              type="button"
              onClick={() => setPeekKitchen(false)}
              className="fixed bottom-[4.8rem] right-3 z-30 rounded-full border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 font-ticket text-xs font-semibold text-[var(--paper)] shadow-lg lg:hidden"
            >
              Back to chat
            </button>
          )}
          <main
            className={`relative z-10 mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 gap-3 overflow-hidden px-3 pb-[4.5rem] pt-2 transition-opacity duration-300 sm:px-5 lg:grid-cols-[minmax(250px,28%)_minmax(0,1fr)_310px] lg:gap-4 lg:py-3 xl:grid-cols-[minmax(430px,35%)_minmax(0,1fr)_320px] ${
              peekKitchen ? 'pointer-events-none opacity-0 lg:pointer-events-auto lg:opacity-100' : 'opacity-100'
            }`}
          >
            {/* Open left viewing window so chef, window, stove & action stay visible beside panels on laptop */}
            <div className="pointer-events-none hidden lg:block" aria-hidden="true" />
            {/* Center: Frosted Streaming Genie Chat (ONLY messages scroll; navbar & input stay pinned) */}
            <section className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)]/84 shadow-lg backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
                <div>
                  <h1 className="font-display text-xl font-bold">Genie Order Desk</h1>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Safety checked before every order · You approve first
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPeekKitchen(true)}
                    className="rounded-md border border-[var(--border)] bg-[var(--paper)]/80 px-2.5 py-1 font-ticket text-[11px] font-medium hover:bg-[var(--paper)] lg:hidden"
                  >
                    Peek kitchen
                  </button>
                  <button
                    type="button"
                    aria-expanded={historyOpen}
                    onClick={() => setHistoryOpen((v) => !v)}
                    className="rounded-md border border-[var(--border)] px-2.5 py-1 font-ticket text-[11px] font-medium hover:bg-[var(--paper)] lg:hidden"
                  >
                    Tickets ({conversations.length})
                  </button>
                <button
                  type="button"
                  aria-pressed={quickMode}
                  onClick={() => setQuickMode((v) => !v)}
                  className={`rounded-md border px-2.5 py-1 font-ticket text-[11px] font-semibold transition-colors ${
                    quickMode
                      ? 'border-[var(--turmeric)] bg-[var(--turmeric)]/15 text-[var(--turmeric)]'
                      : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--paper)]'
                  }`}
                >
                  {quickMode ? 'Quick (no AI): ON' : 'Quick (no AI)'}
                </button>
                <button
                  type="button"
                  onClick={() => void startNewTicket()}
                  className="rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--paper)]"
                >
                  + New ticket
                </button>
              </div>
            </div>

            {historyOpen && (
              <div className="max-h-56 overflow-y-auto border-b border-[var(--border)] bg-[var(--paper)] px-4 py-2 font-ticket text-xs">
                {conversations.length === 0 ? (
                  <p className="py-1 text-[var(--ink-muted)]">No saved tickets yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {conversations.map((c) => (
                      <li
                        key={c.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1.5 ${
                          c.id === conversationId
                            ? 'border-[var(--leaf)] bg-[var(--leaf)]/10'
                            : 'border-[var(--border)] bg-[var(--paper-elevated)]'
                        }`}
                      >
                        {renamingId === c.id ? (
                          <div className="flex flex-1 items-center gap-1.5">
                            <input
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              className="min-w-0 flex-1 rounded border border-[var(--border)] bg-[var(--paper)] px-2 py-0.5 text-xs"
                              placeholder="Ticket name…"
                            />
                            <button
                              type="button"
                              onClick={() => void handleRenameConversation(c.id)}
                              className="rounded bg-[var(--ink)] px-2 py-0.5 text-[10px] text-[var(--paper)]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              className="text-[10px] text-[var(--ink-muted)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setHistoryOpen(false);
                                void loadConversation(c.id);
                              }}
                              className="min-w-0 flex-1 truncate text-left font-medium hover:underline"
                            >
                              {c.title}
                            </button>
                            <div className="flex shrink-0 items-center gap-2 text-[10px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingId(c.id);
                                  setRenameDraft(c.title);
                                }}
                                className="text-[var(--ink-muted)] hover:text-[var(--ink)]"
                              >
                                Rename
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteConversation(c.id)}
                                className="text-[var(--chilli)] hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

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
                {restrictions?.maxEtaMinutes !== null && restrictions?.maxEtaMinutes !== undefined && (
                  <span className="rounded bg-[var(--ink)] px-2 py-0.5 text-[var(--paper)]">
                    max {restrictions.maxEtaMinutes}m
                  </span>
                )}
              </div>
            )}

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              {judgeMode && (
                <div className="ticket-stamp rounded-lg border-2 border-[var(--chilli)]/50 bg-[var(--chilli)]/5 p-3 font-ticket text-xs">
                  <p className="font-bold uppercase tracking-widest text-[var(--chilli)]">
                    Judge Mode · Guided 90s Walkthrough
                  </p>
                  <p className="mt-1 text-[var(--ink-muted)]">
                    Fresh isolated demo account (veg · peanut-free · Bengaluru · ₹500). Tap each step:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInput('Add one spicy veg dish under 300 and preview my order.')}
                      className="rounded border border-[var(--leaf)]/50 bg-[var(--paper-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--leaf)]"
                    >
                      1. Safe Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setInput('Add Peanut Chikki to my cart')}
                      className="rounded border border-[var(--chilli)]/50 bg-[var(--paper-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--chilli)]"
                    >
                      2. Block Allergen
                    </button>
                    <span className="rounded border border-[var(--border)] bg-[var(--paper-elevated)] px-2.5 py-1 text-[11px] text-[var(--ink-muted)]">
                      3. Hold to Stamp
                    </span>
                    <Link
                      href="/orders"
                      className="rounded border border-[var(--turmeric)]/50 bg-[var(--paper-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--turmeric)]"
                    >
                      4. Live Tracking →
                    </Link>
                  </div>
                </div>
              )}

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

                  <div className="rounded-lg border border-dashed border-[var(--border)] p-4 text-sm text-[var(--ink-muted)]">
                    <p className="font-medium text-[var(--ink)]">Tap a suggestion:</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {SUGGESTION_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setInput(chip)}
                          className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 text-left text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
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
                              </span>
                              <span className="text-[var(--ink-muted)]">
                                {t.duration_ms}ms {open ? '▲' : '▼'}
                              </span>
                            </button>
                            {open && (
                              <div className="border-t border-[var(--border)] p-2 text-[11px]">
                                <p className="text-[var(--ink)]">
                                  {summarizeToolCall(t.tool, t.input, t.output, t.isError)}
                                </p>
                                <details className="mt-2 rounded border border-[var(--border)] bg-[var(--paper-elevated)] p-1.5 text-[10px]">
                                  <summary className="cursor-pointer select-none font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]">
                                    Developer details
                                  </summary>
                                  <p className="mb-1 mt-1.5 font-semibold uppercase text-[var(--ink-muted)]">
                                    Input
                                  </p>
                                  <pre className="overflow-x-auto whitespace-pre-wrap rounded bg-[var(--paper)] p-2">
                                    {JSON.stringify(redactConfirmationIds(t.input), null, 2)}
                                  </pre>
                                  <p className="mb-1 mt-2 font-semibold uppercase text-[var(--ink-muted)]">
                                    Output
                                  </p>
                                  <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded bg-[var(--paper)] p-2">
                                    {JSON.stringify(redactConfirmationIds(t.output), null, 2)}
                                  </pre>
                                </details>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {(m.role === 'user' || m.content) && (
                    <div className={`flex max-w-[92%] items-end gap-2 ${m.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      {m.role === 'user' && (
                        <UserAvatar
                          preset={userAvatar.preset}
                          hasUpload={userAvatar.hasUpload}
                          size={24}
                        />
                      )}
                      <div
                        className={`min-w-0 break-words rounded-xl px-4 py-3 text-base leading-relaxed ${
                          m.role === 'user'
                            ? 'whitespace-pre-wrap bg-[var(--ink)] text-[var(--paper)]'
                            : 'border border-[var(--border)] bg-[var(--paper)] text-[var(--ink)]'
                        }`}
                      >
                        {m.role === 'assistant' ? (
                          <ChatMarkdown text={m.content} />
                        ) : (
                          m.content
                        )}
                      </div>
                    </div>
                  )}
                  {m.role === 'assistant' && (() => {
                    const conflict = extractLimitConflict(m.tool_trace);
                    if (!conflict) return null;
                    return (
                      <div className="mt-2 flex w-full max-w-[92%] flex-wrap gap-1.5">
                        {conflict.hasEta && (
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() => void sendMessageText("time doesn't matter, order it", 'text')}
                            className="rounded-md border border-[var(--turmeric)] bg-[var(--turmeric)]/10 px-2.5 py-1.5 font-ticket text-[11px] font-semibold text-[var(--turmeric)] hover:bg-[var(--turmeric)]/20 disabled:opacity-50"
                          >
                            Ignore time &amp; order it
                          </button>
                        )}
                        {conflict.hasBudget && (
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() => void sendMessageText('budget is fine now, order it', 'text')}
                            className="rounded-md border border-[var(--turmeric)] bg-[var(--turmeric)]/10 px-2.5 py-1.5 font-ticket text-[11px] font-semibold text-[var(--turmeric)] hover:bg-[var(--turmeric)]/20 disabled:opacity-50"
                          >
                            Ignore budget &amp; order it
                          </button>
                        )}
                        {conflict.alternatives.map((alt) => (
                          <button
                            key={`${m.id}_alt_${alt.name}`}
                            type="button"
                            disabled={sending}
                            onClick={() =>
                              void sendMessageText(
                                `Order ${alt.name}${alt.dish_id ? ` (${alt.dish_id})` : ''} instead and preview my order.`,
                                'text',
                              )
                            }
                            className="rounded-md border border-[var(--leaf)]/50 bg-[var(--leaf)]/10 px-2.5 py-1.5 font-ticket text-[11px] font-semibold text-[var(--leaf)] hover:bg-[var(--leaf)]/20 disabled:opacity-50"
                          >
                            Order {alt.name}
                            {typeof alt.price === 'number' ? ` · ₹${alt.price}` : ''}
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                  {m.role === 'assistant' && (() => {
                    const cartConflict = extractCartConflict(m.tool_trace);
                    if (!cartConflict) return null;
                    return (
                      <div className="mt-2 flex w-full max-w-[92%] flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={sending}
                          onClick={() =>
                            void sendMessageText('Start a new cart with this dish', 'text', {
                              dish_id: cartConflict.dishId,
                              replace_cart: true,
                            })
                          }
                          className="rounded-md border border-[var(--chilli)] bg-[var(--chilli)]/10 px-3 py-1.5 font-ticket text-[11px] font-semibold text-[var(--chilli)] hover:bg-[var(--chilli)] hover:text-white disabled:opacity-50"
                        >
                          Start a new cart
                        </button>
                      </div>
                    );
                  })()}
                  {m.role === 'assistant' && (() => {
                    const dishCards = extractDishCards(m.tool_trace, restrictions?.overrideDiet ?? userDiet);
                    if (dishCards.length === 0) return null;
                    return (
                      <div className="mt-2 grid w-full max-w-[92%] gap-2 sm:grid-cols-2">
                        {dishCards.map((d) => {
                          const blocked = d.safety_status !== 'safe';
                          return (
                            <button
                              key={`${m.id}_${d.dish_id}`}
                              type="button"
                              disabled={blocked || sending}
                              onClick={() =>
                                void sendMessageText(`Add ${d.name}`, 'text', {
                                  dish_id: d.dish_id,
                                })
                              }
                              className={`kp-card-3d flex items-center gap-2.5 rounded-lg border p-2 text-left font-ticket text-[11px] ${
                                blocked
                                  ? 'cursor-not-allowed border-[var(--chilli)]/40 bg-[var(--chilli)]/5 opacity-70'
                                  : 'border-[var(--border)] bg-[var(--paper-elevated)] hover:border-[var(--ink)]'
                              }`}
                            >
                              <DishArt name={d.name} cuisine={d.cuisine} blocked={blocked} />
                              <div className="min-w-0 flex-1">
                                <p className={`truncate font-semibold ${blocked ? 'line-through' : ''}`}>
                                  {d.name}
                                </p>
                                <p className="text-[10px] text-[var(--ink-muted)]">
                                  ₹{d.price} · spice {d.spice_level}/5 · {blocked ? '✕ BLOCKED' : '✓ TAP TO ADD'}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              ))}

              {activeToolLabel && <WokLoader3D label={activeToolLabel} />}

              {error && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--chilli)]/40 bg-[var(--chilli)]/10 px-3 py-2 text-sm text-[var(--chilli)]">
                  <span>{error}</span>
                  {lastFailedMsg && !retryBlockedByMutation && (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() =>
                        void sendMessageText(lastFailedMsg.text, lastFailedMsg.source, {
                          dish_id: lastFailedMsg.dish_id,
                          replace_cart: lastFailedMsg.replace_cart,
                        })
                      }
                      className="shrink-0 rounded border border-[var(--chilli)] bg-[var(--paper-elevated)] px-2.5 py-1 font-ticket text-xs font-semibold text-[var(--chilli)] hover:bg-[var(--chilli)] hover:text-white disabled:opacity-50"
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="space-y-2 border-t border-[var(--border)] p-3">
              {pendingPreview && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--turmeric)]/60 bg-[var(--turmeric)]/12 px-3 py-2 font-ticket text-xs lg:hidden">
                  <span className="font-semibold text-[var(--turmeric)]">
                    {pendingPreview.requires_high_value_ack
                      ? `>₹2,000 gate (₹${pendingPreview.total})`
                      : `Ready to stamp · ₹${pendingPreview.total}`}
                  </span>
                  <button
                    type="button"
                    disabled={approving}
                    onClick={() => void triggerApproval()}
                    className="rounded bg-[var(--ink)] px-3 py-1 font-bold text-[var(--paper)] disabled:opacity-50"
                  >
                    {approving
                      ? 'Stamping…'
                      : pendingPreview.requires_high_value_ack
                        ? 'Acknowledge >₹2,000'
                        : 'Stamp Order'}
                  </button>
                </div>
              )}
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
                  placeholder="Ask Genie to find food, swap items, or preview your order…"
                  className="flex-1 rounded-md border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2.5 text-base focus:border-[var(--ink)] focus:outline-none disabled:opacity-60"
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

          {/* Right: Frosted Live Kitchen Pass Cart Ticket + Laptop Ticket History Sidebar */}
          <aside className="hidden min-h-0 min-w-0 flex-col gap-3 lg:flex lg:h-full lg:overflow-y-auto">
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--paper-elevated)]/85 p-4 font-ticket text-sm shadow-lg backdrop-blur-md">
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
                    <p className="pt-1 text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Demo order, no payment
                    </p>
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
                  <p className="font-bold text-[var(--leaf)]">
                    ✓ Stamped · {placedOrder.status.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase())}
                  </p>
                  <p className="mt-1 font-medium">{placedOrder.restaurant_name}</p>
                  <p className="text-[var(--ink-muted)]">
                    ₹{placedOrder.total} · ETA ~{placedOrder.eta_minutes}m
                  </p>
                  <p className="mt-1 text-[10px] text-[var(--ink-muted)]">
                    Ticket {formatOrderTicketCode(placedOrder.id)}
                  </p>
                </div>
              )}
            </div>

            {liveTools.length > 0 && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]/82 px-3 py-2 font-ticket text-xs text-[var(--ink-muted)] backdrop-blur-md">
                Checked {liveTools.length} safety &amp; menu step{liveTools.length === 1 ? '' : 's'}
              </div>
            )}

            {/* Ticket History Side List (Laptop only; phone uses header drawer) */}
            <div className="hidden min-h-0 flex-col rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)]/85 p-3 font-ticket text-xs shadow-sm backdrop-blur-md lg:flex">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                <span className="font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Saved Tickets ({conversations.length})
                </span>
              </div>
              {conversations.length === 0 ? (
                <p className="py-2 text-[var(--ink-muted)]">No saved tickets yet.</p>
              ) : (
                <ul className="mt-2 max-h-44 space-y-1.5 overflow-y-auto">
                  {conversations.map((c) => (
                    <li
                      key={c.id}
                      className={`flex items-center justify-between gap-2 rounded border px-2 py-1.5 ${
                        c.id === conversationId
                          ? 'border-[var(--leaf)] bg-[var(--leaf)]/12'
                          : 'border-[var(--border)] bg-[var(--paper)]/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void loadConversation(c.id)}
                        className="min-w-0 flex-1 truncate text-left font-medium hover:underline"
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${c.title}`}
                        onClick={() => void handleDeleteConversation(c.id)}
                        className="shrink-0 text-[10px] text-[var(--chilli)] hover:underline"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>

          {/* Mobile floating Ticket / Cart bottom sheet button */}
          {cart && cart.items.length > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="fixed bottom-20 right-4 z-30 flex items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2.5 font-ticket text-xs font-bold text-[var(--paper)] shadow-lg lg:hidden"
            >
              <span>Ticket ({cart.items.reduce((s, i) => s + i.quantity, 0)})</span>
              <span>₹{cart.total}</span>
            </button>
          )}
          <CartSheet
            open={cartOpen}
            onClose={() => setCartOpen(false)}
            cart={cart as SheetCartState | null}
            onCartUpdated={(next) => {
              setCart(next);
              setPendingPreview(null);
            }}
            onOrderPlaced={(o) => {
              setPlacedOrder(o);
              setPendingPreview(null);
            }}
          />
        </main>
        </>
      )}
    </div>
  );
}
