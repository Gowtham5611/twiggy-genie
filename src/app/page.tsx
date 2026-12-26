import { eq } from 'drizzle-orm';
import Link from 'next/link';
import { CuisinePhoto } from '@/components/CuisinePhoto';
import { HomeSearchBar } from '@/components/HomeSearchBar';
import { JudgeModeButton } from '@/components/JudgeModeButton';
import { LiveAllergenDemo } from '@/components/LiveAllergenDemo';
import { MediaBackdrop } from '@/components/MediaBackdrop';
import { Navbar } from '@/components/Navbar';
import { getDb } from '@/db';
import { dishes, restaurants } from '@/db/schema';

export const revalidate = 300;

async function getAvailableCuisines(): Promise<string[]> {
  try {
    const rows = await getDb()
      .select({ cuisine: restaurants.cuisine })
      .from(restaurants)
      .innerJoin(dishes, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));
    return [...new Set(rows.map((r) => r.cuisine).filter(Boolean))].sort();
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const availableCuisines = await getAvailableCuisines();

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--paper)]">
      <Navbar />

      {/* Full-width cinematic video hero (poster/gradient fallback when media absent) */}
      <section className="relative flex min-h-[500px] items-end overflow-hidden sm:min-h-[560px]">
        <MediaBackdrop
          name="home"
          overlayClassName="bg-gradient-to-t from-black/82 via-black/48 to-black/32"
        />

        <div className="ui-shell relative z-10 py-14 text-white sm:py-20">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-medium tracking-wide text-white/95 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Allergy, diet &amp; budget guards enforced in code
            </p>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-6xl">
              Good food, safely ordered by conversation.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/85 sm:text-lg">
              Order across 6 Indian cities from Genie or any MCP assistant. Every dish is
              checked against your diet, allergens, budget, and delivery window before you
              confirm.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/genie"
                className="rounded-lg bg-[var(--chilli)] px-6 py-3 text-base font-semibold text-white shadow-sm transition hover:opacity-92"
              >
                Order now →
              </Link>
              <JudgeModeButton className="rounded-lg border border-white/30 bg-white/12 px-5 py-3 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60" />
            </div>
            <p className="mt-3 text-xs text-white/75">
              Judge Mode creates an isolated demo account (veg, peanut-free, ₹500). Demo orders only — no payment.
            </p>
          </div>
        </div>
      </section>

      <main className="ui-shell space-y-14 py-12 sm:py-16">
        {/* Search bar */}
        <section aria-label="Search menus">
          <HomeSearchBar availableCuisines={availableCuisines} />
        </section>

        {/* Photo cuisine tiles */}
        {availableCuisines.length > 0 && (
          <section aria-label="Browse cuisines">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  Browse by cuisine
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Only cuisines with open kitchens in our dataset are shown.
                </p>
              </div>
              <Link
                href="/explore"
                className="shrink-0 text-sm font-semibold text-[var(--chilli)] hover:underline"
              >
                View all →
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {availableCuisines.map((c) => (
                <Link
                  key={c}
                  href={`/explore?cuisine=${encodeURIComponent(c)}`}
                  className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <CuisinePhoto cuisine={c} className="h-32 w-full sm:h-36">
                    <div className="absolute inset-x-3 bottom-3 z-10 flex items-end justify-between">
                      <span className="font-display text-base font-bold text-white drop-shadow-sm sm:text-lg">
                        {c}
                      </span>
                      <span className="text-xs text-white/85 transition-transform group-hover:translate-x-0.5">
                        →
                      </span>
                    </div>
                  </CuisinePhoto>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* How it works */}
        <section aria-label="How it works">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            How it works
          </h2>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Tell Genie what you want',
                body: 'Mention your craving, spice level, budget, or delivery time in English or Hinglish.',
                href: '/genie',
                cta: 'Open Genie',
              },
              {
                step: '02',
                title: 'Every dish is safety-checked',
                body: 'Diet, allergens (including name-implied risks), closed kitchens, and totals are enforced on the server.',
                href: '/explore',
                cta: 'Explore menus',
              },
              {
                step: '03',
                title: 'Approve once, track live',
                body: 'Nothing is placed without your explicit confirmation ID. Track all 5 stages with ETA on Orders.',
                href: '/orders',
                cta: 'View orders',
              },
            ].map((item) => (
              <Link
                key={item.step}
                href={item.href}
                className="ui-card flex flex-col justify-between p-6 hover:border-[var(--ink)]/35 hover:shadow-md"
              >
                <div>
                  <span className="font-ticket text-xs font-semibold tracking-widest text-[var(--chilli)]">
                    {item.step}
                  </span>
                  <h3 className="mt-2 font-display text-xl font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {item.body}
                  </p>
                </div>
                <span className="mt-5 text-sm font-semibold text-[var(--ink)]">
                  {item.cta} →
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Live safety demo */}
        <section aria-label="Interactive safety check demo">
          <LiveAllergenDemo />
        </section>
      </main>
    </div>
  );
}
