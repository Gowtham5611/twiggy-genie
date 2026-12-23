/**
 * Strict deterministic approval detector.
 * Returns true ONLY for clear, standalone confirmations with NO caveats,
 * modifications, questions, negations, or extra ordering instructions.
 *
 * Examples that return TRUE:  "yes", "Yes!", "confirm order", "place it", "go ahead", "haan"
 * Examples that return FALSE: "yes, but change X", "yes and add one more", "yes, swap it?", "no"
 */
const STANDALONE_APPROVALS = new Set([
  'yes',
  'yes please',
  'yep',
  'yeah',
  'yup',
  'y',
  'ok',
  'okay',
  'ok confirm',
  'okay confirm',
  'ok go ahead',
  'okay go ahead',
  'ok place it',
  'confirm',
  'confirm it',
  'confirm order',
  'confirm the order',
  'approved',
  'approve',
  'approve order',
  'approve high value',
  'place it',
  'place order',
  'place the order',
  'order it',
  'go ahead',
  'go ahead and order',
  'go ahead and place it',
  'looks good',
  'looks good place it',
  'looks good confirm',
  'sure',
  'sure go ahead',
  'sure place it',
  'haan',
  'ha',
  'haan ji',
  'haan order karo',
  'haan order kar do',
  'order karo',
  'order kar do',
  'confirm karo',
  'confirm kar do',
  'pakka order karo',
  'pakka order kar do',
  'pack kar do',
  'bhej do',
  'theek hai order karo',
  'theek hai order kar do',
  'bilkul order karo',
]);

const MODIFIER_OR_NEGATION_PATTERN =
  /\b(but|except|however|though|change|swap|replace|instead|actually|wait|hold|no|not|dont|don't|do not|without|make it|add|remove|delete|drop|less|more|extra|spicy|spicier|mild|milder|cancel|maybe|later|also|and then|plus|only|par|lekin|magar|bas|badal|badlo|hata|hatao|daal|daalo|aur|nahi|nhi|na|mat|ruko|ek minute|kam|zyada|teekha|meetha|bina|kar do|bana do|do kar|teen kar)\b/i;

export function isClearApproval(rawText: string): boolean {
  if (typeof rawText !== 'string') return false;
  const trimmed = rawText.trim();
  if (!trimmed || trimmed.length > 60) return false;
  if (trimmed.includes('?') || trimmed.includes('₹') || /\d/.test(trimmed)) return false;
  // Special allowlist check for clean standalone approval phrases that end in "kar do"
  const cleaned = trimmed
    .toLowerCase()
    .replace(/[.!,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (STANDALONE_APPROVALS.has(cleaned)) {
    // Reject even if phrase matched only when modifier/caveat words appear
    if (/\b(par|lekin|magar|bas|but|except|however|badal|hata|kam|zyada|teekha|nahi|nhi|mat|ruko|do kar|teen kar|aur|swap|change|add|remove|make it|without|bina)\b/i.test(cleaned)) {
      return false;
    }
    return true;
  }

  if (MODIFIER_OR_NEGATION_PATTERN.test(trimmed)) return false;
  return false;
}

/**
 * Voice transcripts must NEVER trigger automatic order placement — a physical
 * button press (POST /api/chat/approve) is always required for voice orders.
 */
export function shouldAutoApproveText(
  rawText: string,
  source: 'text' | 'voice' = 'text',
): boolean {
  if (source === 'voice') return false;
  return isClearApproval(rawText);
}
