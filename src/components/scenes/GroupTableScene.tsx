'use client';

import { useSceneMotion } from '@/components/scenes/useSceneMotion';

const SEAT_COORDS = [
  { x: 165, y: 118 },
  { x: 255, y: 58 },
  { x: 375, y: 58 },
  { x: 465, y: 118 },
  { x: 375, y: 178 },
  { x: 255, y: 178 },
];

const SHIRT_COLORS = ['#1e5e39', '#b8291e', '#a66509', '#3b5d7a', '#7c4d6b', '#524b42'];

/**
 * Group-only unique scene: warm round dining table where friends & family join
 * one seat at a time as real group members add items.
 */
export function GroupTableScene({
  members,
  title,
}: {
  members: string[];
  title?: string;
}) {
  const { ref, reduced, paused, toggleReduce } = useSceneMotion<HTMLElement>();
  const uniqueMembers = [...new Set(members.filter(Boolean))];
  const seated = uniqueMembers.slice(0, 6);

  return (
    <section
      ref={ref}
      aria-label="Shared dining table"
      data-scene="group-table"
      data-paused={paused ? 'true' : 'false'}
      className={`ticket-stamp overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] shadow-sm ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="h-52 w-full overflow-hidden border-b border-[var(--border)] bg-[var(--paper)] sm:h-56">
        <svg viewBox="0 0 640 230" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
          {/* Warm dining rug */}
          <ellipse cx="315" cy="120" rx="235" ry="96" fill="var(--turmeric)" opacity="0.1" />
          {/* Wooden table */}
          <ellipse cx="315" cy="120" rx="146" ry="56" fill="#c89763" stroke="#4e3b2b" strokeWidth="3.5" />
          <ellipse cx="315" cy="116" rx="134" ry="48" fill="#dfb37f" opacity="0.55" />

          {/* Passing shared dishes in the center */}
          <g className="lk-drift-a">
            <circle cx="272" cy="116" r="18" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
            <circle cx="272" cy="116" r="11" fill="#c98521" />
            <circle cx="268" cy="113" r="3" fill="#1e5e39" />
          </g>
          <g className="lk-drift-b">
            <circle cx="358" cy="120" r="18" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
            <circle cx="358" cy="120" r="11" fill="#b8291e" opacity="0.88" />
          </g>
          <path className="lk-steam" d="M312 108 Q318 92 312 78" stroke="var(--ink-muted)" strokeWidth="2.5" strokeLinecap="round" />

          {/* Empty seat outlines so table invites diners */}
          {SEAT_COORDS.map((seat, i) => (
            <circle
              key={`empty-${i}`}
              cx={seat.x}
              cy={seat.y}
              r="20"
              fill="var(--paper-elevated)"
              stroke="var(--border)"
              strokeWidth="2"
              strokeDasharray="4 3"
              opacity={seated[i] ? 0 : 0.75}
            />
          ))}

          {/* Real seated diners */}
          {seated.map((name, i) => {
            const seat = SEAT_COORDS[i]!;
            const initial = name.trim()[0]?.toUpperCase() ?? '?';
            return (
              <g key={name} className="kp-diner-join">
                <circle
                  cx={seat.x}
                  cy={seat.y}
                  r="22"
                  fill={SHIRT_COLORS[i % SHIRT_COLORS.length]}
                  stroke="#1b1917"
                  strokeWidth="2.2"
                />
                <circle cx={seat.x} cy={seat.y - 4} r="9" fill="#f3c59f" stroke="#1b1917" strokeWidth="1.6" />
                <text
                  x={seat.x}
                  y={seat.y + 34}
                  textAnchor="middle"
                  fontSize="11"
                  fontFamily="monospace"
                  fontWeight="700"
                  fill="var(--ink)"
                >
                  {name.length > 10 ? `${name.slice(0, 9)}…` : name || initial}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div>
          <p className="font-display text-base font-bold text-[var(--ink)]">
            {title ?? 'Shared Dining Table'}
          </p>
          <p className="text-sm text-[var(--ink-muted)]">
            {uniqueMembers.length === 0
              ? 'Share your link — each friend pulls up a chair when they add a dish.'
              : `${uniqueMembers.length} diner${uniqueMembers.length === 1 ? '' : 's'} at the table, each with their own allergy check.`}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={reduced}
          onClick={toggleReduce}
          className="shrink-0 rounded border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 font-ticket text-xs text-[var(--ink-muted)] hover:border-[var(--ink)]"
        >
          {reduced ? 'Resume animation' : 'Reduce animation'}
        </button>
      </div>
    </section>
  );
}
