import Link from 'next/link';
import { Hero3D } from '@/components/Hero3D';
import { HomeSearchBar } from '@/components/HomeSearchBar';
import { JudgeModeButton } from '@/components/JudgeModeButton';
import { LiveAllergenDemo } from '@/components/LiveAllergenDemo';
import { Navbar } from '@/components/Navbar';

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1 font-ticket text-[10px] uppercase tracking-wider text-[var(--leaf)] sm:text-[11px] sm:tracking-widest">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--leaf)]" />
              <span>The Kitchen Pass · MCP + Safety</span>
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
              Twiggy Genie
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[var(--ink-muted)] sm:text-lg">
              Order food across 6 cities from any AI assistant over MCP — or right here in Genie.
              Every dish is stamped by server code for diet, allergens, name-implied risks, budget,
              and prompt-injection resistance before it ever hits your kitchen ticket.
            </p>

            <div className="mt-7 flex flex-wrap items-start gap-3">
              <JudgeModeButton />
              <Link
                href="/genie"
                className="rounded-md bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-[var(--paper)] hover:opacity-90"
              >
                Open Genie Chat →
              </Link>
              <Link
                href="/explore"
                className="rounded-md border border-[var(--border)] bg-[var(--paper-elevated)] px-5 py-2.5 text-sm font-semibold hover:border-[var(--ink)]"
              >
                Explore Menus
              </Link>
            </div>
            <p className="mt-3 font-ticket text-[11px] text-[var(--ink-muted)]">
              Judge Mode creates a fresh isolated demo account (veg · peanut-free · ₹500). Demo orders only — no payment.
            </p>
          </div>

          <div className="lg:col-span-5">
            <Hero3D />
          </div>
        </div>

        <div className="mt-8">
          <HomeSearchBar />
        </div>

        <div className="mt-10">
          <LiveAllergenDemo />
        </div>

        <div className="kp-tilt-stage mt-10 grid gap-4 sm:grid-cols-3">
          <Link
            href="/genie"
            className="kp-card-3d ticket-stamp rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5"
          >
            <p className="font-ticket text-xs uppercase text-[var(--leaf)]">01 · Streaming Agent</p>
            <h3 className="mt-1 font-display text-lg font-bold">Same /mcp tools</h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Expandable kitchen tool trace, sticky session guards, press-and-hold order stamp.
            </p>
          </Link>
          <Link
            href="/orders"
            className="kp-card-3d ticket-stamp rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5"
          >
            <p className="font-ticket text-xs uppercase text-[var(--turmeric)]">02 · Live Pass</p>
            <h3 className="mt-1 font-display text-lg font-bold">5-State SSE Tracker</h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Watch your ticket move from PLACED to DELIVERED — zero background cron workers.
            </p>
          </Link>
          <Link
            href="/connect"
            className="kp-card-3d ticket-stamp rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] p-5"
          >
            <p className="font-ticket text-xs uppercase text-[var(--chilli)]">03 · Remote MCP</p>
            <h3 className="mt-1 font-display text-lg font-bold">1-Click Test Token</h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Copy-paste configs for MCP Inspector, Cursor, and Claude Desktop.
            </p>
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 font-ticket text-xs text-[var(--ink-muted)]">
          <Link href="/group" className="underline hover:text-[var(--ink)]">
            Group Orders
          </Link>
          <span>·</span>
          <Link href="/evals" className="underline hover:text-[var(--ink)]">
            Eval Dashboard
          </Link>
          <span>·</span>
          <Link href="/connect" className="underline hover:text-[var(--ink)]">
            Connect MCP Client
          </Link>
        </div>
      </main>
    </div>
  );
}
