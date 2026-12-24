'use client';

import { useState } from 'react';

export interface SafetyPassportDish {
  dish_id: string;
  name: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[] | null;
  price: number;
  prep_minutes: number;
  eta_minutes: number;
  score?: number;
  reasons?: string[];
  safety_status: 'safe' | 'blocked';
  safety_reasons: string[];
  inferred_allergens?: string[];
  allergen_data_status?: 'verified' | 'inferred_risk' | 'unknown';
}

export function SafetyPassport({
  dish,
  restaurantOpen,
}: {
  dish: SafetyPassportDish;
  restaurantOpen: boolean;
}) {
  const [open, setOpen] = useState(false);

  const dataStatus = dish.allergen_data_status ?? (Array.isArray(dish.allergens) ? 'verified' : 'unknown');
  const statusLabel =
    dataStatus === 'verified'
      ? 'Verified structured tags'
      : dataStatus === 'inferred_risk'
        ? 'Inferred name risk detected'
        : 'Unknown / missing tags (blocked)';

  const declared = Array.isArray(dish.allergens) && dish.allergens.length > 0
    ? dish.allergens.join(', ')
    : Array.isArray(dish.allergens)
      ? 'none declared'
      : 'missing';

  const inferredOnly = (dish.inferred_allergens ?? []).filter(
    (a) => !(dish.allergens ?? []).map((x) => x.toLowerCase()).includes(a.toLowerCase()),
  );

  return (
    <div className="mt-2 font-ticket text-[10px]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--paper)] px-2 py-0.5 text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
      >
        <span>Safety Passport</span>
        {typeof dish.score === 'number' && (
          <span className="font-bold text-[var(--ink)]">· {Math.round(dish.score)}/100</span>
        )}
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="mt-1.5 space-y-1 rounded-md border border-dashed border-[var(--border)] bg-[var(--paper)] p-2.5 text-[11px] leading-relaxed">
          <div className="grid grid-cols-2 gap-x-2 gap-y-1">
            <div>
              <span className="text-[var(--ink-muted)]">Diet: </span>
              <span className="font-semibold uppercase">{dish.veg_type}</span>
            </div>
            <div>
              <span className="text-[var(--ink-muted)]">Jain: </span>
              <span className="font-semibold">{dish.jain_friendly ? 'YES' : 'NO'}</span>
            </div>
            <div>
              <span className="text-[var(--ink-muted)]">Kitchen: </span>
              <span className={restaurantOpen ? 'font-semibold text-[var(--leaf)]' : 'font-semibold text-[var(--chilli)]'}>
                {restaurantOpen ? 'OPEN' : 'CLOSED'}
              </span>
            </div>
            <div>
              <span className="text-[var(--ink-muted)]">ETA: </span>
              <span className="font-semibold">~{dish.eta_minutes}m ({dish.prep_minutes}m prep)</span>
            </div>
          </div>

          <p>
            <span className="text-[var(--ink-muted)]">Data confidence: </span>
            <span
              className={`font-semibold ${
                dataStatus === 'verified'
                  ? 'text-[var(--leaf)]'
                  : dataStatus === 'inferred_risk'
                    ? 'text-[var(--turmeric)]'
                    : 'text-[var(--chilli)]'
              }`}
            >
              {statusLabel}
            </span>
          </p>
          <p>
            <span className="text-[var(--ink-muted)]">Declared allergens: </span>
            <span>{declared}</span>
          </p>
          {inferredOnly.length > 0 && (
            <p className="text-[var(--turmeric)]">
              <span className="font-semibold">Inferred from name: </span>
              {inferredOnly.join(', ')}
            </p>
          )}
          {dish.safety_reasons.length > 0 && (
            <p className="text-[var(--chilli)]">
              <span className="font-semibold">Rejection reason: </span>
              {dish.safety_reasons.join(' ')}
            </p>
          )}
          {Array.isArray(dish.reasons) && dish.reasons.length > 0 && (
            <p>
              <span className="text-[var(--ink-muted)]">Compatibility factors: </span>
              <span>{dish.reasons.join(' · ')}</span>
            </p>
          )}
          <p className="pt-1 text-[10px] italic text-[var(--ink-muted)]">
            Automated menu-tag and dish-name check only — not a guarantee against kitchen cross-contamination.
          </p>
        </div>
      )}
    </div>
  );
}
