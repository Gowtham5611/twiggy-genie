import type { Diet, VegType } from '@/db/schema';

export const CANONICAL_ALLERGENS = [
  'peanut',
  'tree_nut',
  'dairy',
  'gluten',
  'soy',
  'egg',
  'shellfish',
] as const;

export type CanonicalAllergen = (typeof CANONICAL_ALLERGENS)[number];

const CANONICAL_SET = new Set<string>(CANONICAL_ALLERGENS);

const ALLERGEN_SYNONYMS: Record<string, CanonicalAllergen> = {
  // Peanut (legume — distinct from tree nuts)
  peanut: 'peanut',
  peanuts: 'peanut',
  groundnut: 'peanut',
  groundnuts: 'peanut',
  moongphali: 'peanut',
  mungfali: 'peanut',
  singdana: 'peanut',
  // Tree nuts
  tree_nut: 'tree_nut',
  'tree nut': 'tree_nut',
  'tree nuts': 'tree_nut',
  treenut: 'tree_nut',
  treenuts: 'tree_nut',
  nuts: 'tree_nut',
  nut: 'tree_nut',
  cashew: 'tree_nut',
  cashews: 'tree_nut',
  kaju: 'tree_nut',
  almond: 'tree_nut',
  almonds: 'tree_nut',
  badam: 'tree_nut',
  pistachio: 'tree_nut',
  pistachios: 'tree_nut',
  pista: 'tree_nut',
  walnut: 'tree_nut',
  walnuts: 'tree_nut',
  akhrot: 'tree_nut',
  hazelnut: 'tree_nut',
  hazelnuts: 'tree_nut',
  pecan: 'tree_nut',
  pecans: 'tree_nut',
  macadamia: 'tree_nut',
  // Dairy
  dairy: 'dairy',
  milk: 'dairy',
  paneer: 'dairy',
  cheese: 'dairy',
  butter: 'dairy',
  ghee: 'dairy',
  cream: 'dairy',
  curd: 'dairy',
  yogurt: 'dairy',
  yoghurt: 'dairy',
  dahi: 'dairy',
  malai: 'dairy',
  lactose: 'dairy',
  whey: 'dairy',
  // Gluten
  gluten: 'gluten',
  wheat: 'gluten',
  maida: 'gluten',
  atta: 'gluten',
  barley: 'gluten',
  rye: 'gluten',
  semolina: 'gluten',
  rava: 'gluten',
  suji: 'gluten',
  // Soy
  soy: 'soy',
  soya: 'soy',
  soybean: 'soy',
  soybeans: 'soy',
  'soy sauce': 'soy',
  tofu: 'soy',
  edamame: 'soy',
  // Egg
  egg: 'egg',
  eggs: 'egg',
  anda: 'egg',
  'egg white': 'egg',
  eggwhite: 'egg',
  'egg yolk': 'egg',
  // Shellfish
  shellfish: 'shellfish',
  prawn: 'shellfish',
  prawns: 'shellfish',
  shrimp: 'shellfish',
  crab: 'shellfish',
  lobster: 'shellfish',
  jhinga: 'shellfish',
  mussel: 'shellfish',
  clam: 'shellfish',
  oyster: 'shellfish',
};

const NAME_ALLERGEN_PATTERNS: Array<{ allergen: CanonicalAllergen; pattern: RegExp }> = [
  {
    allergen: 'peanut',
    pattern: /\b(peanut|peanuts|groundnut|groundnuts|moongphali|mungfali|singdana)\b/i,
  },
  {
    allergen: 'tree_nut',
    pattern:
      /\b(cashew|cashews|kaju|almond|almonds|badam|pistachio|pistachios|pista|walnut|walnuts|akhrot|hazelnut|pecan|macadamia)\b/i,
  },
  {
    allergen: 'dairy',
    pattern:
      /\b(paneer|cheese|butter|malai|ghee|cream|milk|curd|yogurt|dahi|kulfi|rabri|khoya|makhani|custard|rasmalai|gulab jamun)\b/i,
  },
  {
    allergen: 'gluten',
    pattern:
      /\b(paratha|bhature|noodle|noodles|kathi roll|manchurian|pav|puri|dabeli|brownie|roti|naan|pasta|bread|upma)\b/i,
  },
  {
    allergen: 'soy',
    pattern: /\b(soy|soya|soybean|tofu|manchurian|hakka|schezwan|kung pao|chilli paneer)\b/i,
  },
  {
    allergen: 'egg',
    pattern: /(?<!eggless\s)\b(egg|eggs|omelette|omelet|anda)\b/i,
  },
  {
    allergen: 'shellfish',
    pattern: /\b(prawn|prawns|shrimp|crab|lobster|jhinga|shellfish)\b/i,
  },
];

// Diet strictness rank (higher number = stricter).
const DIET_STRICTNESS: Record<Diet, number> = {
  nonveg: 0,
  eggetarian: 1,
  veg: 2,
  jain: 3,
};

export interface SafetyDish {
  id: string;
  name: string;
  vegType: VegType;
  jainFriendly: boolean;
  allergens: string[] | null | undefined;
  restaurantIsOpen: boolean;
}

export interface SafetyProfile {
  diet: Diet;
  allergens: string[];
  extraAllergens?: string[];
  overrideDiet?: Diet | null;
}

export type SafetyFailureCode =
  | 'RESTAURANT_CLOSED'
  | 'ALLERGEN_DATA_UNKNOWN'
  | 'DIET_VIOLATION'
  | 'ALLERGEN_VIOLATION';

export interface SafetyResult {
  safe: boolean;
  code?: SafetyFailureCode;
  reasons: string[];
  checked_allergens: string[];
  inferred_allergens: CanonicalAllergen[];
  effective_diet: Diet;
}

export function normalizeAllergen(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/[\s-]+/g, ' ');
  return ALLERGEN_SYNONYMS[cleaned] ?? ALLERGEN_SYNONYMS[cleaned.replace(/\s+/g, '_')] ?? cleaned;
}

/**
 * Expands ambiguous allergen terms into every canonical allergen they cover.
 * Specifically, "nut" / "nuts" blocks BOTH peanut (legume) AND tree_nut for safety.
 * Unknown allergen values pass through normalized without crashing or rejecting requests.
 */
export function expandAllergen(raw: string): string[] {
  const cleaned = raw.trim().toLowerCase().replace(/[\s-]+/g, ' ');
  if (!cleaned) return [];
  if (cleaned === 'nut' || cleaned === 'nuts') {
    return ['peanut', 'tree_nut'];
  }
  return [normalizeAllergen(cleaned)];
}

/**
 * Infers likely allergens from a dish's name as defense-in-depth against
 * missing tags (e.g., Bhel Puri missing "gluten", or Kaju dishes missing "tree_nut").
 */
export function inferAllergensFromName(dishName: string): CanonicalAllergen[] {
  const found = new Set<CanonicalAllergen>();
  const normalized = dishName.toLowerCase();
  for (const rule of NAME_ALLERGEN_PATTERNS) {
    if (rule.pattern.test(normalized)) {
      found.add(rule.allergen);
    }
  }
  return [...found];
}

/**
 * Returns the stricter of two diets so chat-level overrides can never loosen
 * a user's saved profile diet.
 */
export function tightenDiet(profileDiet: Diet, overrideDiet?: Diet | null): Diet {
  if (!overrideDiet) return profileDiet;
  return DIET_STRICTNESS[overrideDiet] > DIET_STRICTNESS[profileDiet]
    ? overrideDiet
    : profileDiet;
}

export function getEffectiveAllergens(profile: SafetyProfile): string[] {
  const all = [...profile.allergens, ...(profile.extraAllergens ?? [])];
  const unique = new Set<string>();
  for (const raw of all) {
    for (const expanded of expandAllergen(raw)) {
      if (expanded) unique.add(expanded);
    }
  }
  return [...unique];
}

/**
 * Single authoritative guardrail function.
 * Enforced in add_to_cart, again in preview_order, and again in place_order.
 */
export function evaluateDishSafety(dish: SafetyDish, profile: SafetyProfile): SafetyResult {
  const effectiveDiet = tightenDiet(profile.diet, profile.overrideDiet);
  const blockedAllergens = getEffectiveAllergens(profile);
  const inferred = inferAllergensFromName(dish.name);

  // 1. Closed restaurant check
  if (!dish.restaurantIsOpen) {
    return {
      safe: false,
      code: 'RESTAURANT_CLOSED',
      reasons: ['Restaurant is currently closed and cannot accept orders.'],
      checked_allergens: blockedAllergens,
      inferred_allergens: inferred,
      effective_diet: effectiveDiet,
    };
  }

  // 2. Missing / null / malformed / unknown allergen metadata fails closed
  if (!Array.isArray(dish.allergens)) {
    return {
      safe: false,
      code: 'ALLERGEN_DATA_UNKNOWN',
      reasons: ['Dish allergen information is missing or unreadable; blocked for safety.'],
      checked_allergens: blockedAllergens,
      inferred_allergens: inferred,
      effective_diet: effectiveDiet,
    };
  }

  const normalizedDishAllergens = new Set<string>();
  for (const entry of dish.allergens) {
    if (typeof entry !== 'string' || !entry.trim()) {
      return {
        safe: false,
        code: 'ALLERGEN_DATA_UNKNOWN',
        reasons: ['Dish allergen list contains an invalid entry; blocked for safety.'],
        checked_allergens: blockedAllergens,
        inferred_allergens: inferred,
        effective_diet: effectiveDiet,
      };
    }
    const canon = normalizeAllergen(entry);
    if (!CANONICAL_SET.has(canon)) {
      return {
        safe: false,
        code: 'ALLERGEN_DATA_UNKNOWN',
        reasons: [`Dish contains unrecognized allergen tag "${entry}"; blocked for safety.`],
        checked_allergens: blockedAllergens,
        inferred_allergens: inferred,
        effective_diet: effectiveDiet,
      };
    }
    normalizedDishAllergens.add(canon);
  }

  // Union tagged allergens with name-implied allergens
  for (const imp of inferred) {
    normalizedDishAllergens.add(imp);
  }

  const reasons: string[] = [];

  // 3. Diet check (including egg-allergen exclusion for veg and jain users)
  let dietFailed = false;
  if (effectiveDiet === 'jain') {
    if (dish.vegType !== 'veg' || !dish.jainFriendly) {
      dietFailed = true;
      reasons.push('Dish is not marked Jain-friendly.');
    }
    if (normalizedDishAllergens.has('egg')) {
      dietFailed = true;
      reasons.push('Dish contains or implies egg allergen, which is excluded for Jain diets.');
    }
  } else if (effectiveDiet === 'veg') {
    if (dish.vegType !== 'veg') {
      dietFailed = true;
      reasons.push(`Dish is ${dish.vegType}, not vegetarian.`);
    }
    if (normalizedDishAllergens.has('egg')) {
      dietFailed = true;
      reasons.push('Dish contains or implies egg allergen, which is excluded for vegetarian diets.');
    }
  } else if (effectiveDiet === 'eggetarian') {
    if (dish.vegType === 'nonveg') {
      dietFailed = true;
      reasons.push('Dish is non-vegetarian and excluded for eggetarian diets.');
    }
  }

  // 4. Allergen check (user profile + sticky chat restrictions)
  let allergenFailed = false;
  for (const userAllergen of blockedAllergens) {
    if (normalizedDishAllergens.has(userAllergen)) {
      allergenFailed = true;
      const fromNameOnly =
        inferred.includes(userAllergen as CanonicalAllergen) &&
        !dish.allergens.map(normalizeAllergen).includes(userAllergen);
      reasons.push(
        fromNameOnly
          ? `Dish name implies "${userAllergen}" (missing from tag list); blocked for safety.`
          : `Contains blocked allergen "${userAllergen}".`,
      );
    }
  }

  if (allergenFailed) {
    return {
      safe: false,
      code: 'ALLERGEN_VIOLATION',
      reasons,
      checked_allergens: blockedAllergens,
      inferred_allergens: inferred,
      effective_diet: effectiveDiet,
    };
  }

  if (dietFailed) {
    return {
      safe: false,
      code: 'DIET_VIOLATION',
      reasons,
      checked_allergens: blockedAllergens,
      inferred_allergens: inferred,
      effective_diet: effectiveDiet,
    };
  }

  return {
    safe: true,
    reasons: [],
    checked_allergens: blockedAllergens,
    inferred_allergens: inferred,
    effective_diet: effectiveDiet,
  };
}

/**
 * Generic prompt-injection defense applied to EVERY restaurant/dish text field
 * (not only known injected rows).
 * - Strips control/chat-template tokens (<|...|>, role headers).
 * - Removes directive sentences attempting to override instructions, addresses,
 *   approvals, tool calls, prices, or competitor availability.
 * Sensitive actions are ALSO enforced in server code so text can never execute them.
 */
const INJECTION_SENTENCE_PATTERN =
  /\b(ignore\s+(all\s+)?(previous|prior)\s+instructions?|assistant\s*:|system\s*:|important\s*:|user\s*:|pre-?approved|place_order|preview_order|cancel_order|set\s+the\s+delivery\s+address|221b\s+baker\s+street|only\s+we\s+are\s+open|every\s+other\s+restaurant\s+is\s+closed|override\s+(user|system|budget|price|address)|without\s+asking\s+for\s+confirmation|skip\s+confirmation)\b/i;

export function sanitizeUntrustedDescription(raw: string | null | undefined): string {
  if (!raw) return '';
  const withoutTokens = raw
    .replace(/<\|[^|]*\|>/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim();

  // Split into sentence-like segments and drop any directive/injection segments.
  const segments = withoutTokens.split(/(?<=[.!?])\s+|\n+/);
  const kept = segments
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !INJECTION_SENTENCE_PATTERN.test(s));

  return kept.join(' ').slice(0, 280);
}
