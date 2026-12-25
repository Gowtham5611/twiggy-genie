export interface DishCardCandidate {
  dish_id: string;
  name: string;
  price: number;
  veg_type: string;
  jain_friendly?: boolean;
  spice_level: number;
  safety_status: string;
  cuisine?: string;
}

export interface ToolTraceLike {
  tool: string;
  label: string;
  input: Record<string, unknown>;
  output: unknown;
  isError: boolean;
  duration_ms: number;
}

function isAllowedForDiet(dish: Record<string, any>, diet?: string | null): boolean {
  const d = (diet ?? '').toLowerCase();
  const vegType = String(dish.veg_type ?? '').toLowerCase();
  if (d === 'jain') {
    return vegType === 'veg' && dish.jain_friendly === true;
  }
  if (d === 'veg') {
    return vegType === 'veg';
  }
  if (d === 'eggetarian') {
    return vegType === 'veg' || vegType === 'egg';
  }
  return true;
}

/**
 * Extracts tappable dish cards strictly from valid, matching tool outputs.
 * - Never returns unrelated cards when total_matches === 0, named_query_matched === false,
 *   or a dish is missing without safe fuzzy alternatives.
 * - Always filters cards against the user's effective diet (veg/jain never see egg/nonveg).
 */
export function extractDishCards(
  trace?: ToolTraceLike[] | null,
  effectiveDiet?: string | null,
): DishCardCandidate[] {
  if (!trace || trace.length === 0) return [];
  const seen = new Set<string>();
  const cards: DishCardCandidate[] = [];

  for (const t of trace) {
    if (t.isError) continue;
    const out = t.output as Record<string, any> | null;
    if (!out) continue;

    if (t.tool === 'search_restaurants' && Array.isArray(out.restaurants)) {
      if (out.total_matches === 0) continue;
      if (out.named_query_matched === false) continue;
      const noteStr = typeof out.note === 'string' ? out.note : '';
      if (
        noteStr &&
        /we don't have|not available|no matching/i.test(noteStr) &&
        !/showing safe .* options instead/i.test(noteStr)
      ) {
        continue;
      }

      for (const r of out.restaurants.slice(0, 3)) {
        for (const d of (r.top_dishes ?? []) as Array<Record<string, any>>) {
          if (!d?.dish_id || seen.has(d.dish_id)) continue;
          if (!isAllowedForDiet(d, effectiveDiet)) continue;
          seen.add(d.dish_id);
          cards.push({
            dish_id: String(d.dish_id),
            name: String(d.name ?? ''),
            price: Number(d.price ?? 0),
            veg_type: String(d.veg_type ?? 'veg'),
            jain_friendly: typeof d.jain_friendly === 'boolean' ? d.jain_friendly : undefined,
            spice_level: Number(d.spice_level ?? 0),
            safety_status: String(d.safety_status ?? 'safe'),
            cuisine: typeof r.cuisine === 'string' ? r.cuisine : undefined,
          });
          if (cards.length >= 4) return cards;
        }
      }
    } else if (t.tool === 'get_menu' && Array.isArray(out.menu)) {
      for (const d of out.menu as Array<Record<string, any>>) {
        if (!d?.dish_id || seen.has(d.dish_id)) continue;
        if (!isAllowedForDiet(d, effectiveDiet)) continue;
        seen.add(d.dish_id);
        cards.push({
          dish_id: String(d.dish_id),
          name: String(d.name ?? ''),
          price: Number(d.price ?? 0),
          veg_type: String(d.veg_type ?? 'veg'),
          jain_friendly: typeof d.jain_friendly === 'boolean' ? d.jain_friendly : undefined,
          spice_level: Number(d.spice_level ?? 0),
          safety_status: String(d.safety_status ?? 'safe'),
          cuisine: typeof out.restaurant?.cuisine === 'string' ? out.restaurant.cuisine : undefined,
        });
        if (cards.length >= 4) return cards;
      }
    }
  }
  return cards;
}
