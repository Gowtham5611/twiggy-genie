'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

const DEFAULT_CUISINE_CHIPS = [
  'South Indian',
  'North Indian',
  'Chinese',
  'Biryani',
  'Street Food',
  'Healthy',
  'Seafood',
  'Desserts',
] as const;

export function HomeSearchBar({ availableCuisines }: { availableCuisines?: string[] }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const chips =
    availableCuisines && availableCuisines.length > 0
      ? availableCuisines
      : [...DEFAULT_CUISINE_CHIPS];

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/explore?query=${encodeURIComponent(q)}` : '/explore');
  }

  return (
    <div className="ticket-stamp rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-4 sm:p-5">
      <form onSubmit={submit} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search dishes, cuisines, or restaurants (e.g. Dosa, Paneer)…"
          aria-label="Search restaurants and dishes"
          className="min-w-0 flex-1 rounded-md border border-[var(--border)] bg-[var(--paper)] px-4 py-3 text-base text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink)] focus:outline-none"
        />
        <button
          type="submit"
          className="shrink-0 rounded-md bg-[var(--ink)] px-5 py-3 text-base font-semibold text-[var(--paper)] hover:opacity-90"
        >
          Search Menus
        </button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2 font-ticket text-xs">
        {chips.map((c) => (
          <Link
            key={c}
            href={`/explore?cuisine=${encodeURIComponent(c)}`}
            className="rounded-full border border-[var(--border)] bg-[var(--paper)] px-3.5 py-1.5 text-[var(--ink)] transition-colors hover:border-[var(--chilli)] hover:text-[var(--chilli)]"
          >
            {c}
          </Link>
        ))}
      </div>
    </div>
  );
}
