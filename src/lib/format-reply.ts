/**
 * Strips raw internal dataset IDs (dish IDs like D0001..D3000 and restaurant IDs
 * like R001..R120) from user-facing Genie replies while preserving markdown and spacing.
 * Internal tool_trace JSON stays untouched for debugging/inspection.
 */
export function stripDishIds(text: string): string {
  if (!text) return '';
  return text
    .replace(/\(\s*(?:dish_id\s*=\s*|id\s*:\s*)?[DR]\d{3,4}\s*\)/gi, '')
    .replace(/\[\s*(?:dish_id\s*=\s*|id\s*:\s*)?[DR]\d{3,4}\s*\]/gi, '')
    .replace(/\b(?:dish_id\s*=\s*|id\s*:\s*)[DR]\d{3,4}\b/gi, '')
    .replace(/\b[DR]\d{3,4}\b/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+([.,!?;:])/g, '$1')
    .replace(/^\s+/gm, (m) => m)
    .trim();
}

export function formatOrderTicketCode(orderId: string): string {
  const compact = String(orderId ?? '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
  return compact ? `#${compact}` : '#ORDER';
}
