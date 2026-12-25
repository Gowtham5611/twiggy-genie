import { describe, expect, it, vi } from 'vitest';
import {
  findDishInToolHistory,
  parseQuickIntent,
  runQuickModeTurn,
} from '@/agent/quick-mode';

const EMPTY_RESTRICTIONS = {
  extraAllergens: [],
  overrideDiet: null,
  maxBudget: null,
  maxEtaMinutes: null,
  pendingConfirmationId: null,
  pendingRequiresHighValueAck: false,
  pendingTotal: null,
  pendingCartHash: null,
  approvedConfirmationId: null,
};

const HISTORY_WITH_KADAI = [
  {
    tool: 'search_restaurants',
    label: 'Checking open restaurants & menus',
    input: { query: 'paneer', city: 'Bengaluru' },
    output: {
      total_matches: 1,
      restaurants: [
        {
          id: 'R010',
          name: 'Spice House',
          cuisine: 'North Indian',
          top_dishes: [
            {
              dish_id: 'D0601',
              name: 'Kadai Paneer',
              price: 260,
              veg_type: 'veg',
              spice_level: 3,
              safety_status: 'safe',
            },
            {
              dish_id: 'D0602',
              name: 'Chicken Curry',
              price: 310,
              veg_type: 'nonveg',
              spice_level: 3,
              safety_status: 'safe',
            },
          ],
        },
      ],
    },
    isError: false,
    duration_ms: 100,
  },
];

describe('Structured dish card tap & typed Quick Mode add', () => {
  it('1. parses typed "add <dish name>" cleanly as add_dish intent (not restaurant search)', () => {
    const parsed = parseQuickIntent('add Kadai Paneer');
    expect(parsed.kind).toBe('add_dish');
    expect(parsed.dishName).toBe('Kadai Paneer');

    const withPreview = parseQuickIntent('Add Kadai Paneer and preview my order');
    expect(withPreview.kind).toBe('add_dish');
    expect(withPreview.dishName).toBe('Kadai Paneer');

    // Existing intents must remain unchanged
    expect(parseQuickIntent('ok order it').kind).toBe('order_last');
    expect(parseQuickIntent('make it two').kind).toBe('make_it_two');
  });

  it('2. matches typed "add <dish name>" ONLY against dishes returned by tools (and respects veg diet)', () => {
    expect(findDishInToolHistory('Kadai Paneer', HISTORY_WITH_KADAI, 'veg')?.dish_id).toBe('D0601');
    // Non-veg dish is blocked for veg user
    expect(findDishInToolHistory('Chicken Curry', HISTORY_WITH_KADAI, 'veg')).toBeNull();
    // Unreturned / invented dish is NEVER matched
    expect(findDishInToolHistory('Mango Lassi', HISTORY_WITH_KADAI, 'veg')).toBeNull();
  });

  it('3. typed "add Kadai Paneer" in Quick Mode calls add_to_cart then preview_order (never search_restaurants)', async () => {
    const callTool = vi.fn().mockImplementation(async (name: string) => {
      if (name === 'add_to_cart') {
        return {
          isError: false,
          output: {
            cart: {
              restaurant: { name: 'Spice House', eta_minutes: 25 },
              items: [{ dish_id: 'D0601', name: 'Kadai Paneer', quantity: 1 }],
              total: 290,
            },
          },
        };
      }
      if (name === 'preview_order') {
        return {
          isError: false,
          output: {
            confirmation_id: 'cfm_test123',
            cart: {
              restaurant: { name: 'Spice House', eta_minutes: 25 },
              items: [{ dish_id: 'D0601', name: 'Kadai Paneer', quantity: 1 }],
              total: 290,
            },
          },
        };
      }
      return { isError: true, output: { message: 'unexpected call' } };
    });

    const res = await runQuickModeTurn({
      callTool,
      user: { city: 'Bengaluru', diet: 'veg', allergens: [], defaultBudget: 500 },
      restrictions: EMPTY_RESTRICTIONS,
      message: 'add Kadai Paneer',
      historyToolTrace: HISTORY_WITH_KADAI,
    });

    expect(callTool.mock.calls.map((c) => c[0])).toEqual(['add_to_cart', 'preview_order']);
    expect(callTool.mock.calls[0]?.[1]).toEqual({ dish_id: 'D0601', quantity: 1 });
    expect(res.reply).toMatch(/Kadai Paneer/);
    expect(res.reply).not.toContain('D0601');
    expect(res.reply).not.toContain('cfm_');
  });

  it('4. returns clear message when add_to_cart hits DIFFERENT_RESTAURANT', async () => {
    const callTool = vi.fn().mockResolvedValue({
      isError: true,
      output: {
        code: 'DIFFERENT_RESTAURANT',
        message: 'Your cart already has items from another restaurant (R002). Pass replace_cart: true to start a new cart from Spice House.',
      },
    });

    const res = await runQuickModeTurn({
      callTool,
      user: { city: 'Bengaluru', diet: 'veg', allergens: [], defaultBudget: 500 },
      restrictions: EMPTY_RESTRICTIONS,
      message: 'add Kadai Paneer',
      historyToolTrace: HISTORY_WITH_KADAI,
    });

    expect(callTool).toHaveBeenCalledTimes(1);
    expect(res.reply).toMatch(/different restaurant|another restaurant/i);
    expect(res.reply).toMatch(/Start a new cart/i);
    expect(res.reply).not.toContain('R002');
    expect(res.reply).not.toContain('D0601');
  });

  it('5. typed "add Mango Lassi" (not returned by tools) does NOT call add_to_cart or search as restaurant', async () => {
    const callTool = vi.fn();
    const res = await runQuickModeTurn({
      callTool,
      user: { city: 'Bengaluru', diet: 'veg', allergens: [], defaultBudget: 500 },
      restrictions: EMPTY_RESTRICTIONS,
      message: 'add Mango Lassi',
      historyToolTrace: HISTORY_WITH_KADAI,
    });

    expect(callTool).not.toHaveBeenCalled();
    expect(res.reply).toMatch(/not in the dishes shown|search first|returned by tools/i);
  });
});
