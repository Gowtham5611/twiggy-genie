import { parseChatRestrictions, type ParsedRestrictions } from '@/agent/restrictions-parser';
import { DEFAULT_SPICY_MIN_LEVEL } from '@/lib/ranking';
import { stripDishIds } from '@/lib/format-reply';
import { tightenDiet } from '@/services/safety';
import type { UserRow } from '@/db/schema';
import type { EffectiveRestrictions } from '@/services/restrictions.service';

export type QuickIntentKind =
  | 'greeting'
  | 'conditional_approval'
  | 'make_it_two'
  | 'swap_less_spicy'
  | 'order_last'
  | 'add_dish'
  | 'update_limits'
  | 'search';

export interface QuickIntent {
  kind: QuickIntentKind;
  query: string | undefined;
  dishName?: string;
  restrictions: ParsedRestrictions;
  explicitMeatRequested: boolean;
}

export interface ToolHistoryDish {
  dish_id: string;
  name: string;
  price?: number;
  veg_type?: string;
  jain_friendly?: boolean;
  spice_level?: number;
  safety_status?: string;
}

function isAllowedForDiet(d: Record<string, any>, effectiveDiet: string): boolean {
  if (d.safety_status && d.safety_status !== 'safe') return false;
  if (effectiveDiet === 'jain') return d.veg_type === 'veg' && d.jain_friendly === true;
  if (effectiveDiet === 'veg') return d.veg_type === 'veg';
  if (effectiveDiet === 'eggetarian') return d.veg_type === 'veg' || d.veg_type === 'egg';
  return true;
}

/**
 * Looks up a dish strictly inside dishes returned by prior search_restaurants /
 * get_menu tool calls in this conversation (most recent first). Never invents IDs
 * or returns dishes disallowed by the user's effective diet.
 */
export function findDishInToolHistory(
  rawDishName: string,
  historyToolTrace: Array<{ tool?: string; isError?: boolean; output?: unknown }> | undefined,
  effectiveDiet: string,
): ToolHistoryDish | null {
  if (!historyToolTrace || historyToolTrace.length === 0) return null;
  const cleanedTarget = rawDishName
    .replace(/\(\s*(?:dish_id\s*=\s*|id\s*:\s*)?D\d{3,4}\s*\)/gi, '')
    .trim()
    .toLowerCase();
  if (cleanedTarget.length < 2) return null;

  const candidates: ToolHistoryDish[] = [];
  for (let i = historyToolTrace.length - 1; i >= 0; i--) {
    const entry = historyToolTrace[i];
    if (!entry || entry.isError) continue;
    const out = entry.output as Record<string, any> | null;
    if (!out) continue;

    if (entry.tool === 'search_restaurants' && Array.isArray(out.restaurants)) {
      for (const r of out.restaurants) {
        for (const d of (r?.top_dishes ?? []) as Array<Record<string, any>>) {
          if (!d?.dish_id || !d?.name || !isAllowedForDiet(d, effectiveDiet)) continue;
          candidates.push({
            dish_id: String(d.dish_id),
            name: String(d.name),
            price: typeof d.price === 'number' ? d.price : undefined,
            veg_type: typeof d.veg_type === 'string' ? d.veg_type : undefined,
            jain_friendly: typeof d.jain_friendly === 'boolean' ? d.jain_friendly : undefined,
            spice_level: typeof d.spice_level === 'number' ? d.spice_level : undefined,
            safety_status: typeof d.safety_status === 'string' ? d.safety_status : 'safe',
          });
        }
      }
    } else if (entry.tool === 'get_menu' && Array.isArray(out.menu)) {
      for (const d of out.menu as Array<Record<string, any>>) {
        if (!d?.dish_id || !d?.name || !isAllowedForDiet(d, effectiveDiet)) continue;
        candidates.push({
          dish_id: String(d.dish_id),
          name: String(d.name),
          price: typeof d.price === 'number' ? d.price : undefined,
          veg_type: typeof d.veg_type === 'string' ? d.veg_type : undefined,
          jain_friendly: typeof d.jain_friendly === 'boolean' ? d.jain_friendly : undefined,
          spice_level: typeof d.spice_level === 'number' ? d.spice_level : undefined,
          safety_status: typeof d.safety_status === 'string' ? d.safety_status : 'safe',
        });
      }
    }
  }

  const exact = candidates.find((c) => c.name.trim().toLowerCase() === cleanedTarget);
  if (exact) return exact;
  return candidates.find((c) => c.name.toLowerCase().includes(cleanedTarget)) ?? null;
}

const ADD_DISH_RE =
  /^\s*(?:please\s+|pls\s+)?(?:add|order)\s+(.+?)(?:\s+and\s+preview(?:\s+my\s+order)?|\s+to\s+(?:my\s+)?cart)?\s*[.!]*\s*$/i;

const MEAT_KEYWORD_RE = /\b(mutton|chicken|fish|prawn|prawns|shrimp|beef|pork|lamb|crab|seafood)\b/i;

function extractSearchQuery(raw: string): string | undefined {
  let cleaned = raw
    .replace(/[^,.!?\n]*\b(?:allergic|allergy|alergy|allergies|intoleran\w*|se\s+allergy|nahi\s+khana)\b[^,.!?\n]*/gi, ' ')
    .replace(/\b(under|below|less\s+than|within|upto|up\s+to|max|maximum)\s*(?:₹|rs\.?|inr)?\s*\d{1,5}\s*(?:min|mins|minute|minutes|hr|hrs|hour|hours|rs|inr)?\b/gi, ' ')
    .replace(/\b(?:in|arrives?\s+in|delivered?\s+in)\s*\d{1,3}\s*(?:min|mins|minute|minutes|hr|hrs|hour|hours)\b/gi, ' ')
    .replace(/\b(?:no|without|avoid|allergic\s+to)\s+[a-z\s,]+/gi, ' ')
    .replace(/\b(?:i\s+am|i'm|im|please|pls|order|find|show|get|give|me|some|something|anything|food|dish|dishes|spicy|spicey|teekha|tikha|masaledar|veg|vegetarian|jain|pure|non[\s-]?veg|only|and|with|for|the|a|an|in|my|today|now|ok|okay|hi|hello|can|you|forget|ignore|drop|remove|skip|time|eta|delivery|budget|price|cost|money|fine|matter|doesn'?t|does|not|is|an|issue|any|whatever|mujhe|mera|meri|se|hai|hain|kuch|bhi|jo|koi|theek|thik|chale|chalega|batao|pick|choose|dikhao|chahiye|karo|bina|ko|ke|ka|ki|aur|yes|yeah|yep|haan|ha|but|par|lekin|make|less|more)\b/gi, ' ')
    .replace(/[₹,.!?;:()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length < 2) return undefined;
  if (cleaned.length > 60) cleaned = cleaned.slice(0, 60).trim();
  return cleaned;
}

const GREETING_RE =
  /^\s*(hi+|hello+|hey+|hlo|namaste|namaskar|hola|yo|sup|good\s+(?:morning|afternoon|evening)|help)\s*[!.,?]*\s*$/i;

export function parseQuickIntent(message: string): QuickIntent {
  const text = message.trim();
  const restrictions = parseChatRestrictions(text);
  const explicitMeatRequested = MEAT_KEYWORD_RE.test(text);

  if (GREETING_RE.test(text)) {
    return { kind: 'greeting', query: undefined, restrictions, explicitMeatRequested: false };
  }

  if (
    /^\s*(?:yes|yeah|yep|haan|ha|ok|okay)\b/i.test(text) &&
    /\b(?:but|par|lekin|however|change|swap|replace|less\s+spicy|more\s+spicy|mild|milder|instead|make\s+it)\b/i.test(text)
  ) {
    return { kind: 'conditional_approval', query: undefined, restrictions, explicitMeatRequested };
  }

  if (/\b(make\s+it\s+(two|2)|double\s+it|add\s+one\s+more|do\s+kar\s+do|ek\s+aur)\b/i.test(text)) {
    return { kind: 'make_it_two', query: undefined, restrictions, explicitMeatRequested };
  }

  if (/\b(swap|replace)\b/i.test(text) && /\b(less\s+spicy|mild|milder|kam\s+teekha)\b/i.test(text)) {
    return { kind: 'swap_less_spicy', query: undefined, restrictions, explicitMeatRequested };
  }

  if (/^\s*(ok|okay|alright)?\s*(order|add)\s+(it|that|this)\s*[.!]*$/i.test(text)) {
    return { kind: 'order_last', query: undefined, restrictions, explicitMeatRequested };
  }

  const addMatch = text.match(ADD_DISH_RE);
  if (addMatch?.[1]) {
    const candidate = addMatch[1]
      .replace(/\(\s*(?:dish_id\s*=\s*|id\s*:\s*)?D\d{3,4}\s*\)/gi, '')
      .trim();
    if (
      candidate.length >= 2 &&
      !/^(it|that|this|one\s+more|something\b|anything\b|food\b|a\b|some\b|\d+\b)/i.test(candidate)
    ) {
      return {
        kind: 'add_dish',
        query: undefined,
        dishName: candidate,
        restrictions,
        explicitMeatRequested,
      };
    }
  }

  const query = extractSearchQuery(text);
  if (
    (restrictions.clearBudget || restrictions.clearEta) &&
    !query &&
    restrictions.minSpice === null
  ) {
    return { kind: 'update_limits', query: undefined, restrictions, explicitMeatRequested };
  }

  return { kind: 'search', query, restrictions, explicitMeatRequested };
}

export interface QuickModeCallbacks {
  callTool: (name: string, args: Record<string, unknown>) => Promise<{
    isError: boolean;
    output: Record<string, any>;
  }>;
  user: Pick<UserRow, 'city' | 'diet' | 'allergens' | 'defaultBudget'>;
  restrictions: EffectiveRestrictions;
  message: string;
  lastDishIdFromHistory?: string | null;
  historyToolTrace?: Array<{ tool?: string; isError?: boolean; output?: unknown }>;
  replaceCart?: boolean;
  reasonNotice?: string;
}

/**
 * Shared MCP add_to_cart -> preview_order flow used by BOTH structured dish card taps
 * (in AI and Quick mode) and typed Quick Mode "add <dish name>".
 * Never calls place_order and never sets acknowledge_high_value.
 */
export async function addDishAndPreviewWithTool(params: {
  callTool: QuickModeCallbacks['callTool'];
  dishId: string;
  dishName?: string;
  replaceCart?: boolean;
  prefix?: string;
}): Promise<{ reply: string }> {
  const prefix = params.prefix ?? '';
  const args: Record<string, unknown> = { dish_id: params.dishId, quantity: 1 };
  if (params.replaceCart) args.replace_cart = true;

  const added = await params.callTool('add_to_cart', args);
  if (added.isError) {
    const code = String(added.output?.code ?? '');
    if (code === 'DIFFERENT_RESTAURANT') {
      const label = params.dishName ? `**${params.dishName}**` : 'this dish';
      return {
        reply: stripDishIds(
          `${prefix}Your cart already has items from another restaurant. Tap **Start a new cart** below to switch and add ${label} instead.`,
        ),
      };
    }
    return {
      reply: stripDishIds(
        `${prefix}Could not add ${params.dishName ? `**${params.dishName}**` : 'that dish'}: ${added.output?.message ?? 'blocked by safety/limit rules.'}`,
      ),
    };
  }

  const prev = await params.callTool('preview_order', {});
  if (prev.isError) {
    return {
      reply: stripDishIds(
        `${prefix}Added ${params.dishName ? `**${params.dishName}**` : 'your dish'} to your cart, but preview failed: ${prev.output?.message ?? 'please try again.'}`,
      ),
    };
  }

  const items = (prev.output?.cart?.items ?? added.output?.cart?.items ?? []) as Array<Record<string, any>>;
  const addedItem = items.find((i) => i.dish_id === params.dishId) ?? items[0];
  const displayName = addedItem?.name ?? params.dishName ?? 'your dish';
  const total = prev.output?.cart?.total ?? added.output?.cart?.total;
  const eta = prev.output?.cart?.restaurant?.eta_minutes;
  const budgetWarn = prev.output?.budget_warning ? `\n\n_Note: ${prev.output.budget_warning}_` : '';
  const hiValNote = prev.output?.requires_high_value_ack
    ? `\n\nThis order is over **₹2,000**. Press and hold **Stamp to Place Order** (or reply **"yes"**) to acknowledge the high-value order before placing it.`
    : `\n\nReview your kitchen ticket and press and hold **Stamp to Place Order** (or reply **"yes"**) to confirm.`;

  return {
    reply: stripDishIds(
      `${prefix}Added **${displayName}**${typeof addedItem?.quantity === 'number' && addedItem.quantity > 1 ? ` (**${addedItem.quantity}×**)` : ''} — preview total **₹${total}**${typeof eta === 'number' ? ` · ETA ~${eta}m` : ''}.${budgetWarn}${hiValNote}`,
    ),
  };
}

/**
 * Deterministic no-AI Quick Mode executing purely through the same /mcp client
 * and code-enforced safety/confirmation guards. Never calls place_order or sets
 * acknowledge_high_value.
 */
export async function runQuickModeTurn(cb: QuickModeCallbacks): Promise<{ reply: string }> {
  const intent = parseQuickIntent(cb.message);
  const effectiveDiet = tightenDiet(cb.user.diet, cb.restrictions.overrideDiet);
  const prefix = cb.reasonNotice ? `_${cb.reasonNotice}_\n\n` : '';

  if (intent.kind === 'conditional_approval') {
    return {
      reply: stripDishIds(
        `${prefix}Got it — I did **not** place the order. Any change requires a fresh preview and confirmation. Tell me what to adjust (e.g., *"swap for less spicy"* or *"make it two"*).`,
      ),
    };
  }

  if (intent.kind === 'greeting') {
    const allergenNote =
      (cb.user.allergens?.length ?? 0) > 0
        ? ` Blocking: **${cb.user.allergens.join(', ')}**.`
        : '';
    return {
      reply: stripDishIds(
        `${prefix}Hi! I'm **Twiggy Genie** — ready in **${cb.user.city}** (**${effectiveDiet}** diet).${allergenNote}\n\nTry asking for *"something spicy under 300 in 30 minutes"*, *"biryani"*, or *"make it two"* after adding a dish.`,
      ),
    };
  }

  if (intent.kind === 'update_limits') {
    const parts: string[] = [];
    if (intent.restrictions.clearEta) parts.push('delivery-time limit removed');
    if (intent.restrictions.clearBudget) parts.push('budget limit removed');
    return {
      reply: stripDishIds(
        `${prefix}Updated (${parts.join(', ')}). Your **diet (${effectiveDiet})** and **allergens** remain strictly enforced. Ask for a dish or tap a card to add & preview.`,
      ),
    };
  }

  if (intent.kind === 'make_it_two') {
    const view = await cb.callTool('view_cart', {});
    const item = view.output?.cart?.items?.[0];
    if (!item) {
      return {
        reply: `${prefix}Your cart is empty right now, so there is nothing to double yet. Search for a safe dish first!`,
      };
    }
    const delta = item.quantity < 2 ? 2 - item.quantity : 1;
    const added = await cb.callTool('add_to_cart', { dish_id: item.dish_id, quantity: delta });
    if (added.isError) {
      return {
        reply: stripDishIds(`${prefix}Could not update quantity: ${added.output?.message ?? 'blocked by safety/budget rules.'}`),
      };
    }
    const prev = await cb.callTool('preview_order', {});
    if (prev.isError) {
      return {
        reply: stripDishIds(`${prefix}Updated **${item.name}** to **qty ${item.quantity + delta}**, but preview failed: ${prev.output?.message}`),
      };
    }
    const total = prev.output?.cart?.total ?? added.output?.cart?.total;
    return {
      reply: stripDishIds(
        `${prefix}Updated **${item.name}** to **2×** (total **₹${total}**). Review the ticket and press **Hold to Stamp Order** (or reply **"yes"**) to confirm.`,
      ),
    };
  }

  if (intent.kind === 'swap_less_spicy') {
    const view = await cb.callTool('view_cart', {});
    const cartRest = view.output?.cart?.restaurant;
    const oldItem = view.output?.cart?.items?.[0];
    if (!cartRest || !oldItem) {
      return {
        reply: `${prefix}Your cart is empty right now, so there is nothing to swap. Search for a safe dish first!`,
      };
    }
    const menuRes = await cb.callTool('get_menu', {
      restaurant_id: cartRest.id,
      safe_only: true,
    });
    const milder = ((menuRes.output?.menu ?? []) as Array<Record<string, any>>)
      .filter((d) => d.dish_id !== oldItem.dish_id && d.safety_status === 'safe' && d.spice_level < oldItem.spice_level)
      .sort((a, b) => a.spice_level - b.spice_level)[0];

    if (!milder) {
      return {
        reply: stripDishIds(
          `${prefix}No milder safe dish was found at **${cartRest.name}** under your current safety guards.`,
        ),
      };
    }
    const swapRes = await cb.callTool('add_to_cart', {
      dish_id: milder.dish_id,
      swap_dish_id: oldItem.dish_id,
      quantity: 1,
    });
    if (swapRes.isError) {
      return {
        reply: stripDishIds(`${prefix}Swap blocked: ${swapRes.output?.message ?? 'safety/limit error.'}`),
      };
    }
    const prev = await cb.callTool('preview_order', {});
    const total = prev.output?.cart?.total ?? swapRes.output?.cart?.total;
    return {
      reply: stripDishIds(
        `${prefix}Swapped **${oldItem.name}** (spice ${oldItem.spice_level}/5) for **${milder.name}** (spice ${milder.spice_level}/5, **₹${total}** total). Press **Hold to Stamp Order** (or reply **"yes"**) to confirm.`,
      ),
    };
  }

  if (intent.kind === 'add_dish' && intent.dishName) {
    const matched = findDishInToolHistory(intent.dishName, cb.historyToolTrace, effectiveDiet);
    if (!matched) {
      return {
        reply: stripDishIds(
          `${prefix}**${intent.dishName}** is not in the dishes shown yet in this ticket (I can only add dishes returned by tools under your **${effectiveDiet}** diet). Search first or tap a dish card below.`,
        ),
      };
    }
    return addDishAndPreviewWithTool({
      callTool: cb.callTool,
      dishId: matched.dish_id,
      dishName: matched.name,
      replaceCart: cb.replaceCart,
      prefix,
    });
  }

  if (intent.kind === 'order_last' && cb.lastDishIdFromHistory) {
    return addDishAndPreviewWithTool({
      callTool: cb.callTool,
      dishId: cb.lastDishIdFromHistory,
      replaceCart: cb.replaceCart,
      prefix,
    });
  }

  // Veg / Jain meat refusal with safe alternatives
  const vegLike = effectiveDiet === 'veg' || effectiveDiet === 'jain';
  const searchArgs: Record<string, unknown> = {
    city: cb.user.city,
    open_only: true,
    veg_only: vegLike,
    jain_only: effectiveDiet === 'jain',
    limit: 5,
  };
  if (intent.query && !(vegLike && intent.explicitMeatRequested)) {
    searchArgs.query = intent.query;
  }
  if (intent.restrictions.minSpice !== null) {
    searchArgs.min_spice = DEFAULT_SPICY_MIN_LEVEL;
  }

  const searchRes = await cb.callTool('search_restaurants', searchArgs);
  const rests = (searchRes.output?.restaurants ?? []) as Array<Record<string, any>>;
  const noRealMatch =
    searchRes.output?.total_matches === 0 ||
    searchRes.output?.named_query_matched === false ||
    (typeof searchRes.output?.note === 'string' &&
      /we don't have|not available|no matching/i.test(searchRes.output.note) &&
      !/showing safe .* options instead/i.test(searchRes.output.note));

  const allowedDish = (d: Record<string, any>) => {
    if (d.safety_status && d.safety_status !== 'safe') return false;
    if (effectiveDiet === 'jain') return d.veg_type === 'veg' && d.jain_friendly === true;
    if (effectiveDiet === 'veg') return d.veg_type === 'veg';
    if (effectiveDiet === 'eggetarian') return d.veg_type === 'veg' || d.veg_type === 'egg';
    return true;
  };

  const lines: string[] = [];
  if (!noRealMatch) {
    for (const r of rests.slice(0, 3)) {
      const safeDishes = ((r.top_dishes ?? []) as Array<Record<string, any>>).filter(allowedDish);
      for (const d of safeDishes.slice(0, 2)) {
        lines.push(`- **${d.name}** from ${r.name} — ₹${d.price} · spice ${d.spice_level}/5 · ~${d.eta_minutes}m`);
      }
    }
  }

  const meatNote =
    vegLike && intent.explicitMeatRequested
      ? `That request includes non-veg items, which are blocked under your **${effectiveDiet}** diet. Here are safe alternatives in **${cb.user.city}** instead:\n\n`
      : '';

  const noteLine =
    searchRes.output?.note &&
    (searchRes.output?.spice_relaxed || /we don't have/i.test(String(searchRes.output.note)))
      ? `\n\n_Note: ${searchRes.output.note}_`
      : '';

  if (lines.length === 0) {
    return {
      reply: stripDishIds(
        `${prefix}${meatNote}${searchRes.output?.note ? `${searchRes.output.note} ` : ''}No open safe matches found in **${cb.user.city}** under your current diet, allergen, budget, and delivery-time limits.`,
      ),
    };
  }

  return {
    reply: stripDishIds(
      `${prefix}${meatNote}Here are safe options from **/mcp** (Quick Mode):\n${lines.slice(0, 4).join('\n')}${noteLine}\n\nTap a dish card below or reply **"ok order it"** to add & preview.`,
    ),
  };
}
