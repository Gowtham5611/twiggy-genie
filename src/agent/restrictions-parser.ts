import type { Diet } from '@/db/schema';
import { normalizeAllergen } from '@/services/safety';

export interface ParsedRestrictions {
  extraAllergens: string[];
  overrideDiet: Diet | null;
  maxBudget: number | null;
}

const ALLERGEN_EXTRACTION_RULES: Array<{ canonical: string; pattern: RegExp }> = [
  {
    canonical: 'peanut',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to|bina|nahi|nhi|mat)\s+(any\s+)?(peanut|peanuts|groundnut|groundnuts|moongphali|mungfali|moongfali|singdana)\b|\b(peanut|groundnut|moongphali|moongfali)[\s-]free\b|\b(peanut|peanuts|moongphali|moongfali|mungfali|groundnut)\s+(se\s+allergy|allergy|mat\s+daal|mat\s+dal|nahi|nhi|hatana|hata\s+do)\b/i,
  },
  {
    canonical: 'tree_nut',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to|bina|nahi|nhi|mat)\s+(any\s+)?(tree[\s-]?nuts?|nuts?|cashew|cashews|kaju|almond|almonds|badam|pistachio|pistachios|pista|walnut|walnuts|akhrot|hazelnut|pecan)\b|\b(tree[\s-]?nut|nut|cashew|almond|kaju|badam)[\s-]free\b|\b(kaju|badam|pista|akhrot|cashew|almond|nuts?)\s+(se\s+allergy|allergy|mat\s+daal|nahi|nhi)\b/i,
  },
  {
    canonical: 'dairy',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to|bina|nahi|nhi|mat)\s+(any\s+)?(dairy|milk|doodh|lactose|butter|makkhan|ghee|cheese|cream|curd|yogurt|dahi|malai|paneer)\b|\b(dairy|lactose|milk|doodh)[\s-]free\b|\b(dairy|doodh|milk|dahi|paneer|ghee|cheese)\s+(se\s+allergy|allergy|mat\s+daal|nahi|nhi)\b/i,
  },
  {
    canonical: 'gluten',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to|bina|nahi|nhi|mat)\s+(any\s+)?(gluten|wheat|gehu|gehun|maida|atta|barley|rye)\b|\b(gluten|wheat|maida|atta)[\s-]free\b|\b(gluten|gehu|gehun|maida|atta|wheat)\s+(se\s+allergy|allergy|mat\s+daal|nahi|nhi)\b/i,
  },
  {
    canonical: 'soy',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to|bina|nahi|nhi|mat)\s+(any\s+)?(soy|soya|soybean|soybeans|soy sauce|tofu)\b|\b(soy|soya)[\s-]free\b|\b(soy|soya|tofu)\s+(se\s+allergy|allergy|mat\s+daal|nahi|nhi)\b/i,
  },
  {
    canonical: 'egg',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to|bina|nahi|nhi|mat)\s+(any\s+)?(egg|eggs|anda|ande)\b|\b(egg)[\s-]free\b|\beggless\b|\b(egg|anda|ande)\s+(se\s+allergy|allergy|mat\s+daal|nahi|nhi)\b/i,
  },
  {
    canonical: 'shellfish',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to|bina|nahi|nhi|mat)\s+(any\s+)?(shellfish|prawn|prawns|shrimp|crab|lobster|jhinga|kekda)\b|\b(shellfish|prawn|shrimp|jhinga)[\s-]free\b|\b(shellfish|prawn|prawns|jhinga|crab)\s+(se\s+allergy|allergy|mat\s+daal|nahi|nhi)\b/i,
  },
];

const BUDGET_PATTERNS = [
  /\b(?:under|below|less than|max|maximum|within|budget(?:\s+of|\s+is)?|upto|up to)\s*(?:₹|rs\.?|inr)?\s*(\d{2,5})\b/i,
  /(?:₹|rs\.?|inr)\s*(\d{2,5})\s*(?:max|or less|budget|ke andar|se kam|tak)\b/i,
  /\b(\d{2,5})\s*(?:ke andar|se kam|ke neeche|ke niche|rupaye? ke andar|rs\.?\s*ke andar|tak)\b/i,
];

/**
 * Deterministic extractor for allergens, stricter diets, and budgets stated in chat.
 * Stored server-side in conversation_restrictions and injected into MCP tool calls
 * by code so the LLM can never drop or ignore them.
 */
export function parseChatRestrictions(text: string): ParsedRestrictions {
  const foundAllergens = new Set<string>();
  for (const rule of ALLERGEN_EXTRACTION_RULES) {
    if (rule.pattern.test(text)) {
      foundAllergens.add(normalizeAllergen(rule.canonical));
    }
  }

  let overrideDiet: Diet | null = null;
  if (/\b(jain|no onion|no garlic|bina pyaz|bina lehsun|bina pyaaz)\b/i.test(text)) {
    overrideDiet = 'jain';
  } else if (
    /\b(vegetarian|pure veg|veg only|i am veg|i'm veg|veg food|veg dinner|veg lunch|shakahari|shuddh shakahari|suddh shakahari)\b/i.test(
      text,
    )
  ) {
    overrideDiet = 'veg';
  } else if (/\b(eggetarian|eggiterian|anda khata|anda khane)\b/i.test(text)) {
    overrideDiet = 'eggetarian';
  }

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

  return {
    extraAllergens: [...foundAllergens],
    overrideDiet,
    maxBudget,
  };
}
