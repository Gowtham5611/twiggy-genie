import { describe, expect, it, vi } from 'vitest';
import { parseQuickIntent, runQuickModeTurn } from '@/agent/quick-mode';
import {
  formatOrderTicketCode,
  redactConfirmationIds,
  stripDishIds,
  summarizeToolCall,
} from '@/lib/format-reply';
import { extractDishCards } from '@/lib/dish-cards';
import { buildSystemPrompt } from '@/agent/genie';

describe('Final 5 fixes before merge (failing tests first)', () => {
  it('1. prompt explicitly forbids inventing drinks or dishes not returned by tools', () => {
    const prompt = buildSystemPrompt(
      { city: 'Bengaluru', diet: 'veg', allergens: ['peanut'], defaultBudget: 500 },
      {
        extraAllergens: [],
        overrideDiet: null,
        maxBudget: null,
        maxEtaMinutes: null,
        pendingConfirmationId: null,
        pendingRequiresHighValueAck: false,
        pendingTotal: null,
        pendingCartHash: null,
        approvedConfirmationId: null,
      },
    );
    expect(prompt).toMatch(/only suggest.*dishes.*returned by.*tools/i);
    expect(prompt).toMatch(/never invent drinks/i);
  });

  it('2. extractDishCards shows zero unrelated cards when nothing matches', () => {
    const traceNoMatches = [
      {
        tool: 'search_restaurants',
        label: 'Checking open restaurants & menus',
        input: { query: 'biryani', city: 'Bengaluru' },
        output: {
          total_matches: 0,
          note: "We don't have biryani in Bengaluru, but it's available in Chennai, Hyderabad, and Mumbai.",
          restaurants: [
            {
              name: 'Unrelated Fallback',
              cuisine: 'North Indian',
              top_dishes: [
                { dish_id: 'D0010', name: 'Butter Naan', price: 60, veg_type: 'veg', spice_level: 1, safety_status: 'safe' },
              ],
            },
          ],
        },
        isError: false,
        duration_ms: 120,
      },
    ];
    expect(extractDishCards(traceNoMatches, 'veg')).toEqual([]);

    const traceMissingNamed = [
      {
        tool: 'search_restaurants',
        label: 'Checking open restaurants & menus',
        input: { query: 'Spice House 7', city: 'Bengaluru' },
        output: {
          total_matches: 2,
          named_query_matched: false,
          note: 'No restaurant named "Spice House 7" was found in Bengaluru.',
          restaurants: [
            {
              name: 'Random Cafe',
              cuisine: 'Cafe',
              top_dishes: [
                { dish_id: 'D0099', name: 'Cold Coffee', price: 140, veg_type: 'veg', spice_level: 0, safety_status: 'safe' },
              ],
            },
          ],
        },
        isError: false,
        duration_ms: 90,
      },
    ];
    expect(extractDishCards(traceMissingNamed, 'veg')).toEqual([]);
  });

  it('3. veg/jain user never sees egg or nonveg cards, including in Quick Mode', async () => {
    const mixedTrace = [
      {
        tool: 'search_restaurants',
        label: 'Checking open restaurants & menus',
        input: { city: 'Bengaluru' },
        output: {
          total_matches: 1,
          restaurants: [
            {
              name: 'Mixed Kitchen',
              cuisine: 'Indian',
              top_dishes: [
                { dish_id: 'D0001', name: 'Egg Roll', price: 120, veg_type: 'egg', spice_level: 2, safety_status: 'safe' },
                { dish_id: 'D0002', name: 'Chicken Tikka', price: 240, veg_type: 'nonveg', spice_level: 3, safety_status: 'safe' },
                { dish_id: 'D0003', name: 'Dal Tadka', price: 180, veg_type: 'veg', jain_friendly: false, spice_level: 2, safety_status: 'safe' },
                { dish_id: 'D0004', name: 'Jain Khichdi', price: 170, veg_type: 'veg', jain_friendly: true, spice_level: 1, safety_status: 'safe' },
              ],
            },
          ],
        },
        isError: false,
        duration_ms: 80,
      },
    ];

    expect(extractDishCards(mixedTrace, 'veg').map((d) => d.name)).toEqual([
      'Dal Tadka',
      'Jain Khichdi',
    ]);
    expect(extractDishCards(mixedTrace, 'jain').map((d) => d.name)).toEqual([
      'Jain Khichdi',
    ]);

    const callTool = vi.fn().mockResolvedValue({
      isError: false,
      output: {
        total_matches: 1,
        restaurants: mixedTrace[0]!.output.restaurants,
      },
    });
    const quick = await runQuickModeTurn({
      callTool,
      user: { city: 'Bengaluru', diet: 'veg', allergens: [], defaultBudget: 500 },
      restrictions: {
        extraAllergens: [],
        overrideDiet: null,
        maxBudget: null,
        maxEtaMinutes: null,
        pendingConfirmationId: null,
        pendingRequiresHighValueAck: false,
        pendingTotal: null,
        pendingCartHash: null,
        approvedConfirmationId: null,
      },
      message: 'something spicy under 300',
    });
    expect(quick.reply).not.toMatch(/Egg Roll/i);
    expect(quick.reply).not.toMatch(/Chicken Tikka/i);
    expect(quick.reply).toMatch(/Dal Tadka|Jain Khichdi/i);
  });

  it('4. redacts confirmation IDs and produces human-readable tool summaries without raw JSON', () => {
    const rawPreviewOutput = {
      confirmation_id: 'cfm_abc123SECRET999',
      total: 420,
      eta_minutes: 28,
      cart: { total: 420, items: [{ name: 'Dal Tadka', quantity: 2 }], restaurant: { eta_minutes: 28 } },
    };

    const redacted = redactConfirmationIds(rawPreviewOutput) as Record<string, unknown>;
    expect(JSON.stringify(redacted)).not.toContain('cfm_abc123SECRET999');
    expect(redacted.confirmation_id).toBe('[hidden confirmation]');

    expect(stripDishIds('Use cfm_abc123SECRET999 to confirm D0012')).not.toContain('cfm_');
    expect(stripDishIds('Use cfm_abc123SECRET999 to confirm D0012')).not.toContain('D0012');

    const summary = summarizeToolCall('preview_order', {}, rawPreviewOutput, false);
    expect(summary).toMatch(/420/);
    expect(summary).not.toContain('cfm_');
    expect(summary).not.toContain('{');
    expect(formatOrderTicketCode('abcdef123456')).toBe('#ABCDEF');
  });

  it('5. standalone "hi" greeting gets an instant reply without searching restaurants', async () => {
    expect(parseQuickIntent('hi').kind).toBe('greeting');
    expect(parseQuickIntent('Hello!').kind).toBe('greeting');
    expect(parseQuickIntent('namaste').kind).toBe('greeting');

    const callTool = vi.fn();
    const res = await runQuickModeTurn({
      callTool,
      user: { city: 'Bengaluru', diet: 'veg', allergens: ['peanut'], defaultBudget: 500 },
      restrictions: {
        extraAllergens: [],
        overrideDiet: null,
        maxBudget: null,
        maxEtaMinutes: null,
        pendingConfirmationId: null,
        pendingRequiresHighValueAck: false,
        pendingTotal: null,
        pendingCartHash: null,
        approvedConfirmationId: null,
      },
      message: 'hi',
    });
    expect(callTool).not.toHaveBeenCalled();
    expect(res.reply.length).toBeGreaterThan(15);
    expect(res.reply).toMatch(/Bengaluru/i);
  });
});
