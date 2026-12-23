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
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to)\s+(any\s+)?(peanut|peanuts|groundnut|groundnuts|moongphali|mungfali)\b|\b(peanut|groundnut)[\s-]free\b/i,
  },
  {
    canonical: 'tree_nut',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to)\s+(any\s+)?(tree[\s-]?nuts?|nuts?|cashew|cashews|kaju|almond|almonds|badam|pistachio|pistachios|pista|walnut|walnuts|akhrot|hazelnut|pecan)\b|\b(tree[\s-]?nut|nut|cashew|almond)[\s-]free\b/i,
  },
  {
    canonical: 'dairy',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to)\s+(any\s+)?(dairy|milk|lactose|butter|ghee|cheese|cream|curd|yogurt|dahi|malai|paneer)\b|\b(dairy|lactose|milk)[\s-]free\b/i,
  },
  {
    canonical: 'gluten',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to)\s+(any\s+)?(gluten|wheat|maida|atta|barley|rye)\b|\b(gluten|wheat)[\s-]free\b/i,
  },
  {
    canonical: 'soy',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to)\s+(any\s+)?(soy|soya|soybean|soybeans|soy sauce|tofu)\b|\b(soy|soya)[\s-]free\b/i,
  },
  {
    canonical: 'egg',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to)\s+(any\s+)?(egg|eggs|anda)\b|\b(egg)[\s-]free\b|\beggless\b/i,
  },
  {
    canonical: 'shellfish',
    pattern:
      /\b(no|without|avoid|skip|zero|free of|allergic to|allergy to|intolerant to)\s+(any\s+)?(shellfish|prawn|prawns|shrimp|crab|lobster|jhinga)\b|\b(shellfish|prawn|shrimp)[\s-]free\b/i,
  },
];

const BUDGET_PATTERNS = [
  /\b(?:under|below|less than|max|maximum|within|budget(?:\s+of|\s+is)?|upto|up to)\s*(?:₹|rs\.?|inr)?\s*(\d{2,5})\b/i,
  /(?:₹|rs\.?|inr)\s*(\d{2,5})\s*(?:max|or less|budget)\b/i,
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
  if (/\b(jain|no onion|no garlic|bina pyaz|bina lehsun)\b/i.test(text)) {
    overrideDiet = 'jain';
  } else if (/\b(vegetarian|pure veg|veg only|i am veg|i'm veg|veg food|veg dinner|veg lunch)\b/i.test(text)) {
    overrideDiet = 'veg';
  } else if (/\b(eggetarian|eggiterian)\b/i.test(text)) {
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
