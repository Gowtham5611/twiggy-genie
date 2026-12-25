import { eq } from 'drizzle-orm';
import Link from 'next/link';
import { Hero3D } from '@/components/Hero3D';
import { HomeSearchBar } from '@/components/HomeSearchBar';
import { HomeStreetScene } from '@/components/scenes/HomeStreetScene';
import { JudgeModeButton } from '@/components/JudgeModeButton';
import { LiveAllergenDemo } from '@/components/LiveAllergenDemo';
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
    <div className="relative min-h-screen overflow-x-hidden">
      <HomeStreetScene />
      <Navbar />
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="kp-panel-strong grid items-center gap-10 rounded-3xl border border-[var(--border)] p-6 shadow-md sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--paper-elevated)]/90 px-3.5 py-1.5 font-ticket text-xs uppercase tracking-wider text-[var(--leaf)]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--leaf)]" />
              <span>Your safe food assistant</span>
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
              Twiggy Genie
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
              Order food across 6 cities just by chatting. Every dish is checked against your
              diet, allergies, budget, and delivery time before it ever lands on your kitchen
              ticket — nothing gets placed until you approve it.
            </p>

            <div className="mt-7 flex flex-wrap items-start gap-3">
              <JudgeModeButton />
              <Link
                href="/genie"
                className="rounded-md bg-[var(--ink)] px-5 py-3 text-base font-semibold text-[var(--paper)] hover:opacity-90"
              >
                Open Genie Chat →
              </Link>
              <Link
                href="/explore"
                className="rounded-md border border-[var(--border)] bg-[var(--paper-elevated)]/90 px-5 py-3 text-base font-semibold hover:border-[var(--ink)]"
              >
                Explore Menus
              </Link>
            </div>
            <p className="mt-3 text-sm text-[var(--ink-muted)]">
              Judge Mode creates a fresh demo account (veg, peanut-free, ₹500). Demo orders only — no payment.
            </p>
          </div>

          <div className="lg:col-span-5">
            <Hero3D />
          </div>
        </div>

        <div className="kp-panel mt-24 rounded-2xl border border-[var(--border)] p-4 shadow-sm sm:mt-32">
          <HomeSearchBar availableCuisines={availableCuisines} />
        </div>

        <div className="kp-panel mt-10 rounded-2xl border border-[var(--border)] p-2 shadow-sm">
          <LiveAllergenDemo />
        </div>

        <div className="kp-tilt-stage mt-10 grid gap-4 sm:grid-cols-3">
          <Link
            href="/genie"
            className="kp-card-3d kp-panel-strong ticket-stamp rounded-xl border border-[var(--border)] p-5"
          >
            <p className="font-ticket text-xs uppercase text-[var(--leaf)]">01 · Chat to Order</p>
            <h3 className="mt-1 font-display text-xl font-bold">Clear Safety Checks</h3>
            <p className="mt-1.5 text-base text-[var(--ink-muted)]">
              See every step in plain English, keep allergy guards locked in, and stamp your order to confirm.
            </p>
          </Link>
          <Link
            href="/orders"
            className="kp-card-3d kp-panel-strong ticket-stamp rounded-xl border border-[var(--border)] p-5"
          >
            <p className="font-ticket text-xs uppercase text-[var(--turmeric)]">02 · Follow Along</p>
            <h3 className="mt-1 font-display text-xl font-bold">Live Kitchen Progress</h3>
            <p className="mt-1.5 text-base text-[var(--ink-muted)]">
              Watch your ticket move from Placed to Delivered with an estimated arrival time.
            </p>
          </Link>
          <Link
            href="/connect"
            className="kp-card-3d kp-panel-strong ticket-stamp rounded-xl border border-[var(--border)] p-5"
          >
            <p className="font-ticket text-xs uppercase text-[var(--chilli)]">03 · Use Anywhere</p>
            <h3 className="mt-1 font-display text-xl font-bold">Connect Your Assistant</h3>
            <p className="mt-1.5 text-base text-[var(--ink-muted)]">
              Grab a test token and paste setup configs for Cursor, Claude Desktop, or MCP Inspector.
            </p>
          </Link>
        </div>

        <div className="kp-panel mt-6 inline-flex flex-wrap gap-3 rounded-xl border border-[var(--border)] px-4 py-2 text-sm text-[var(--ink-muted)]">
          <Link href="/group" className="underline hover:text-[var(--ink)]">
            Group Orders
          </Link>
          <span>·</span>
          <Link href="/evals" className="underline hover:text-[var(--ink)]">
            Test Results
          </Link>
          <span>·</span>
          <Link href="/connect" className="underline hover:text-[var(--ink)]">
            Connect Assistant
          </Link>
        </div>
      </main>
    </div>
  );
}
