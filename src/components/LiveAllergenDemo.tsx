'use client';

import { useState } from 'react';
import type { Diet } from '@/db/schema';
import { evaluateDishSafety, type SafetyDish } from '@/services/safety';

const DEMO_DISHES: Array<SafetyDish & { price: number; note: string }> = [
  {
    id: 'DEMO-1',
    name: 'Bhel Puri (Regular)',
    vegType: 'veg',
    jainFriendly: false,
    allergens: ['peanut'], // Real dataset quirk: omits gluten!
    restaurantIsOpen: true,
    price: 160,
    note: 'Dataset tags only ["peanut"] — safety.ts also catches implied gluten.',
  },
  {
    id: 'DEMO-2',
    name: 'Chicken Kathi Roll',
    vegType: 'nonveg',
    jainFriendly: false,
    allergens: ['egg', 'gluten'],
    restaurantIsOpen: true,
    price: 240,
    note: 'Carries egg allergen + nonveg.',
  },
  {
    id: 'DEMO-3',
    name: 'Peanut Chikki (Regular)',
    vegType: 'veg',
    jainFriendly: true,
    allergens: ['peanut'],
    restaurantIsOpen: true,
    price: 120,
    note: 'Peanut (legume) — distinct from tree_nut.',
  },
  {
    id: 'DEMO-4',
    name: 'Prawn Curry',
    vegType: 'nonveg',
    jainFriendly: false,
    allergens: ['shellfish'],
    restaurantIsOpen: true,
    price: 380,
    note: 'Shellfish allergen.',
  },
  {
    id: 'DEMO-5',
    name: 'Idli Sambar',
    vegType: 'veg',
    jainFriendly: true,
    allergens: [],
    restaurantIsOpen: true,
    price: 145,
    note: 'Clean Jain-friendly staple.',
  },
];

const DIET_OPTIONS: Diet[] = ['veg', 'jain', 'eggetarian', 'nonveg'];
const ALLERGEN_OPTIONS = ['peanut', 'gluten', 'egg', 'shellfish', 'tree_nut'] as const;

export function LiveAllergenDemo() {
  const [diet, setDiet] = useState<Diet>('veg');
  const [allergens, setAllergens] = useState<string[]>(['peanut', 'gluten']);

  function toggleAllergen(a: string) {
    setAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  return (
    <section className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--paper-elevated)] p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[var(--border)] pb-3">
        <div>
          <p className="font-ticket text-[11px] font-bold uppercase tracking-widest text-[var(--chilli)]">
            Live Guardrail Pass Demo
          </p>
          <h2 className="font-display text-xl font-bold">
            Test the real <code>safety.ts</code> rules right here
          </h2>
        </div>
        <span className="rounded-full border border-[var(--leaf)]/40 bg-[var(--leaf)]/10 px-2.5 py-0.5 font-ticket text-[11px] text-[var(--leaf)]">
          ENFORCED IN CODE
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Demo diet">
          <span className="mr-1 font-ticket text-xs text-[var(--ink-muted)]">DIET:</span>
          {DIET_OPTIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDiet(d)}
              className={`rounded-md px-2.5 py-1 font-ticket text-xs uppercase transition-colors ${
                diet === d
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'border border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--ink)]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Demo allergens">
          <span className="mr-1 font-ticket text-xs text-[var(--ink-muted)]">BLOCK:</span>
          {ALLERGEN_OPTIONS.map((a) => {
            const active = allergens.includes(a);
            return (
              <button
                key={a}
                type="button"
                onClick={() => toggleAllergen(a)}
                className={`rounded-full px-2.5 py-1 font-ticket text-[11px] transition-colors ${
                  active
                    ? 'bg-[var(--chilli)] text-white'
                    : 'border border-[var(--border)] text-[var(--ink-muted)] hover:border-[var(--chilli)]'
                }`}
              >
                {active ? '✕ ' : '+ '}
                {a}
              </button>
            );
          })}
        </div>
      </div>

      <ul className="mt-5 space-y-2 font-ticket text-sm">
        {DEMO_DISHES.map((dish) => {
          const result = evaluateDishSafety(dish, { diet, allergens });
          return (
            <li
              key={dish.id}
              className={`animate-ticket-print flex flex-col justify-between gap-2 rounded-lg border px-3.5 py-2.5 sm:flex-row sm:items-center ${
                result.safe
                  ? 'border-[var(--leaf)]/40 bg-[var(--leaf)]/5'
                  : 'border-[var(--chilli)]/40 bg-[var(--chilli)]/5'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`font-semibold ${
                      result.safe ? 'text-[var(--ink)]' : 'line-through decoration-[var(--chilli)] decoration-2 text-[var(--ink-muted)]'
                    }`}
                  >
                    {dish.name}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">₹{dish.price}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                  {result.safe ? dish.note : result.reasons.join(' ')}
                </p>
              </div>
              <span
                className={`w-fit shrink-0 rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                  result.safe
                    ? 'bg-[var(--leaf)] text-white'
                    : 'bg-[var(--chilli)] text-white'
                }`}
              >
                {result.safe ? '✓ SAFE STAMP' : `✕ ${result.code}`}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
