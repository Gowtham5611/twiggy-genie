import Link from 'next/link';
import { LiveAllergenDemo } from '@/components/LiveAllergenDemo';
import { Navbar } from '@/components/Navbar';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1 font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
          <span className="h-2 w-2 rounded-full bg-[var(--leaf)]" />
          The Kitchen Pass · Remote MCP + Safety Engine
        </div>

        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
          Twiggy Genie
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-[var(--ink-muted)]">
          Order food across 6 cities from any AI assistant over MCP — or right here in Genie.
          Every dish is stamped by server code for diet, allergens, name-implied risks, budget,
          and prompt-injection resistance before it ever hits your kitchen ticket.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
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
          <Link
            href="/connect"
            className="rounded-md border border-[var(--border)] px-5 py-2.5 text-sm font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            Connect MCP Client
          </Link>
          <Link
            href="/evals"
            className="rounded-md border border-[var(--border)] px-5 py-2.5 text-sm font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            View Evals
          </Link>
        </div>

        <div className="mt-10">
          <LiveAllergenDemo />
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <Link
            href="/genie"
            className="ticket-stamp rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4 transition-colors hover:border-[var(--ink)]"
          >
            <p className="font-ticket text-xs uppercase text-[var(--leaf)]">01 · Streaming Agent</p>
            <h3 className="mt-1 font-display text-lg font-bold">Same /mcp tools</h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Expandable kitchen tool trace, sticky session guards, press-and-hold order stamp.
            </p>
          </Link>
          <Link
            href="/orders"
            className="ticket-stamp rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4 transition-colors hover:border-[var(--ink)]"
          >
            <p className="font-ticket text-xs uppercase text-[var(--turmeric)]">02 · Live Pass</p>
            <h3 className="mt-1 font-display text-lg font-bold">5-State SSE Tracker</h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Watch your ticket move from PLACED to DELIVERED — zero background cron workers.
            </p>
          </Link>
          <Link
            href="/connect"
            className="ticket-stamp rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4 transition-colors hover:border-[var(--ink)]"
          >
            <p className="font-ticket text-xs uppercase text-[var(--chilli)]">03 · Remote MCP</p>
            <h3 className="mt-1 font-display text-lg font-bold">1-Click Test Token</h3>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Copy-paste configs for MCP Inspector, Cursor, and Claude Desktop.
            </p>
          </Link>
        </div>
      </main>
    </div>
  );
}
