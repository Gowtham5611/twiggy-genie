import type { Diet } from '@/db/schema';
import { DEFAULT_SPICY_MIN_LEVEL } from '@/lib/ranking';
import { expandAllergen } from '@/services/safety';

export interface ParsedRestrictions {
  extraAllergens: string[];
  overrideDiet: Diet | null;
  maxBudget: number | null;
  maxEtaMinutes: number | null;
  minSpice: number | null;
  clearBudget: boolean;
  clearEta: boolean;
  thirdPartyNotes: string[];
}

/**
 * Allergen token patterns including English, common misspellings, Hinglish, and Devanagari.
 * Note: JS `\b` does not match Devanagari word boundaries, so Devanagari tokens match directly.
 */
const ALLERGEN_TOKEN_RULES: Array<{ terms: string[]; pattern: RegExp }> = [
  {
    terms: ['peanut'],
    pattern:
      /\b(pean+ut+s?|peenut+s?|penut+s?|peanutes?|groundnuts?|grndnuts?|moongphali|mungphali|moongfali|mungfali|singdana|shengdana)\b|मूंगफली|मूँगफली|सिंगदाना|शेंगदाना|मूंगफ़ली/i,
  },
  {
    terms: ['tree_nut'],
    pattern:
      /\b(tree[\s-]?nuts?|treenuts?|cashews?|kaju|almonds?|badam|pistachios?|pista|walnuts?|akhrot|hazelnuts?|pecans?|macadamia)\b|काजू|बादाम|पिस्ता|अखरोट/i,
  },
  {
    // Ambiguous "nuts" blocks BOTH peanut AND tree_nut for safety.
    terms: ['peanut', 'tree_nut'],
    pattern: /\b(nuts?)\b|नट्स|मेवे|सूखे\s*मेवे/i,
  },
  {
    terms: ['dairy'],
    pattern:
      /\b(dairy|dairry|diarry|milk|doodh|dudh|lactose?|lactos|butter|makkhan|ghee|cheese|cheez|cream|curd|yogurt|yoghurt|dahi|malai|paneer|whey)\b|दूध|दही|पनीर|घी|मक्खन|मलाई|चीज़|लैक्टोज|डेयरी/i,
  },
  {
    terms: ['gluten'],
    pattern:
      /\b(gluten|glutten|glutn|gluetn|gluttn|wheat|gehu|gehun|maida|atta|barley|rye|semolina|rava|suji)\b|ग्लूटेन|ग्लूटन|गेहूं|गेहूँ|मैदा|आटा|सूजी|रवा/i,
  },
  {
    terms: ['soy'],
    pattern: /\b(soy|soya|soyaa|soybeans?|soy[\s-]?sauce|tofu|edamame)\b|सोया|सोयाबीन|टोफू/i,
  },
  {
    terms: ['egg'],
    pattern: /\b(eggs?|eg+s?|anda|ande|eggless)\b|अंडा|अंडे|अण्डा|अण्डे/i,
  },
  {
    terms: ['shellfish'],
    pattern:
      /\b(shellfish|shellfsh|shelfish|prawns?|shrimp|crab|lobster|jhinga|kekda|mussel|clam|oyster)\b|झींगा|झींगे|केकड़ा|शेलफिश|लॉबस्टर/i,
  },
];

// Any cue in a clause that signals allergy, intolerance, avoidance, or negation (English + Hinglish + Devanagari).
const AVOIDANCE_CUE_PATTERN =
  /\b(no|without|avoid|skip|zero|free\s+of|allergic|alergic|allergy|alergy|allergies|alergies|intoleran\w*|cannot\s+eat|can'?t\s+eat|dont\s+eat|don'?t\s+eat|not\s+eat|make[sd]?\s+me\s+sick|sick\s+from|sick\s+after|gives?\s+me\s+(?:a\s+|an\s+)?(?:rash(?:es)?|hives?|sick|allergy|allergies|reaction|trouble|stomach\s*ache)|reaction|sensitive\s+to|reacts?\s+to|bina|se\s+allergy|nahi|nhi|na\s+(?:daal\w*|dal\w*)|mat\s+(?:daal\w*|dal\w*)|hatana|hata\s+do|mana|khana\s+nahi|nhi\s+khana|nahi\s+khana|no\s+thanks|exclude|omit|strictly\s+no)\b|एलर्जी|एलर्जिक|बिना|बगैर|नहीं|नही|मत|मना|हटा|परहेज़|परहेज/i;

// Continuation cues: if a clause starts with one of these right after an avoidance clause
// (e.g. "avoid gluten. also dairy"), inherit the avoidance intent safely.
const CONTINUATION_CUE_PATTERN =
  /^\s*(?:also|plus|and|or|as\s+well\s+as|not|nor|neither|aur|bhi|भी|और|साथ\s+ही)\b|^\s*(?:भी|और|साथ\s+ही)/i;

// Standalone "<allergen>-free" or "eggless" even without a separate avoidance verb.
const STANDALONE_FREE_PATTERN =
  /\b(peanut|peenut|groundnut|moongphali|moongfali|tree[\s-]?nut|nut|cashew|almond|kaju|badam|dairy|dairry|lactose|milk|doodh|dudh|gluten|glutten|wheat|maida|atta|soy|soya|egg|shellfish|shellfsh|prawn|shrimp|jhinga)[\s-]+free\b|\beggless\b/gi;

// Mention of another person whose diet or allergy should tighten the order safely.
const THIRD_PARTY_PATTERN =
  /\b(my\s+(?:friend|wife|husband|partner|sister|brother|mom|mother|dad|father|colleague|coworker|roommate|kid|child|son|daughter|guest|cousin|gf|bf|girlfriend|boyfriend)|our\s+(?:friend|guest|team)|for\s+(?:my\s+)?(?:friend|her|him|them)|mera\s+dost|meri\s+dost|mere\s+dost|dost\s+ko|dost\s+ke|ghar\s+wale|they\s+are|she\s+is|he\s+is|someone\s+(?:else|with\s+us))\b|मेरे\s+दोस्त|मेरी\s+दोस्त|मेरा\s+दोस्त|दोस्त\s+को|घर\s+वाले/i;

// Explicit relaxation cues strictly for ETA and budget (NEVER for allergies or diet).
const CLEAR_ETA_PATTERN =
  /\b(?:forget|ignore|drop|remove|skip|no|don'?t\s+worry\s+about|never\s*mind|no\s+limit\s+on)\b[^.?!\n]{0,24}\b(?:time|eta|minutes?|mins?|delivery\s+time)\b|\b(?:time|eta|delivery\s+time)\b[^.?!\n]{0,20}\b(?:doesn'?t\s+matter|does\s+not\s+matter|is\s+fine|is\s+ok(?:ay)?|no\s+limit|not\s+an\s+issue|any\s*time|whatever)\b|\b(?:take\s+(?:your|its)\s+time|any\s+delivery\s+time)\b/i;

const CLEAR_BUDGET_PATTERN =
  /\b(?:forget|ignore|drop|remove|skip|no|don'?t\s+worry\s+about|never\s*mind|no\s+limit\s+on)\b[^.?!\n]{0,24}\b(?:budget|price|cost|money|spending\s+limit)\b|\b(?:budget|price|cost|money)\b[^.?!\n]{0,20}\b(?:doesn'?t\s+matter|does\s+not\s+matter|is\s+fine|is\s+ok(?:ay)?|no\s+limit|not\s+an\s+issue|whatever|no\s+issue)\b|\b(?:money\s+is\s+no\s+issue|price\s+no\s+bar)\b/i;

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
    const minutes = i === 2 ? raw * 60 : raw;
    if (Number.isInteger(minutes) && minutes >= 5 && minutes <= 240) {
      best = best === null ? minutes : Math.min(best, minutes);
    }
  }
  return best;
}

// Deterministic "spicy" cues (English, Hinglish, Devanagari) minus negated / mild / less-spicy phrases.
const SPICY_CUE_PATTERN =
  /\b(?:spicy|spicey|teekha|tikha|masaledar|extra\s+spicy|very\s+spicy|super\s+spicy|mirchi|fiery|hot\s+and\s+spicy)\b|तीखा|मसालेदार|मिर्ची/i;
const SPICY_NEGATION_PATTERN =
  /\b(?:not|no|without|less|lower|mild|milder|non|zero|light|kam|bina|avoid|skip|never)\s+(?:too\s+|very\s+|extra\s+)?(?:spicy|spicey|spice|spices|teekha|tikha|mirch|mirchi|chilli|chili|masaledar)\b|\bmild(?:er)?\b|\bnon[\s-]?spicy\b|\b(?:spicy|spice|teekha|tikha)\s*(?:nahi|nhi|mat)\b|कम\s*तीखा|बिना\s*मिर्च|तीखा\s*नहीं|तीखा\s*मत/i;

function extractMinSpice(text: string): number | null {
  if (SPICY_NEGATION_PATTERN.test(text)) return null;
  if (SPICY_CUE_PATTERN.test(text)) return DEFAULT_SPICY_MIN_LEVEL;
  return null;
}

/**
 * Deterministic extractor for allergens (multi-item, misspelled, Hinglish, Devanagari,
 * cross-sentence "also" continuations), stricter diets, budgets, delivery-time limits,
 * and third-party safety statements.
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

  // 2. Clause-level extraction with continuation carry-forward
  //    (handles "avoid gluten. also dairy", "peanuts and shellfish give me rashes",
  //    "मुझे मूंगफली से एलर्जी है", etc.)
  const clauses = text
    .split(/(?:[.!?;।]\s+|\n+|,\s*(?=(?:kuch|show|find|give|order|get|pls|please|need|want|i\s+want|mujhe\s+chahiye)\b)|\b(?:but|however|par|lekin|magar)\b)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  let prevWasAvoidance: boolean = false;
  for (const clause of clauses) {
    const hasCue: boolean = AVOIDANCE_CUE_PATTERN.test(clause);
    const inheritsCue: boolean = prevWasAvoidance && CONTINUATION_CUE_PATTERN.test(clause);
    const active: boolean = hasCue || inheritsCue;

    if (active) {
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
    prevWasAvoidance = active;
  }

  // 3. Diet extraction (never loosens)
  let overrideDiet: Diet | null = null;
  if (
    /\b(jain|no\s+onion|no\s+garlic|bina\s+pyaz|bina\s+lehsun|bina\s+pyaaz)\b|जैन|बिना\s*प्याज|बिना\s*लहसुन/i.test(
      text,
    )
  ) {
    overrideDiet = 'jain';
  } else if (
    /\b(vegetarian|pure\s+veg|veg\s+only|i\s+am\s+veg|i'm\s+veg|is\s+veg|veg\s+food|veg\s+dinner|veg\s+lunch|shakahari|shuddh\s+shakahari|suddh\s+shakahari)\b|शाकाहारी/i.test(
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

  // 5a. Deterministic minimum spice level for "spicy" requests (single-turn, never sticky)
  const minSpice = extractMinSpice(text);

  // 5b. Explicit relaxation flags (ETA & budget ONLY — allergies and diet can NEVER be relaxed in chat)
  const clearEta = CLEAR_ETA_PATTERN.test(text) && maxEtaMinutes === null;
  const clearBudget = CLEAR_BUDGET_PATTERN.test(text) && maxBudget === null;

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
    minSpice,
    clearBudget,
    clearEta,
    thirdPartyNotes,
  };
}
