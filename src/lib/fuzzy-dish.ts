/**
 * General misspelling-tolerant dish vocabulary matcher (zero hardcoded dish names).
 * Splits a user query into meaningful food words, matches each against real dish
 * words from the database using bounded Levenshtein edit distance, and reports
 * any truly missing words plus an honest user-facing note.
 */

const FILLER_WORDS = new Set([
  'hi',
  'hey',
  'hello',
  'pls',
  'please',
  'give',
  'get',
  'show',
  'find',
  'order',
  'want',
  'need',
  'some',
  'something',
  'anything',
  'with',
  'and',
  'the',
  'for',
  'me',
  'my',
  'veg',
  'vegetarian',
  'jain',
  'nonveg',
  'spicy',
  'mild',
  'food',
  'dish',
  'dishes',
  'menu',
  'options',
  'option',
]);

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]!;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j]!;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j]! + 1, dp[j - 1]! + 1, prev + cost);
      prev = tmp;
    }
  }
  return dp[n]!;
}

export interface MissingDishAnalysis {
  matchedTerms: string[];
  missingTerms: string[];
  note: string | null;
}

export function extractDishVocabulary(dishNames: string[]): string[] {
  const words = new Set<string>();
  for (const name of dishNames) {
    for (const tok of name.toLowerCase().split(/[^a-z]+/)) {
      if (tok.length >= 3 && !FILLER_WORDS.has(tok)) {
        words.add(tok);
      }
    }
  }
  return [...words];
}

function formatCityList(cities: string[]): string {
  if (cities.length <= 1) return cities[0] ?? '';
  if (cities.length === 2) return `${cities[0]} and ${cities[1]}`;
  return `${cities.slice(0, -1).join(', ')}, and ${cities[cities.length - 1]}`;
}

export function analyzeMissingDishQuery(
  rawQuery: string,
  vocabulary: string[],
  options?: {
    city?: string;
    availableCitiesByTerm?: Record<string, string[]>;
  },
): MissingDishAnalysis {
  const tokens = rawQuery
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((t) => t.length >= 3 && !FILLER_WORDS.has(t));

  if (tokens.length === 0) {
    return { matchedTerms: [], missingTerms: [], note: null };
  }

  const vocabSet = new Set(vocabulary.map((w) => w.toLowerCase()));
  const matchedTerms: string[] = [];
  const missingTerms: string[] = [];

  for (const tok of [...new Set(tokens)]) {
    if (vocabSet.has(tok)) {
      matchedTerms.push(tok);
      continue;
    }
    // Bounded fuzzy match: edit distance 1 for short words (<=4), 2 for longer words (>=5).
    const maxDist = tok.length >= 5 ? 2 : 1;
    let bestWord: string | null = null;
    let bestDist = maxDist + 1;
    for (const candidate of vocabSet) {
      if (candidate[0] !== tok[0] && Math.abs(candidate.length - tok.length) > 1) continue;
      const dist = levenshtein(tok, candidate);
      if (dist < bestDist) {
        bestDist = dist;
        bestWord = candidate;
      }
    }
    if (bestWord) {
      if (!matchedTerms.includes(bestWord)) matchedTerms.push(bestWord);
    } else {
      missingTerms.push(tok);
    }
  }

  if (missingTerms.length === 0) {
    return { matchedTerms, missingTerms, note: null };
  }

  const missingLabel = missingTerms.join(' ');
  const citySuffix = options?.city ? ` in ${options.city}` : '';
  const availableCities = [
    ...new Set(
      missingTerms.flatMap((t) => options?.availableCitiesByTerm?.[t] ?? []),
    ),
  ]
    .filter((c) => c !== options?.city)
    .sort();

  let note: string;
  if (matchedTerms.length > 0) {
    note =
      availableCities.length > 0
        ? `We don't have ${missingLabel}${citySuffix} (it's available in ${formatCityList(availableCities)}). Showing safe ${matchedTerms.join(' ')} options instead.`
        : `We don't have ${missingLabel}${citySuffix}. Showing safe ${matchedTerms.join(' ')} options instead.`;
  } else if (availableCities.length > 0) {
    note = `We don't have ${missingLabel}${citySuffix}, but it's available in ${formatCityList(availableCities)}.`;
  } else {
    note = `We don't have ${missingLabel}${citySuffix}.`;
  }

  return { matchedTerms, missingTerms, note };
}
