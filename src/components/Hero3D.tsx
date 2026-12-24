'use client';

export function Hero3D() {
  return (
    <div className="kp-tilt-stage mx-auto w-full max-w-sm">
      <div className="kp-ticket-3d ticket-stamp rounded-xl border-2 border-[var(--border)] bg-[var(--paper-elevated)] p-5 font-ticket text-xs">
        <div className="flex items-center justify-between border-b border-dashed border-[var(--border)] pb-2">
          <span className="font-bold uppercase tracking-widest text-[var(--ink)]">
            KITCHEN PASS #042
          </span>
          <span className="rounded bg-[var(--leaf)]/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--leaf)]">
            MCP LIVE
          </span>
        </div>

        <ul className="mt-3 space-y-2.5">
          <li className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-[var(--ink)]">1× Masala Dosa</p>
              <p className="mt-0.5 text-[10px] text-[var(--leaf)]">
                ✓ VEG · ✓ ALLERGEN CHECKED · 24m
              </p>
            </div>
            <span className="font-bold">₹180</span>
          </li>
          <li className="flex items-start justify-between gap-2 opacity-65">
            <div>
              <p className="font-semibold line-through decoration-[var(--chilli)] decoration-2">
                1× Bhel Puri
              </p>
              <p className="mt-0.5 text-[10px] text-[var(--chilli)]">
                ✕ BLOCKED · implied gluten
              </p>
            </div>
            <span className="line-through">₹92</span>
          </li>
          <li className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-[var(--ink)]">1× Plain Idli</p>
              <p className="mt-0.5 text-[10px] text-[var(--leaf)]">
                ✓ JAIN · ✓ SAFE ALT · 18m
              </p>
            </div>
            <span className="font-bold">₹110</span>
          </li>
        </ul>

        <div className="mt-4 flex items-center justify-between border-t border-dashed border-[var(--border)] pt-3">
          <span className="text-[10px] uppercase text-[var(--ink-muted)]">
            Demo order, no payment
          </span>
          <span className="text-sm font-bold text-[var(--ink)]">₹320</span>
        </div>

        <div className="mt-3 rounded bg-[var(--ink)] px-3 py-1.5 text-center text-[10px] font-bold uppercase tracking-widest text-[var(--paper)]">
          Stamped by Code · Single-Use ID
        </div>
      </div>
    </div>
  );
}
