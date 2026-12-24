/**
 * Canonical minimum spice level (0..5 scale) applied in code when a user asks
 * for "spicy" food. If a search yields zero safe matches at this level, search
 * lowers it by exactly one step and discloses the change to the user.
 */
export const DEFAULT_SPICY_MIN_LEVEL = 3;

export interface RankCandidate {
  rating: number;
  etaMinutes: number;
  price: number;
  spiceLevel: number;
  pastOrderCount?: number;
}

export interface RankPreferences {
  maxBudget?: number | null;
  preferredSpice?: number | null; // 0..5
  maxEtaMinutes?: number | null;
}

export interface RankScore {
  score: number;
  reasons: string[];
}

/**
 * Plain, explainable deterministic scoring function (0..100 scale).
 * Code filters and ranks; the LLM only explains the result.
 */
export function scoreCandidate(
  candidate: RankCandidate,
  prefs: RankPreferences = {},
): RankScore {
  let score = 0;
  const reasons: string[] = [];

  // 1. Rating (0..35 pts)
  const ratingPts = Math.max(0, Math.min(35, (candidate.rating / 5) * 35));
  score += ratingPts;
  if (candidate.rating >= 4.4) {
    reasons.push(`high rating (${candidate.rating.toFixed(1)})`);
  }

  // 2. ETA speed (0..25 pts)
  const etaPts = Math.max(0, 25 - Math.max(0, candidate.etaMinutes - 15) * 0.5);
  score += etaPts;
  if (prefs.maxEtaMinutes && candidate.etaMinutes <= prefs.maxEtaMinutes) {
    reasons.push(`arrives in ${candidate.etaMinutes} min`);
  }

  // 3. Budget fit (0..20 pts)
  if (prefs.maxBudget && prefs.maxBudget > 0) {
    if (candidate.price <= prefs.maxBudget) {
      const ratio = candidate.price / prefs.maxBudget;
      // Reward well-within-budget options slightly without punishing quality
      score += 12 + (1 - Math.abs(ratio - 0.75)) * 8;
      reasons.push(`fits under ₹${prefs.maxBudget}`);
    } else {
      score += 0;
    }
  } else {
    score += 12;
  }

  // 4. Spice match (0..10 pts)
  if (prefs.preferredSpice !== null && prefs.preferredSpice !== undefined) {
    const diff = Math.abs(candidate.spiceLevel - prefs.preferredSpice);
    score += Math.max(0, 10 - diff * 2.5);
    if (diff <= 1) {
      reasons.push(`spice level ${candidate.spiceLevel}/5 matches preference`);
    }
  } else {
    score += 5;
  }

  // 5. Past order familiarity (0..10 pts)
  const pastCount = candidate.pastOrderCount ?? 0;
  if (pastCount > 0) {
    score += Math.min(10, pastCount * 3);
    reasons.push(`ordered ${pastCount}x before`);
  }

  return {
    score: Math.round(score * 10) / 10,
    reasons,
  };
}
