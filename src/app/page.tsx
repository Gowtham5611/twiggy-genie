export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <div className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1 font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
        <span className="h-2 w-2 rounded-full bg-[var(--leaf)]" />
        Kitchen Pass · Phase 1 Live
      </div>

      <h1 className="font-display text-4xl font-bold tracking-tight sm:text-6xl">
        Twiggy Genie
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-[var(--ink-muted)]">
        Food ordering built for AI assistants over remote MCP. Every dish is checked against
        your diet, allergens, budget, and server-side safety rules before it ever hits the ticket.
      </p>

      <div className="mt-10 rounded-lg border border-dashed border-[var(--border)] bg-[var(--paper-elevated)] p-6 font-ticket text-sm shadow-sm">
        <div className="mb-3 flex items-center justify-between border-b border-dashed border-[var(--border)] pb-2 text-xs uppercase tracking-wider text-[var(--ink-muted)]">
          <span>Pass #0001 · Day-1 Status</span>
          <span className="text-[var(--leaf)]">OPEN</span>
        </div>
        <ul className="space-y-2">
          <li className="flex items-center justify-between gap-4">
            <span>GET /api/health</span>
            <span className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 text-xs text-[var(--leaf)]">
              LIVE
            </span>
          </li>
          <li className="flex items-center justify-between gap-4">
            <span>POST /api/eval/token</span>
            <span className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 text-xs text-[var(--leaf)]">
              LIVE
            </span>
          </li>
          <li className="flex items-center justify-between gap-4">
            <span>/api/auth/* (signup, login, logout, me)</span>
            <span className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 text-xs text-[var(--leaf)]">
              LIVE
            </span>
          </li>
          <li className="flex items-center justify-between gap-4 text-[var(--ink-muted)]">
            <span>Safety, Cart, Orders &amp; Simulator</span>
            <span className="rounded bg-[var(--turmeric)]/15 px-2 py-0.5 text-xs text-[var(--turmeric)]">
              PHASE 2
            </span>
          </li>
          <li className="flex items-center justify-between gap-4 text-[var(--ink-muted)]">
            <span>/mcp (8 Streamable HTTP Tools)</span>
            <span className="rounded bg-[var(--turmeric)]/15 px-2 py-0.5 text-xs text-[var(--turmeric)]">
              PHASE 3
            </span>
          </li>
          <li className="flex items-center justify-between gap-4 text-[var(--ink-muted)]">
            <span>Genie Agent &amp; Interactive Kitchen Ticket</span>
            <span className="rounded bg-[var(--turmeric)]/15 px-2 py-0.5 text-xs text-[var(--turmeric)]">
              PHASE 4
            </span>
          </li>
        </ul>
      </div>
    </main>
  );
}
