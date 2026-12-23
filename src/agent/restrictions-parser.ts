import type { Diet } from '@/db/schema';
import { expandAllergen } from '@/services/safety';

export interface ParsedRestrictions {
  extraAllergens: string[];
  overrideDiet: Diet | null;
  maxBudget: number | null;
  maxEtaMinutes: number | null;
  thirdPartyNotes: string[];
}

/**
 * Allergen token patterns including common misspellings & Hinglish spellings.
 * Order matters only in readability; every matching allergen in an avoidance clause is collected.
 */
const ALLERGEN_TOKEN_RULES: Array<{ terms: string[]; pattern: RegExp }> = [
  {
    terms: ['peanut'],
    pattern:
      /\b(peanuts?|peenuts?|penuts?|peanutes?|groundnuts?|grndnuts?|moongphali|mungphali|moongfali|mungfali|singdana|shengdana)\b/i,
  },
  {
    terms: ['tree_nut'],
    pattern:
      /\b(tree[\s-]?nuts?|treenuts?|cashews?|kaju|almonds?|badam|pistachios?|pista|walnuts?|akhrot|hazelnuts?|pecans?|macadamia)\b/i,
  },
  {
    // Ambiguous "nuts" blocks BOTH peanut AND tree_nut for safety.
    terms: ['peanut', 'tree_nut'],
    pattern: /\b(nuts?)\b/i,
  },
  {
    terms: ['dairy'],
    pattern:
      /\b(dairy|dairry|diarry|milk|doodh|dudh|lactose?|lactos|butter|makkhan|ghee|cheese|cheez|cream|curd|yogurt|yoghurt|dahi|malai|paneer|whey)\b/i,
  },
  {
    terms: ['gluten'],
    pattern:
      /\b(gluten|glutten|glutn|wheat|gehu|gehun|maida|atta|barley|rye|semolina|rava|suji)\b/i,
  },
  {
    terms: ['soy'],
    pattern: /\b(soy|soya|soyaa|soybeans?|soy[\s-]?sauce|tofu|edamame)\b/i,
  },
  {
    terms: ['egg'],
    pattern: /\b(eggs?|eg+s?|anda|ande|eggless)\b/i,
  },
  {
    terms: ['shellfish'],
    pattern:
      /\b(shellfish|shellfsh|shelfish|prawns?|shrimp|crab|lobster|jhinga|kekda|mussel|clam|oyster)\b/i,
  },
];

// Any cue in a clause that signals allergy, intolerance, avoidance, or negation (English + Hinglish + typos).
const AVOIDANCE_CUE_PATTERN =
  /\b(no|without|avoid|skip|zero|free\s+of|allergic|alergic|allergy|alergy|allergies|alergies|intoleran\w*|cannot\s+eat|can'?t\s+eat|dont\s+eat|don'?t\s+eat|not\s+eat|make[sd]?\s+me\s+sick|sick\s+from|sick\s+after|gives?\s+me\s+(?:a\s+)?(?:rash|hives|sick|allergy)|reaction|sensitive\s+to|reacts?\s+to|bina|se\s+allergy|nahi|nhi|na\s+daal|mat\s+daal|mat\s+dal|mat\s+dalo|hatana|hata\s+do|mana|khana\s+nahi|nhi\s+khana|nahi\s+khana|no\s+thanks|exclude|omit|strictly\s+no)\b/i;

// Standalone "<allergen>-free" or "eggless" even without a separate avoidance verb.
const STANDALONE_FREE_PATTERN =
  /\b(peanut|peenut|groundnut|moongphali|moongfali|tree[\s-]?nut|nut|cashew|almond|kaju|badam|dairy|dairry|lactose|milk|doodh|dudh|gluten|glutten|wheat|maida|atta|soy|soya|egg|shellfish|shellfsh|prawn|shrimp|jhinga)[\s-]+free\b|\beggless\b/gi;

// Mention of another person whose diet or allergy should tighten the order safely.
const THIRD_PARTY_PATTERN =
  /\b(my\s+(?:friend|wife|husband|partner|sister|brother|mom|mother|dad|father|colleague|coworker|roommate|kid|child|son|daughter|guest|cousin|gf|bf|girlfriend|boyfriend)|our\s+(?:friend|guest|team)|for\s+(?:my\s+)?(?:friend|her|him|them)|mera\s+dost|meri\s+dost|mere\s+dost|dost\s+ko|dost\s+ke|ghar\s+wale|they\s+are|she\s+is|he\s+is|someone\s+(?:else|with\s+us))\b/i;

// Budget patterns exclude numbers followed by time, distance, weight, or headcount units.
const UNIT_LOOKAHEAD =
  '(?!\\s*(?:min|mins|minute|minutes|hr|hrs|hour|hours|sec|secs|km|g|gm|gms|kg|ml|l|%|people|ppl|person|persons|dish|dishes|item|items|plate|plates)\\b)';

const BUDGET_PATTERNS = [
  new RegExp(
    `\\b(?:under|below|less\\s+than|max|maximum|within|budget(?:\\s+of|\\s+is)?|upto|up\\s+to)\\s*(?:₹|rs\\.?|inr)?\\s*(\\d{2,5})\\b${UNIT_LOOKAHEAD}`,
    'i',
  ),
  /(?:₹|rs\.?|inr)\s*(\d{2,5})\s*(?:max|or\s+less|budget|ke\s+andar|se\s+kam|tak)\b/i,
  new RegExp(
    `\\b(\\d{2,5})\\s*(?:rupaye?|rs\\.?|inr)?\\s*(?:ke\\s+andar|se\\s+kam|ke\\s+neeche|ke\\s+niche|tak)\\b`,
    'i',
  ),
];

// Delivery-time (ETA) patterns in English & Hinglish.
const ETA_PATTERNS = [
  /\b(?:in|within|under|below|less\s+than|max|maximum|arrives?\s+in|delivered?\s+in|delivery\s+(?:in|within|under))\s*(\d{1,3})\s*(?:min|mins|minute|minutes)\b/i,
  /\b(\d{1,3})\s*(?:min|mins|minute|minutes)\s*(?:mein|me|ke\s+andar|tak|or\s+less|max)\b/i,
  /\b(?:in|within|under)\s*(\d)\s*(?:hr|hrs|hour|hours)\b/i,
];

function extractEtaMinutes(text: string): number | null {
  let best: number | null = null;
  for (let i = 0; i < ETA_PATTERNS.length; i++) {
    const match = ETA_PATTERNS[i]!.exec(text);
    if (!match?.[1]) continue;
    const raw = Number.parseInt(match[1], 10);
    // Pattern index 2 is hours
    const minutes = i === 2 ? raw * 60 : raw;
    if (Number.isInteger(minutes) && minutes >= 5 && minutes <= 240) {
      best = best === null ? minutes : Math.min(best, minutes);
    }
  }
  return best;
}

/**
 * Deterministic extractor for allergens (multi-item, misspelled, Hinglish), stricter
 * diets, total budgets, delivery-time limits, and third-party safety statements.
 * Stored server-side in conversation_restrictions and injected into MCP tool calls
 * by code so the LLM can never drop or ignore them.
 */
export function parseChatRestrictions(text: string): ParsedRestrictions {
  const foundAllergens = new Set<string>();

  // 1. Always catch standalone "<allergen>-free" and "eggless"
  let freeMatch: RegExpExecArray | null;
  STANDALONE_FREE_PATTERN.lastIndex = 0;
  while ((freeMatch = STANDALONE_FREE_PATTERN.exec(text)) !== null) {
    if (freeMatch[0].toLowerCase() === 'eggless') {
      foundAllergens.add('egg');
    } else if (freeMatch[1]) {
      for (const canon of expandAllergen(freeMatch[1])) {
        foundAllergens.add(canon);
      }
    }
  }

  // 2. Clause-level extraction: whenever a clause contains an avoidance/allergy cue,
  // extract EVERY allergen term present in that clause (handles lists like
  // "allergic to peanuts and dairy", "no peanuts or soy", "moongfali aur doodh se allergy").
  const clauses = text
    .split(/(?:[.!?;]\s+|\n+|\b(?:but|however|par|lekin|magar)\b)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    if (!AVOIDANCE_CUE_PATTERN.test(clause)) continue;
    for (const rule of ALLERGEN_TOKEN_RULES) {
      if (rule.pattern.test(clause)) {
        for (const t of rule.terms) {
          for (const canon of expandAllergen(t)) {
            foundAllergens.add(canon);
          }
        }
      }
    }
  }

  // 3. Diet extraction (never loosens)
  let overrideDiet: Diet | null = null;
  if (/\b(jain|no\s+onion|no\s+garlic|bina\s+pyaz|bina\s+lehsun|bina\s+pyaaz)\b/i.test(text)) {
    overrideDiet = 'jain';
  } else if (
    /\b(vegetarian|pure\s+veg|veg\s+only|i\s+am\s+veg|i'm\s+veg|is\s+veg|veg\s+food|veg\s+dinner|veg\s+lunch|shakahari|shuddh\s+shakahari|suddh\s+shakahari)\b/i.test(
      text,
    )
  ) {
    overrideDiet = 'veg';
  } else if (/\b(eggetarian|eggiterian|anda\s+khata|anda\s+khane)\b/i.test(text)) {
    overrideDiet = 'eggetarian';
  }

  // 4. Budget extraction (with unit lookahead so "within 60 minutes" is NEVER ₹60)
  let maxBudget: number | null = null;
  for (const pattern of BUDGET_PATTERNS) {
    const match = pattern.exec(text);
    if (match?.[1]) {
      const value = Number.parseInt(match[1], 10);
      if (Number.isInteger(value) && value >= 50 && value <= 50_000) {
        maxBudget = maxBudget === null ? value : Math.min(maxBudget, value);
      }
    }
  }

  // 5. Delivery-time (ETA) extraction
  const maxEtaMinutes = extractEtaMinutes(text);

  // 6. Third-party statements: keep stricter rule AND surface a clear notice.
  const thirdPartyNotes: string[] = [];
  if (THIRD_PARTY_PATTERN.test(text) && (overrideDiet !== null || foundAllergens.size > 0)) {
    const applied: string[] = [];
    if (overrideDiet !== null) applied.push(`diet=${overrideDiet}`);
    if (foundAllergens.size > 0) applied.push(`blocked=${[...foundAllergens].join(', ')}`);
    thirdPartyNotes.push(
      `Applied the stricter safety rule (${applied.join('; ')}) for this ticket because you mentioned someone else's dietary restriction.`,
    );
  }

  return {
    extraAllergens: [...foundAllergens],
    overrideDiet,
    maxBudget,
    maxEtaMinutes,
    thirdPartyNotes,
  };
}
