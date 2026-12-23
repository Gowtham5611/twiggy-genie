import { describe, expect, it } from 'vitest';
import { MCP_TOOL_NAMES, buildTightenedProfile } from '@/mcp/tools';

describe('MCP contract helpers', () => {
  it('exposes the exact 8 required MCP tool names', () => {
    expect([...MCP_TOOL_NAMES]).toEqual([
      'search_restaurants',
      'get_menu',
      'add_to_cart',
      'view_cart',
      'preview_order',
      'place_order',
      'track_order',
      'cancel_order',
    ]);
  });

  it('tighten-only profile helper never loosens diet or removes profile allergens', () => {
    const vegWithPeanut = { diet: 'veg' as const, allergens: ['peanut'] };

    // Attempt to loosen veg -> nonveg and pass empty extra_allergens
    const loosenedAttempt = buildTightenedProfile(vegWithPeanut, [], 'nonveg');
    expect(loosenedAttempt.diet).toBe('veg');
    expect(loosenedAttempt.allergens).toContain('peanut');

    // Attempt to tighten veg -> jain and add dairy
    const tightened = buildTightenedProfile(vegWithPeanut, ['dairy'], 'jain');
    expect(tightened.diet).toBe('jain');
    expect(tightened.allergens).toContain('peanut');
    expect(tightened.extraAllergens).toContain('dairy');
  });
});
