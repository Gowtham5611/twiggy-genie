'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

const SEAT_COORDS = [
  { x: 350, y: 380 },
  { x: 495, y: 235 },
  { x: 785, y: 235 },
  { x: 930, y: 380 },
  { x: 785, y: 525 },
  { x: 495, y: 525 },
];

const SHIRT_COLORS = ['#1e5e39', '#b8291e', '#a66509', '#3b5d7a', '#7c4d6b', '#524b42'];

/**
 * Group-only full-screen dining room backdrop: warm round wooden table where
 * friends & family pull up chairs as real group members add items.
 */
export function GroupTableScene({
  members,
}: {
  members: string[];
}) {
  const uniqueMembers = [...new Set(members.filter(Boolean))];
  const seated = uniqueMembers.slice(0, 6);

  return (
    <PageBackdrop scene="group-table" className="bg-[var(--paper)]">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        {/* Warm dining room rug */}
        <ellipse cx="640" cy="380" rx="460" ry="265" fill="var(--turmeric)" opacity="0.11" />
        <ellipse cx="640" cy="380" rx="410" ry="228" stroke="var(--turmeric)" strokeWidth="2.5" strokeDasharray="16 12" opacity="0.22" />

        {/* Round Wooden Dining Table */}
        <ellipse cx="640" cy="380" rx="260" ry="132" fill="#c89763" stroke="#4e3b2b" strokeWidth="5" opacity="0.82" />
        <ellipse cx="640" cy="372" rx="236" ry="114" fill="#dfb37f" opacity="0.58" />

        {/* Passing shared dishes in the center */}
        <g transform="translate(556, 368)">
          <g className="lk-drift-a">
            <circle cx="0" cy="0" r="34" fill="#fffaf0" stroke="#1b1917" strokeWidth="3" />
            <circle cx="0" cy="0" r="22" fill="#c98521" />
            <circle cx="-8" cy="-6" r="6" fill="#1e5e39" />
          </g>
        </g>
        <g transform="translate(722, 376)">
          <g className="lk-drift-b">
            <circle cx="0" cy="0" r="34" fill="#fffaf0" stroke="#1b1917" strokeWidth="3" />
            <circle cx="0" cy="0" r="22" fill="#b8291e" opacity="0.9" />
            <circle cx="6" cy="-5" r="5" fill="#fffaf0" />
          </g>
        </g>
        <path className="lk-steam" d="M640 348 Q650 318 640 290" stroke="var(--ink-muted)" strokeWidth="4" strokeLinecap="round" opacity="0.55" />

        {/* Chairs / Empty seat outlines inviting friends */}
        {SEAT_COORDS.map((seat, i) => (
          <circle
            key={`empty-${i}`}
            cx={seat.x}
            cy={seat.y}
            r="38"
            fill="var(--paper-elevated)"
            stroke="var(--border)"
            strokeWidth="3.5"
            strokeDasharray="8 6"
            opacity={seated[i] ? 0 : 0.72}
          />
        ))}

        {/* Seated real friends / diners */}
        {seated.map((name, i) => {
          const seat = SEAT_COORDS[i]!;
          return (
            <g key={name} transform={`translate(${seat.x}, ${seat.y})`}>
              <g className="lk-bob" style={{ animationDelay: `${i * 0.25}s` }}>
                <circle r="40" fill={SHIRT_COLORS[i % SHIRT_COLORS.length]} stroke="#1b1917" strokeWidth="3.2" />
                <circle cx="0" cy="-8" r="16" fill="#f3c59f" stroke="#1b1917" strokeWidth="2.4" />
                <text
                  x="0"
                  y="60"
                  textAnchor="middle"
                  fontSize="16"
                  fontFamily="monospace"
                  fontWeight="700"
                  fill="var(--ink)"
                >
                  {name.length > 12 ? `${name.slice(0, 11)}…` : name}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </PageBackdrop>
  );
}
