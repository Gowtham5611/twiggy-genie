import Link from 'next/link';
import { Navbar } from '@/components/Navbar';

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto flex max-w-4xl flex-col justify-center px-6 py-16">
        <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1 font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
          <span className="h-2 w-2 rounded-full bg-[var(--leaf)]" />
          Kitchen Pass · Live on Vercel
        </div>

        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
          Twiggy Genie
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-[var(--ink-muted)]">
          Food ordering built for AI assistants over remote MCP. Every dish is checked against
          your diet, allergens, budget, and server-side safety rules before it ever hits the ticket.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/genie"
            className="rounded-md bg-[var(--ink)] px-5 py-2.5 text-sm font-semibold text-[var(--paper)] hover:opacity-90"
          >
            Open Genie Chat →
          </Link>
          <Link
            href="/signup"
            className="rounded-md border border-[var(--border)] bg-[var(--paper-elevated)] px-5 py-2.5 text-sm font-semibold hover:border-[var(--ink)]"
          >
            Create Safety Profile
          </Link>
          <Link
            href="/login"
            className="rounded-md border border-[var(--border)] px-5 py-2.5 text-sm font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            Log in
          </Link>
        </div>

        <div className="mt-10 rounded-lg border border-dashed border-[var(--border)] bg-[var(--paper-elevated)] p-6 font-ticket text-sm shadow-sm">
          <div className="mb-3 flex items-center justify-between border-b border-dashed border-[var(--border)] pb-2 text-xs uppercase tracking-wider text-[var(--ink-muted)]">
            <span>Pass #0004 · Live Services</span>
            <span className="text-[var(--leaf)]">OPEN</span>
          </div>
          <ul className="space-y-2">
            <li className="flex items-center justify-between gap-4">
              <span>Auth, Profile &amp; Eval Tokens</span>
              <span className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 text-xs text-[var(--leaf)]">
                LIVE
              </span>
            </li>
            <li className="flex items-center justify-between gap-4">
              <span>Safety, Catalog, Cart, Atomic Orders &amp; Simulator</span>
              <span className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 text-xs text-[var(--leaf)]">
                LIVE
              </span>
            </li>
            <li className="flex items-center justify-between gap-4">
              <span>/mcp (8 Streamable HTTP Tools)</span>
              <span className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 text-xs text-[var(--leaf)]">
                LIVE
              </span>
            </li>
            <li className="flex items-center justify-between gap-4">
              <span>Genie Agent &amp; Live Kitchen Ticket (/genie)</span>
              <span className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 text-xs text-[var(--leaf)]">
                LIVE
              </span>
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}
