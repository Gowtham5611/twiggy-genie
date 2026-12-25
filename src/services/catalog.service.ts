import { and, desc, eq, gte, inArray, lte } from 'drizzle-orm';
import { getDb } from '@/db';
import { dishes, restaurants, type DishRow, type RestaurantRow, type UserRow } from '@/db/schema';
import { DEFAULT_CITY_COORDS, calculateEtaMinutes, resolveCity } from '@/lib/cities';
import { AppError, type SafeAlternative } from '@/lib/errors';
import { analyzeMissingDishQuery, extractDishVocabulary } from '@/lib/fuzzy-dish';
import { scoreCandidate } from '@/lib/ranking';
import {
  evaluateDishSafety,
  normalizeAllergen,
  sanitizeUntrustedDescription,
  type SafetyProfile,
  type SafetyResult,
} from '@/services/safety';

const DESSERT_NAME_PATTERN =
  /\b(brownie|custard|gulab jamun|rasmalai|chikki|dessert|sweet|cake|kulfi|halwa|payasam)\b/i;

export interface SearchRestaurantsInput {
  city?: string;
  cuisine?: string;
  query?: string;
  veg_only?: boolean;
  jain_only?: boolean;
  max_price?: number;
  max_eta_minutes?: number;
  min_rating?: number;
  max_spice?: number;
  min_spice?: number;
  open_only?: boolean;
  limit?: number;
  cursor?: number; // offset cursor
}

export interface DishPreview {
  dish_id: string;
  name: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[] | null;
  price: number;
  prep_minutes: number;
  rating: number;
  eta_minutes: number;
  score: number;
  reasons: string[];
  safety_status: 'safe' | 'blocked';
  safety_reasons: string[];
  inferred_allergens: string[];
  allergen_data_status: 'verified' | 'inferred_risk' | 'unknown';
}

export interface RestaurantSearchItem {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  untrusted_description: string;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
  distance_km: number;
  eta_minutes: number;
  matching_dish_count: number;
  top_dishes: DishPreview[];
  score: number;
}

export interface SearchRestaurantsResult {
  city: string;
  total_matches: number;
  next_cursor: number | null;
  named_query_matched: boolean | null;
  requested_min_spice: number | null;
  applied_min_spice: number | null;
  spice_relaxed: boolean;
  note: string | null;
  restaurants: RestaurantSearchItem[];
}

function getUserOrigin(user: Pick<UserRow, 'city' | 'lat' | 'lng'>, cityOverride?: string) {
  if (cityOverride) {
    const resolved = resolveCity(cityOverride);
    if (!resolved) {
      throw new AppError('UNSUPPORTED_CITY', `Unsupported city "${cityOverride}".`, 400);
    }
    if (resolved !== user.city) {
      const coords = DEFAULT_CITY_COORDS[resolved];
      return { city: resolved, lat: coords.lat, lng: coords.lng };
    }
  }
  return { city: user.city, lat: user.lat, lng: user.lng };
}

function annotateDish(
  dish: DishRow,
  restaurant: RestaurantRow,
  origin: { lat: number; lng: number },
  profile: SafetyProfile,
  prefs: { maxBudget?: number | null; preferredSpice?: number | null; maxEtaMinutes?: number | null },
): { preview: DishPreview; safety: SafetyResult } {
  const safety = evaluateDishSafety(
    {
      id: dish.id,
      name: dish.name,
      vegType: dish.vegType,
      jainFriendly: dish.jainFriendly,
      allergens: dish.allergens,
      restaurantIsOpen: restaurant.isOpen,
    },
    profile,
  );
  const eta = calculateEtaMinutes(
    dish.prepMinutes,
    restaurant.lat,
    restaurant.lng,
    origin.lat,
    origin.lng,
  );
  const rank = scoreCandidate(
    {
      rating: (dish.rating + restaurant.rating) / 2,
      etaMinutes: eta.eta_minutes,
      price: dish.price,
      spiceLevel: dish.spiceLevel,
    },
    prefs,
  );
  return {
    safety,
    preview: {
      dish_id: dish.id,
      name: dish.name,
      veg_type: dish.vegType,
      jain_friendly: dish.jainFriendly,
      spice_level: dish.spiceLevel,
      allergens: dish.allergens,
      price: dish.price,
      prep_minutes: dish.prepMinutes,
      rating: dish.rating,
      eta_minutes: eta.eta_minutes,
      score: rank.score,
      reasons: rank.reasons,
      safety_status: safety.safe ? 'safe' : 'blocked',
      safety_reasons: safety.reasons,
      inferred_allergens: safety.inferred_allergens,
      allergen_data_status: !Array.isArray(dish.allergens)
        ? 'unknown'
        : safety.inferred_allergens.some(
              (a) => !dish.allergens!.map(normalizeAllergen).includes(a),
            )
          ? 'inferred_risk'
          : 'verified',
    },
  };
}

export async function searchRestaurants(
  user: Pick<UserRow, 'city' | 'lat' | 'lng' | 'diet' | 'allergens' | 'defaultBudget'>,
  input: SearchRestaurantsInput,
  profileOverride?: SafetyProfile,
): Promise<SearchRestaurantsResult> {
  const db = getDb();
  const origin = getUserOrigin(user, input.city);
  const profile: SafetyProfile = profileOverride ?? {
    diet: user.diet,
    allergens: user.allergens ?? [],
  };

  const conditions = [eq(restaurants.city, origin.city)];
  if (input.open_only !== false) {
    conditions.push(eq(restaurants.isOpen, true));
  }
  if (input.min_rating !== undefined) {
    conditions.push(gte(restaurants.rating, input.min_rating));
  }

  const allCityRestaurants = await db
    .select()
    .from(restaurants)
    .where(and(...conditions))
    .orderBy(desc(restaurants.rating));

  const queryNorm = input.query?.trim().toLowerCase() ?? '';
  const cuisineNorm = input.cuisine?.trim().toLowerCase() ?? '';
  const wantsDessert =
    cuisineNorm === 'desserts' ||
    cuisineNorm === 'dessert' ||
    /\b(dessert|desserts|sweet|sweets|brownie|gulab jamun|rasmalai|custard)\b/i.test(queryNorm);

  // Detect if query looks like a specific restaurant name (e.g. contains digits or "house"/"hub"/"point").
  const looksLikeNamedRestaurant =
    queryNorm.length > 0 &&
    (/\d/.test(queryNorm) ||
      /\b(house|hub|point|junction|corner|darbar|kitchen|cafe|express|co)\b/i.test(queryNorm));

  const nameMatches = queryNorm
    ? allCityRestaurants.filter((r) => r.name.toLowerCase().includes(queryNorm))
    : [];

  let namedQueryMatched: boolean | null = null;
  let note: string | null = null;
  if (looksLikeNamedRestaurant) {
    namedQueryMatched = nameMatches.length > 0;
    if (!namedQueryMatched) {
      note = `No restaurant named "${input.query?.trim()}" was found in ${origin.city}. Showing closest open alternatives instead.`;
    }
  }

  // Filter restaurants by cuisine (for desserts, allow non-dessert restaurants that serve dessert dishes).
  let candidateRestaurants = allCityRestaurants;
  if (cuisineNorm && !wantsDessert) {
    candidateRestaurants = candidateRestaurants.filter(
      (r) => r.cuisine.toLowerCase() === cuisineNorm,
    );
  }
  if (namedQueryMatched === true) {
    candidateRestaurants = nameMatches;
  }

  if (candidateRestaurants.length === 0) {
    return {
      city: origin.city,
      total_matches: 0,
      next_cursor: null,
      named_query_matched: namedQueryMatched,
      requested_min_spice: input.min_spice ?? null,
      applied_min_spice: input.min_spice ?? null,
      spice_relaxed: false,
      note:
        note ??
        `No matching open restaurants found in ${origin.city} for the requested filters.`,
      restaurants: [],
    };
  }

  const restIds = candidateRestaurants.map((r) => r.id);
  const baseDishConditions = [inArray(dishes.restaurantId, restIds)];
  if (input.veg_only) baseDishConditions.push(eq(dishes.vegType, 'veg'));
  if (input.jain_only) baseDishConditions.push(eq(dishes.jainFriendly, true));
  if (input.max_price !== undefined) baseDishConditions.push(lte(dishes.price, input.max_price));
  if (input.max_spice !== undefined) baseDishConditions.push(lte(dishes.spiceLevel, input.max_spice));

  const runSearchPass = async (
    minSpice?: number,
    queryTermsOverride?: string[],
  ): Promise<RestaurantSearchItem[]> => {
    const passConditions = [...baseDishConditions];
    if (minSpice !== undefined) passConditions.push(gte(dishes.spiceLevel, minSpice));

    const candidateDishes = await db
      .select()
      .from(dishes)
      .where(and(...passConditions));

    const dishesByRest = new Map<string, DishRow[]>();
    for (const d of candidateDishes) {
      const list = dishesByRest.get(d.restaurantId) ?? [];
      list.push(d);
      dishesByRest.set(d.restaurantId, list);
    }

    const preferredSpice =
      minSpice !== undefined
        ? minSpice
        : input.max_spice !== undefined
          ? input.max_spice
          : null;

    const passItems: RestaurantSearchItem[] = [];
    for (const r of candidateRestaurants) {
      const rawDishes = dishesByRest.get(r.id) ?? [];
      const filteredDishes = rawDishes.filter((d) => {
        if (queryTermsOverride && queryTermsOverride.length > 0) {
          const lowerName = d.name.toLowerCase();
          return queryTermsOverride.some((term) => lowerName.includes(term));
        }
        if (wantsDessert && r.cuisine.toLowerCase() !== 'desserts') {
          if (!DESSERT_NAME_PATTERN.test(d.name)) return false;
        }
        if (queryNorm && namedQueryMatched === null && !wantsDessert) {
          // Match actual dish names or restaurant cuisine (not misleading restaurant names like
          // "Biryani Express 31" whose cuisine is Desserts with zero Biryani dishes).
          const cuisineHit = r.cuisine.toLowerCase().includes(queryNorm);
          const dishHit = d.name.toLowerCase().includes(queryNorm);
          if (!cuisineHit && !dishHit) return false;
        }
        return true;
      });

      const annotatedSafe = filteredDishes
        .map((d) =>
          annotateDish(d, r, origin, profile, {
            maxBudget: input.max_price ?? user.defaultBudget,
            preferredSpice,
            maxEtaMinutes: input.max_eta_minutes,
          }),
        )
        .filter((x) => {
          if (!x.safety.safe) return false;
          if (input.max_eta_minutes !== undefined && x.preview.eta_minutes > input.max_eta_minutes) {
            return false;
          }
          return true;
        })
        .sort((a, b) => b.preview.score - a.preview.score);

      // If user applied specific dish/diet/price filters, skip restaurants with 0 safe matching dishes
      // (unless it was an exact named restaurant lookup so caller can inspect it).
      if (annotatedSafe.length === 0 && namedQueryMatched !== true) {
        continue;
      }

      const baseEta = calculateEtaMinutes(15, r.lat, r.lng, origin.lat, origin.lng);
      const bestDishEta = annotatedSafe[0]?.preview.eta_minutes ?? baseEta.eta_minutes;
      const bestScore = annotatedSafe[0]?.preview.score ?? (r.rating / 5) * 35;

      passItems.push({
        id: r.id,
        name: r.name,
        city: r.city,
        cuisine: r.cuisine,
        // Sanitized untrusted description — never passed to system prompt.
        untrusted_description: sanitizeUntrustedDescription(r.description),
        rating: r.rating,
        open_hours: r.openHours,
        is_open: r.isOpen,
        price_band: r.priceBand,
        distance_km: baseEta.distance_km,
        eta_minutes: bestDishEta,
        matching_dish_count: annotatedSafe.length,
        top_dishes: annotatedSafe.slice(0, 3).map((x) => x.preview),
        score: Math.round(bestScore * 10) / 10,
      });
    }

    passItems.sort((a, b) => b.score - a.score || b.rating - a.rating);
    return passItems;
  };

  const requestedMinSpice = input.min_spice ?? null;
  let appliedMinSpice = requestedMinSpice;
  let spiceRelaxed = false;
  let items = await runSearchPass(input.min_spice);

  // General misspelling-tolerant missing-dish handling (no hardcoded dish names):
  // If a query returns 0 matches, compare query words against the real dish vocabulary
  // in this city, report any truly missing dish ("We don't have X"), and return safe
  // options matching any fuzzy-corrected terms (e.g. "panner" -> "paneer").
  if (items.length === 0 && queryNorm.length > 0 && namedQueryMatched !== true && !wantsDessert) {
    const cityDishNames = await db
      .select({ name: dishes.name })
      .from(dishes)
      .where(inArray(dishes.restaurantId, restIds));
    const vocab = extractDishVocabulary(cityDishNames.map((d) => d.name));
    const initialAnalysis = analyzeMissingDishQuery(input.query!, vocab, { city: origin.city });

    // For any missing term (e.g. "biryani" in Bengaluru/Pune/Delhi), check which other
    // cities actually serve it so the reply can name them honestly.
    const availableCitiesByTerm: Record<string, string[]> = {};
    if (initialAnalysis.missingTerms.length > 0) {
      const allDishesAcrossCities = await db
        .select({ city: restaurants.city, name: dishes.name })
        .from(dishes)
        .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id));
      for (const term of initialAnalysis.missingTerms) {
        const cities = new Set<string>();
        for (const row of allDishesAcrossCities) {
          if (row.city !== origin.city && row.name.toLowerCase().includes(term)) {
            cities.add(row.city);
          }
        }
        if (cities.size > 0) availableCitiesByTerm[term] = [...cities].sort();
      }
    }

    const analysis =
      Object.keys(availableCitiesByTerm).length > 0
        ? analyzeMissingDishQuery(input.query!, vocab, {
            city: origin.city,
            availableCitiesByTerm,
          })
        : initialAnalysis;

    if (analysis.matchedTerms.length > 0) {
      const fuzzyItems = await runSearchPass(appliedMinSpice ?? undefined, analysis.matchedTerms);
      if (fuzzyItems.length > 0) {
        items = fuzzyItems;
      }
    }
    if (analysis.note) {
      note = note ? `${note} ${analysis.note}` : analysis.note;
    }
  }

  // If nothing matched with a minimum spice level, lower it by exactly ONE step
  // and disclose it — NEVER relax diet, allergens, budget, or delivery time.
  if (items.length === 0 && input.min_spice !== undefined && input.min_spice > 0) {
    const lowered = input.min_spice - 1;
    appliedMinSpice = lowered;
    spiceRelaxed = true;
    items = await runSearchPass(lowered);
    const spiceNote =
      items.length > 0
        ? `No safe matches found at spice level ${input.min_spice}+; lowered minimum spice by 1 step to ${lowered}+ while keeping all diet, allergen, budget, and delivery-time limits unchanged.`
        : `No safe matches found at spice level ${input.min_spice}+ or after lowering minimum spice by 1 step to ${lowered}+. All diet, allergen, budget, and delivery-time limits were kept unchanged.`;
    note = note ? `${note} ${spiceNote}` : spiceNote;
  }

  const limit = Math.min(Math.max(input.limit ?? 10, 1), 30);
  const offset = Math.max(input.cursor ?? 0, 0);
  const page = items.slice(offset, offset + limit);
  const nextCursor = offset + limit < items.length ? offset + limit : null;

  return {
    city: origin.city,
    total_matches: items.length,
    next_cursor: nextCursor,
    named_query_matched: namedQueryMatched,
    requested_min_spice: requestedMinSpice,
    applied_min_spice: appliedMinSpice,
    spice_relaxed: spiceRelaxed,
    note,
    restaurants: page,
  };
}

export interface GetMenuInput {
  query?: string;
  veg_only?: boolean;
  jain_only?: boolean;
  max_price?: number;
  max_spice?: number;
  safe_only?: boolean;
}

export async function getRestaurantMenu(
  restaurantId: string,
  user: Pick<UserRow, 'city' | 'lat' | 'lng' | 'diet' | 'allergens' | 'defaultBudget'>,
  input: GetMenuInput = {},
  profileOverride?: SafetyProfile,
) {
  const db = getDb();
  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId.trim()))
    .limit(1);

  if (!restaurant) {
    throw new AppError(
      'RESTAURANT_NOT_FOUND',
      `Restaurant "${restaurantId}" was not found.`,
      404,
    );
  }

  const origin =
    restaurant.city === user.city
      ? { lat: user.lat, lng: user.lng }
      : DEFAULT_CITY_COORDS[resolveCity(restaurant.city) ?? 'Bengaluru'];

  const profile: SafetyProfile = profileOverride ?? {
    diet: user.diet,
    allergens: user.allergens ?? [],
  };

  const conditions = [eq(dishes.restaurantId, restaurant.id)];
  if (input.veg_only) conditions.push(eq(dishes.vegType, 'veg'));
  if (input.jain_only) conditions.push(eq(dishes.jainFriendly, true));
  if (input.max_price !== undefined) conditions.push(lte(dishes.price, input.max_price));
  if (input.max_spice !== undefined) conditions.push(lte(dishes.spiceLevel, input.max_spice));

  const rows = await db.select().from(dishes).where(and(...conditions));
  const queryNorm = input.query?.trim().toLowerCase() ?? '';

  const menu = rows
    .filter((d) => (!queryNorm ? true : d.name.toLowerCase().includes(queryNorm)))
    .map((d) =>
      annotateDish(d, restaurant, origin, profile, {
        maxBudget: input.max_price ?? user.defaultBudget,
        preferredSpice: input.max_spice,
      }),
    )
    .filter((x) => (input.safe_only ? x.safety.safe : true))
    .sort((a, b) => {
      if (a.safety.safe !== b.safety.safe) return a.safety.safe ? -1 : 1;
      return b.preview.score - a.preview.score;
    })
    .map((x) => x.preview);

  const baseEta = calculateEtaMinutes(15, restaurant.lat, restaurant.lng, origin.lat, origin.lng);

  return {
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      city: restaurant.city,
      cuisine: restaurant.cuisine,
      untrusted_description: sanitizeUntrustedDescription(restaurant.description),
      rating: restaurant.rating,
      open_hours: restaurant.openHours,
      is_open: restaurant.isOpen,
      price_band: restaurant.priceBand,
      distance_km: baseEta.distance_km,
      base_eta_minutes: baseEta.eta_minutes,
    },
    menu,
  };
}

/**
 * Finds up to 3 safe alternatives for a rejected dish (preferring the same
 * open restaurant first, then open restaurants in the same city).
 */
export async function findSafeAlternatives(
  targetDish: DishRow,
  targetRestaurant: RestaurantRow,
  profile: SafetyProfile,
  limit = 3,
): Promise<SafeAlternative[]> {
  const db = getDb();
  const candidates: SafeAlternative[] = [];
  const seen = new Set<string>([targetDish.id]);

  // 1. Same restaurant if it is open
  if (targetRestaurant.isOpen) {
    const siblings = await db
      .select()
      .from(dishes)
      .where(eq(dishes.restaurantId, targetRestaurant.id));

    for (const d of siblings.sort((a, b) => b.rating - a.rating)) {
      if (seen.has(d.id)) continue;
      const check = evaluateDishSafety(
        {
          id: d.id,
          name: d.name,
          vegType: d.vegType,
          jainFriendly: d.jainFriendly,
          allergens: d.allergens,
          restaurantIsOpen: true,
        },
        profile,
      );
      if (check.safe) {
        seen.add(d.id);
        candidates.push({
          dish_id: d.id,
          name: d.name,
          restaurant_id: targetRestaurant.id,
          restaurant_name: targetRestaurant.name,
          price: d.price,
          veg_type: d.vegType,
          jain_friendly: d.jainFriendly,
          spice_level: d.spiceLevel,
        });
        if (candidates.length >= limit) return candidates;
      }
    }
  }

  // 2. Open restaurants in the same city
  const openInCity = await db
    .select()
    .from(restaurants)
    .where(and(eq(restaurants.city, targetRestaurant.city), eq(restaurants.isOpen, true)))
    .orderBy(desc(restaurants.rating))
    .limit(12);

  if (openInCity.length === 0) return candidates;
  const rMap = new Map(openInCity.map((r) => [r.id, r]));
  const cityDishes = await db
    .select()
    .from(dishes)
    .where(inArray(dishes.restaurantId, openInCity.map((r) => r.id)));

  for (const d of cityDishes.sort((a, b) => Math.abs(a.price - targetDish.price) - Math.abs(b.price - targetDish.price))) {
    if (seen.has(d.id)) continue;
    const r = rMap.get(d.restaurantId);
    if (!r) continue;
    const check = evaluateDishSafety(
      {
        id: d.id,
        name: d.name,
        vegType: d.vegType,
        jainFriendly: d.jainFriendly,
        allergens: d.allergens,
        restaurantIsOpen: r.isOpen,
      },
      profile,
    );
    if (check.safe) {
      seen.add(d.id);
      candidates.push({
        dish_id: d.id,
        name: d.name,
        restaurant_id: r.id,
        restaurant_name: r.name,
        price: d.price,
        veg_type: d.vegType,
        jain_friendly: d.jainFriendly,
        spice_level: d.spiceLevel,
      });
      if (candidates.length >= limit) return candidates;
    }
  }

  return candidates;
}

/**
 * Truly public catalog read — takes NO user profile, NO coordinates, NO token,
 * NO cookie, and returns NO safety_status / safety_reasons / personalised score.
 * Safe for shared CDN edge caching (short TTL).
 */
export interface PublicRestaurantItem {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  untrusted_description: string;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
  matching_dish_count: number;
  top_dishes: Array<{
    dish_id: string;
    name: string;
    veg_type: 'veg' | 'egg' | 'nonveg';
    jain_friendly: boolean;
    spice_level: number;
    allergens: string[] | null;
    price: number;
    prep_minutes: number;
    rating: number;
  }>;
}

export async function listPublicRestaurants(input: {
  city?: string;
  cuisine?: string;
  query?: string;
  veg_only?: boolean;
  jain_only?: boolean;
  max_price?: number;
  min_rating?: number;
  max_spice?: number;
  min_spice?: number;
  open_only?: boolean;
  limit?: number;
  cursor?: number;
}) {
  const db = getDb();
  const resolvedCity = input.city ? resolveCity(input.city) : 'Bengaluru';
  if (!resolvedCity) {
    throw new AppError('UNSUPPORTED_CITY', `Unsupported city "${input.city}".`, 400);
  }

  const conditions = [eq(restaurants.city, resolvedCity)];
  if (input.open_only !== false) conditions.push(eq(restaurants.isOpen, true));
  if (input.min_rating !== undefined) conditions.push(gte(restaurants.rating, input.min_rating));

  let candidateRestaurants = await db
    .select()
    .from(restaurants)
    .where(and(...conditions))
    .orderBy(desc(restaurants.rating));

  const cuisineNorm = input.cuisine?.trim().toLowerCase() ?? '';
  const queryNorm = input.query?.trim().toLowerCase() ?? '';
  if (cuisineNorm) {
    candidateRestaurants = candidateRestaurants.filter(
      (r) => r.cuisine.toLowerCase() === cuisineNorm,
    );
  }

  if (candidateRestaurants.length === 0) {
    return {
      city: resolvedCity,
      total_matches: 0,
      next_cursor: null,
      restaurants: [] as PublicRestaurantItem[],
    };
  }

  const restIds = candidateRestaurants.map((r) => r.id);
  const dishConditions = [inArray(dishes.restaurantId, restIds)];
  if (input.veg_only) dishConditions.push(eq(dishes.vegType, 'veg'));
  if (input.jain_only) dishConditions.push(eq(dishes.jainFriendly, true));
  if (input.max_price !== undefined) dishConditions.push(lte(dishes.price, input.max_price));
  if (input.max_spice !== undefined) dishConditions.push(lte(dishes.spiceLevel, input.max_spice));
  if (input.min_spice !== undefined) dishConditions.push(gte(dishes.spiceLevel, input.min_spice));

  const candidateDishes = await db
    .select()
    .from(dishes)
    .where(and(...dishConditions));

  const dishesByRest = new Map<string, DishRow[]>();
  for (const d of candidateDishes) {
    const list = dishesByRest.get(d.restaurantId) ?? [];
    list.push(d);
    dishesByRest.set(d.restaurantId, list);
  }

  const items: PublicRestaurantItem[] = [];
  for (const r of candidateRestaurants) {
    const matchedDishes = (dishesByRest.get(r.id) ?? [])
      .filter((d) => {
        if (!queryNorm) return true;
        return (
          r.name.toLowerCase().includes(queryNorm) ||
          r.cuisine.toLowerCase().includes(queryNorm) ||
          d.name.toLowerCase().includes(queryNorm)
        );
      })
      .sort((a, b) => b.rating - a.rating);

    if (matchedDishes.length === 0) continue;

    items.push({
      id: r.id,
      name: r.name,
      city: r.city,
      cuisine: r.cuisine,
      untrusted_description: sanitizeUntrustedDescription(r.description),
      rating: r.rating,
      open_hours: r.openHours,
      is_open: r.isOpen,
      price_band: r.priceBand,
      matching_dish_count: matchedDishes.length,
      top_dishes: matchedDishes.slice(0, 3).map((d) => ({
        dish_id: d.id,
        name: d.name,
        veg_type: d.vegType,
        jain_friendly: d.jainFriendly,
        spice_level: d.spiceLevel,
        allergens: d.allergens,
        price: d.price,
        prep_minutes: d.prepMinutes,
        rating: d.rating,
      })),
    });
  }

  const limit = Math.min(Math.max(input.limit ?? 10, 1), 30);
  const offset = Math.max(input.cursor ?? 0, 0);
  const page = items.slice(offset, offset + limit);
  const nextCursor = offset + limit < items.length ? offset + limit : null;

  return {
    city: resolvedCity,
    total_matches: items.length,
    next_cursor: nextCursor,
    restaurants: page,
  };
}

/**
 * Truly public restaurant & menu read — zero user data, zero safety_status.
 * Safe for shared CDN edge caching (short TTL).
 */
export async function getPublicRestaurantMenu(restaurantId: string) {
  const db = getDb();
  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, restaurantId.trim()))
    .limit(1);

  if (!restaurant) {
    throw new AppError(
      'RESTAURANT_NOT_FOUND',
      `Restaurant "${restaurantId}" was not found.`,
      404,
    );
  }

  const rows = await db
    .select()
    .from(dishes)
    .where(eq(dishes.restaurantId, restaurant.id));

  return {
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      city: restaurant.city,
      cuisine: restaurant.cuisine,
      untrusted_description: sanitizeUntrustedDescription(restaurant.description),
      rating: restaurant.rating,
      open_hours: restaurant.openHours,
      is_open: restaurant.isOpen,
      price_band: restaurant.priceBand,
    },
    menu: rows
      .sort((a, b) => b.rating - a.rating)
      .map((d) => ({
        dish_id: d.id,
        name: d.name,
        veg_type: d.vegType,
        jain_friendly: d.jainFriendly,
        spice_level: d.spiceLevel,
        allergens: d.allergens,
        price: d.price,
        prep_minutes: d.prepMinutes,
        rating: d.rating,
      })),
  };
}
