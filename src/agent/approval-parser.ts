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
  'order karo',
  'confirm karo',
  'theek hai order karo',
]);

const MODIFIER_OR_NEGATION_PATTERN =
  /\b(but|except|however|though|change|swap|replace|instead|actually|wait|hold|no|not|dont|don't|do not|without|make it|add|remove|delete|drop|less|more|extra|spicy|spicier|mild|milder|cancel|maybe|later|also|and then|plus|only)\b/i;

export function isClearApproval(rawText: string): boolean {
  if (typeof rawText !== 'string') return false;
  const trimmed = rawText.trim();
  if (!trimmed || trimmed.length > 60) return false;
  if (trimmed.includes('?') || trimmed.includes('₹') || /\d/.test(trimmed)) return false;
  if (MODIFIER_OR_NEGATION_PATTERN.test(trimmed)) return false;

  const cleaned = trimmed
    .toLowerCase()
    .replace(/[.!,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return STANDALONE_APPROVALS.has(cleaned);
}
