/**
 * Strips raw internal dataset IDs (D0001..D3000, R001..R120) and confirmation tokens
 * (cfm_...) from user-facing Genie replies while preserving markdown and spacing.
 */
export function stripDishIds(text: string): string {
  if (!text) return '';
  return text
    .replace(/\(\s*(?:dish_id\s*=\s*|id\s*:\s*)?[DR]\d{3,4}\s*\)/gi, '')
    .replace(/\[\s*(?:dish_id\s*=\s*|id\s*:\s*)?[DR]\d{3,4}\s*\]/gi, '')
    .replace(/\b(?:dish_id\s*=\s*|id\s*:\s*)[DR]\d{3,4}\b/gi, '')
    .replace(/\b[DR]\d{3,4}\b/g, '')
    .replace(/\bcfm_[A-Za-z0-9_-]+\b/g, '[hidden confirmation]')
    // Mask full UUID order IDs (including in old saved chat messages) into short #XXXXXX ticket codes
    .replace(
      /\b([0-9a-f]{8})-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
      (_m, first8: string) => `#${first8.slice(0, 6).toUpperCase()}`,
    )
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+([.,!?;:])/g, '$1')
    .replace(/^\s+/gm, (m) => m)
    .trim();
}

export function formatOrderTicketCode(orderId: string): string {
  const compact = String(orderId ?? '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
  return compact ? `#${compact}` : '#ORDER';
}

const CONFIRMATION_KEYS = new Set([
  'confirmation_id',
  'pending_confirmation_id',
  'approved_confirmation_id',
  'pendingConfirmationId',
  'approvedConfirmationId',
]);

/**
 * Recursively redacts confirmation IDs from tool trace JSON before rendering
 * inside "Developer details".
 */
export function redactConfirmationIds(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(/\bcfm_[A-Za-z0-9_-]+\b/g, '[hidden confirmation]');
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactConfirmationIds(item));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (CONFIRMATION_KEYS.has(k) && v !== null && v !== undefined && v !== '') {
        out[k] = '[hidden confirmation]';
      } else {
        out[k] = redactConfirmationIds(v);
      }
    }
    return out;
  }
  return value;
}

/**
 * Concise, human-readable explanation of a tool call shown by default in the UI.
 * Never outputs raw JSON or confirmation IDs.
 */
export function summarizeToolCall(
  tool: string,
  _input: Record<string, unknown>,
  output: unknown,
  isError: boolean,
): string {
  const out = (output && typeof output === 'object' ? output : {}) as Record<string, any>;

  if (isError) {
    const msg = typeof out.message === 'string' ? out.message : 'Blocked by safety or validation rule.';
    return stripDishIds(msg);
  }

  switch (tool) {
    case 'search_restaurants': {
      const count = Array.isArray(out.restaurants) ? out.restaurants.length : 0;
      const city = typeof out.city === 'string' ? ` in ${out.city}` : '';
      const note = typeof out.note === 'string' && out.note.trim() ? ` — ${stripDishIds(out.note.trim())}` : '';
      if (count === 0) return `No matching open restaurants found${city}${note}.`;
      return `Found ${count} matching restaurant${count === 1 ? '' : 's'}${city}${note}.`;
    }
    case 'get_menu': {
      const menu = Array.isArray(out.menu) ? (out.menu as Array<Record<string, any>>) : [];
      const restName = typeof out.restaurant?.name === 'string' ? out.restaurant.name : 'restaurant';
      const safe = menu.filter((d) => d?.safety_status === 'safe').length;
      const blocked = menu.length - safe;
      return `Checked ${menu.length} dish${menu.length === 1 ? '' : 'es'} at ${restName} (${safe} safe, ${blocked} blocked).`;
    }
    case 'add_to_cart': {
      const items = Array.isArray(out.cart?.items) ? (out.cart.items as Array<Record<string, any>>) : [];
      const total = out.cart?.total;
      const totalStr = typeof total === 'number' ? `, total ₹${total}` : '';
      return `Updated ticket (${items.length} line item${items.length === 1 ? '' : 's'}${totalStr}).`;
    }
    case 'view_cart': {
      const items = Array.isArray(out.cart?.items) ? (out.cart.items as Array<Record<string, any>>) : [];
      if (items.length === 0) return 'Your kitchen ticket is empty.';
      const total = out.cart?.total;
      return `Reviewed ticket: ${items.length} line item${items.length === 1 ? '' : 's'}${typeof total === 'number' ? `, total ₹${total}` : ''}.`;
    }
    case 'preview_order': {
      const total = out.cart?.total ?? out.total;
      const eta = out.cart?.restaurant?.eta_minutes ?? out.eta_minutes;
      const hiVal = out.requires_high_value_ack ? ' · Extra approval needed (>₹2,000).' : '';
      return `Order preview ready${typeof total === 'number' ? ` — total ₹${total}` : ''}${typeof eta === 'number' ? `, ETA ~${eta}m` : ''}.${hiVal}`;
    }
    case 'place_order':
      return 'Order stamped onto the kitchen pass.';
    case 'track_order': {
      const status = typeof out.order?.status === 'string' ? out.order.status : out.status;
      return status ? `Live status: ${String(status)}.` : 'Checked live order status.';
    }
    case 'cancel_order':
      return 'Order cancelled.';
    default:
      return 'Step completed.';
  }
}
