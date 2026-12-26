'use client';

import { useSceneMotion } from '@/components/scenes/useSceneMotion';

export type KitchenSceneState =
  | 'idle'
  | 'searching'
  | 'safety_check'
  | 'added_to_cart'
  | 'preview'
  | 'approved_placed'
  | 'accepted'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered';

export const KITCHEN_SCENE_META: Record<
  KitchenSceneState,
  { title: string; caption: string; badge: string }
> = {
  idle: {
    title: 'Kitchen Pass Ready',
    caption: 'Pots steam gently on the stove while the chef waits for your ticket.',
    badge: 'IDLE',
  },
  searching: {
    title: 'Reading Recipe Cards',
    caption: 'Chef flips through open restaurant menus for matching dishes.',
    badge: 'SEARCHING',
  },
  safety_check: {
    title: 'Safety Inspection',
    caption: 'Chef inspects ingredients and bins any blocked allergen.',
    badge: 'SAFETY CHECK',
  },
  added_to_cart: {
    title: 'Dish on Tray',
    caption: 'Safe dish plated onto your tray — server updated your ticket.',
    badge: 'IN CART',
  },
  preview: {
    title: 'Ticket on the Rail',
    caption: 'Preview clipped on the brass rail, awaiting your stamp.',
    badge: 'PREVIEW',
  },
  approved_placed: {
    title: 'Order Up!',
    caption: 'Chef rings the service bell — your approved order is in the kitchen.',
    badge: 'Placed',
  },
  accepted: {
    title: 'Chef Ties the Apron',
    caption: 'Kitchen accepted your ticket and is getting stations ready.',
    badge: 'Accepted',
  },
  preparing: {
    title: 'Tossing the Wok',
    caption: 'Flames glow high while the chef tosses your dish fresh.',
    badge: 'PREPARING',
  },
  out_for_delivery: {
    title: 'Scooter Passing By',
    caption: 'Courier speeds past the kitchen window toward your address.',
    badge: 'OUT FOR DELIVERY',
  },
  delivered: {
    title: 'Served Hot',
    caption: 'Silver cloche lifts off your steaming delivered dish.',
    badge: 'DELIVERED',
  },
};

function FullKitchenSvg({
  state,
  wide = false,
}: {
  state: KitchenSceneState;
  wide?: boolean;
}) {
  const highFlame = state === 'preparing' || state === 'approved_placed';
  return (
    <svg
      viewBox={wide ? '0 105 1440 510' : '0 0 1440 900'}
      preserveAspectRatio={wide ? 'xMidYMid slice' : 'xMinYMid slice'}
      className="h-full w-full"
      role="img"
      aria-label={KITCHEN_SCENE_META[state].caption}
      fill="none"
    >
      <defs>
        {/* Warm Ceramic Tile Pattern */}
        <pattern id="lkbTile" width="72" height="36" patternUnits="userSpaceOnUse">
          <rect width="72" height="36" fill="var(--lk-tile)" stroke="var(--lk-mortar)" strokeWidth="2" />
          <line x1="0" y1="18" x2="72" y2="18" stroke="var(--lk-mortar)" strokeWidth="2" />
          <line x1="36" y1="0" x2="36" y2="18" stroke="var(--lk-mortar)" strokeWidth="2" />
          <rect x="2" y="2" width="32" height="14" rx="1" fill="#ffffff" opacity="0.06" />
          <rect x="38" y="20" width="32" height="14" rx="1" fill="#ffffff" opacity="0.05" />
        </pattern>

        <linearGradient id="lkbWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--lk-wall-top)" />
          <stop offset="100%" stopColor="var(--lk-wall)" />
        </linearGradient>
        <linearGradient id="lkbSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--lk-sky-top)" />
          <stop offset="100%" stopColor="var(--lk-sky-bot)" />
        </linearGradient>
        <linearGradient id="lkbCounterTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--lk-counter-hi)" />
          <stop offset="100%" stopColor="var(--lk-counter)" />
        </linearGradient>
        <linearGradient id="lkbCounterFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--lk-counter-front)" />
          <stop offset="100%" stopColor="var(--lk-cab)" />
        </linearGradient>
        <linearGradient id="lkbLampCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--lk-glow)" stopOpacity="var(--lk-glow-op)" />
          <stop offset="100%" stopColor="var(--lk-glow)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="lkbStoveGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff8822" stopOpacity="var(--lk-flame-op)" />
          <stop offset="55%" stopColor="#ff5511" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ff5511" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lkbSteel" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b8b0a5" />
          <stop offset="45%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#9d9589" />
        </linearGradient>
        <linearGradient id="lkbBrass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8cf76" />
          <stop offset="55%" stopColor="#c98521" />
          <stop offset="100%" stopColor="#8d5910" />
        </linearGradient>
        <linearGradient id="lkbCopper" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8f3f24" />
          <stop offset="45%" stopColor="#e27a4d" />
          <stop offset="100%" stopColor="#772f19" />
        </linearGradient>
        <linearGradient id="lkbShelf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--lk-shelf-hi)" />
          <stop offset="100%" stopColor="var(--lk-shelf)" />
        </linearGradient>
        <clipPath id="lkbWindowClip">
          <rect x="64" y="138" width="330" height="236" rx="16" />
        </clipPath>
      </defs>

      {/* ── Upper Plaster Wall & Tiled Backsplash ── */}
      <rect x="0" y="0" width="1440" height="900" fill="url(#lkbWall)" />
      <rect x="0" y="340" width="1440" height="240" fill="url(#lkbTile)" />
      {/* Subtle 3D shelf molding divider */}
      <rect x="0" y="336" width="1440" height="9" fill="var(--lk-shelf)" opacity="0.7" />
      <rect x="0" y="345" width="1440" height="4" fill="#000000" opacity="0.08" />

      {/* ── Warm Overhead Pendant Lamps & Light Cones ── */}
      <g>
        <polygon points="225,70 40,560 410,560" fill="url(#lkbLampCone)" />
        <line x1="225" y1="0" x2="225" y2="56" stroke="var(--lk-trim)" strokeWidth="3" />
        <path d="M188 78 Q225 46 262 78 Z" fill="var(--lk-trim)" />
        <ellipse cx="225" cy="79" rx="34" ry="7" fill="var(--lk-glow)" opacity="0.78" />
      </g>
      <g>
        <polygon points="1220,76 1050,560 1390,560" fill="url(#lkbLampCone)" opacity="0.85" />
        <line x1="1220" y1="0" x2="1220" y2="62" stroke="var(--lk-trim)" strokeWidth="3" />
        <path d="M1186 84 Q1220 52 1254 84 Z" fill="var(--lk-trim)" />
        <ellipse cx="1220" cy="85" rx="31" ry="6" fill="var(--lk-glow)" opacity="0.7" />
      </g>

      {/* ── Kitchen Window (Left Stage) with City Skyline & Scooter ── */}
      <g>
        {/* Outer wooden window casing */}
        <rect x="52" y="126" width="354" height="260" rx="22" fill="var(--lk-shelf)" stroke="var(--lk-trim)" strokeWidth="2.5" />
        {/* Sky backdrop */}
        <g clipPath="url(#lkbWindowClip)">
          <rect x="64" y="138" width="330" height="236" fill="url(#lkbSky)" />
          {/* Day sun / Night moon & stars */}
          <g className="lkb-day-only">
            <circle cx="332" cy="184" r="24" fill="#ffe18c" opacity="0.9" />
            <g fill="#ffffff" opacity="0.75" className="lk-drift-a">
              <ellipse cx="150" cy="185" rx="28" ry="11" />
              <ellipse cx="174" cy="180" rx="19" ry="9" />
              <ellipse cx="270" cy="206" rx="22" ry="8" />
            </g>
          </g>
          <g className="lkb-night-only">
            <circle cx="330" cy="186" r="20" fill="#fde9a8" />
            <circle cx="340" cy="180" r="17" fill="var(--lk-sky-top)" />
            <circle cx="110" cy="168" r="2" fill="#fff8d6" opacity="0.85" />
            <circle cx="164" cy="190" r="1.5" fill="#fff8d6" opacity="0.7" />
            <circle cx="220" cy="162" r="2" fill="#fff8d6" opacity="0.8" />
            <circle cx="278" cy="180" r="1.5" fill="#fff8d6" opacity="0.65" />
            <circle cx="136" cy="214" r="1.4" fill="#fff8d6" opacity="0.6" />
          </g>

          {/* Layered City Skyline */}
          <g fill="var(--lk-city-far)">
            <rect x="62" y="276" width="46" height="100" />
            <rect x="112" y="246" width="54" height="130" />
            <rect x="174" y="268" width="42" height="108" />
            <rect x="224" y="232" width="60" height="144" />
            <rect x="292" y="256" width="46" height="120" />
            <rect x="344" y="240" width="52" height="136" />
          </g>
          <g fill="var(--lk-city-near)">
            <rect x="60" y="314" width="58" height="62" />
            <rect x="130" y="294" width="48" height="82" />
            <rect x="190" y="310" width="64" height="66" />
            <rect x="266" y="298" width="56" height="78" />
            <rect x="330" y="308" width="68" height="68" />
          </g>
          {/* Warm lit apartment windows in dark mode */}
          <g className="lkb-night-only" fill="#ffce6b" opacity="0.82">
            <rect x="124" y="260" width="7" height="9" rx="1" />
            <rect x="142" y="276" width="7" height="9" rx="1" />
            <rect x="236" y="248" width="8" height="10" rx="1" />
            <rect x="256" y="264" width="8" height="10" rx="1" />
            <rect x="246" y="286" width="8" height="10" rx="1" />
            <rect x="358" y="258" width="7" height="9" rx="1" />
            <rect x="306" y="270" width="6" height="8" rx="1" />
            <rect x="144" y="312" width="6" height="8" rx="1" />
            <rect x="282" y="316" width="7" height="8" rx="1" />
          </g>
          {/* Street strip along bottom of window */}
          <rect x="60" y="352" width="340" height="24" fill="var(--lk-trim)" opacity="0.45" />

          {/* Delivery Scooter passing the window in out_for_delivery! */}
          {state === 'out_for_delivery' && (
            <g className="lkb-window-scooter">
              {/* Headlight beam (glows brightly at night) */}
              <polygon points="88,28 164,12 164,46" fill="#ffe18c" opacity="0.38" />
              {/* Delivery box */}
              <rect x="16" y="4" width="26" height="22" rx="4" fill="#b8291e" stroke="#1b1917" strokeWidth="2" />
              {/* Rider */}
              <circle cx="52" cy="0" r="8" fill="#f2b959" stroke="#1b1917" strokeWidth="1.8" />
              <path d="M46 8 L58 8 L62 24 L44 24 Z" fill="#1e5e39" stroke="#1b1917" strokeWidth="1.8" />
              {/* Scooter frame */}
              <path d="M30 28 L76 28 L86 14 L74 6" stroke="#1b1917" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M26 32 L74 32 L82 22" stroke="#f2b959" strokeWidth="5.5" strokeLinecap="round" />
              <circle cx="32" cy="36" r="8.5" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.8" />
              <circle cx="76" cy="36" r="8.5" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.8" />
            </g>
          )}
        </g>
        {/* Window mullions */}
        <line x1="229" y1="138" x2="229" y2="374" stroke="var(--lk-shelf)" strokeWidth="7" />
        <line x1="64" y1="262" x2="394" y2="262" stroke="var(--lk-shelf)" strokeWidth="6" />
        {/* Beveled window sill */}
        <rect x="44" y="376" width="370" height="16" rx="5" fill="url(#lkbShelf)" stroke="var(--lk-trim)" strokeWidth="2" />
      </g>

      {/* ── Upper Wooden Shelves with Spice Jars, Oil Bottle & Herb Plants ── */}
      {/* Center-right shelf (visible behind frosted chat) */}
      <g>
        <rect x="466" y="218" width="270" height="14" rx="4" fill="url(#lkbShelf)" stroke="var(--lk-trim)" strokeWidth="1.8" />
        <rect x="492" y="232" width="12" height="16" rx="2" fill="var(--lk-trim)" opacity="0.65" />
        <rect x="698" y="232" width="12" height="16" rx="2" fill="var(--lk-trim)" opacity="0.65" />
        {/* Spice Jars */}
        <g>
          <rect x="494" y="176" width="28" height="42" rx="6" fill="#e6a93c" opacity="0.9" stroke="var(--lk-trim)" strokeWidth="1.8" />
          <rect x="497" y="168" width="22" height="9" rx="3" fill="var(--lk-shelf)" stroke="var(--lk-trim)" strokeWidth="1.5" />
          <rect x="532" y="182" width="26" height="36" rx="6" fill="#c94335" opacity="0.88" stroke="var(--lk-trim)" strokeWidth="1.8" />
          <rect x="535" y="174" width="20" height="9" rx="3" fill="var(--lk-shelf)" stroke="var(--lk-trim)" strokeWidth="1.5" />
          <rect x="568" y="174" width="28" height="44" rx="6" fill="#3a7a52" opacity="0.88" stroke="var(--lk-trim)" strokeWidth="1.8" />
          <rect x="571" y="166" width="22" height="9" rx="3" fill="var(--lk-shelf)" stroke="var(--lk-trim)" strokeWidth="1.5" />
        </g>
        {/* Tall olive oil bottle */}
        <path d="M620 218 L620 176 L628 164 L628 148 L638 148 L638 164 L646 176 L646 218 Z" fill="#89a84a" opacity="0.82" stroke="var(--lk-trim)" strokeWidth="1.8" />
        {/* Small ceramic bowl + herb */}
        <path d="M674 202 L714 202 L708 218 L680 218 Z" fill="#c96b45" stroke="var(--lk-trim)" strokeWidth="1.6" />
        <path d="M694 202 C682 186 676 176 688 172 C696 176 696 188 694 202 Z" fill="#2d7a4c" />
        <path d="M694 202 C704 184 714 178 708 168 C698 172 694 186 694 202 Z" fill="#4aa06a" />
      </g>

      {/* Right shelf */}
      <g>
        <rect x="1080" y="218" width="300" height="14" rx="4" fill="url(#lkbShelf)" stroke="var(--lk-trim)" strokeWidth="1.8" />
        <rect x="1116" y="232" width="12" height="16" rx="2" fill="var(--lk-trim)" opacity="0.65" />
        <rect x="1332" y="232" width="12" height="16" rx="2" fill="var(--lk-trim)" opacity="0.65" />
        {/* Jars */}
        <rect x="1112" y="172" width="30" height="46" rx="6" fill="#d98d29" opacity="0.9" stroke="var(--lk-trim)" strokeWidth="1.8" />
        <rect x="1116" y="164" width="22" height="9" rx="3" fill="var(--lk-shelf)" stroke="var(--lk-trim)" strokeWidth="1.5" />
        <rect x="1152" y="180" width="26" height="38" rx="6" fill="#fffaf0" opacity="0.85" stroke="var(--lk-trim)" strokeWidth="1.8" />
        <rect x="1155" y="172" width="20" height="9" rx="3" fill="#b8291e" stroke="var(--lk-trim)" strokeWidth="1.4" />
        {/* Stacked bowls */}
        <path d="M1210 202 C1210 218 1258 218 1258 202 Z" fill="#fffaf0" stroke="var(--lk-trim)" strokeWidth="1.8" />
        <path d="M1216 190 C1216 202 1252 202 1252 190 Z" fill="#e29d47" stroke="var(--lk-trim)" strokeWidth="1.6" />
        {/* Potted plant */}
        <path d="M1298 192 L1344 192 L1336 218 L1306 218 Z" fill="#b95838" stroke="var(--lk-trim)" strokeWidth="1.8" />
        <path d="M1321 192 C1304 172 1300 156 1314 150 C1324 158 1323 176 1321 192 Z" fill="#2d7a4c" />
        <path d="M1321 192 C1336 170 1344 158 1334 146 C1324 154 1321 174 1321 192 Z" fill="#469e66" />
      </g>

      {/* ── Hanging Utensil Rack & Brass Order Rail ── */}
      <g>
        <rect x="52" y="424" width="388" height="9" rx="4.5" fill="url(#lkbBrass)" stroke="var(--lk-trim)" strokeWidth="1.6" />
        <circle cx="60" cy="428.5" r="6" fill="var(--lk-trim)" />
        <circle cx="432" cy="428.5" r="6" fill="var(--lk-trim)" />
        {/* Hanging ladle */}
        <g transform="translate(88, 433)">
          <line x1="8" y1="0" x2="8" y2="54" stroke="var(--lk-trim)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M0 54 C0 68 18 68 18 54 Z" fill="url(#lkbSteel)" stroke="var(--lk-trim)" strokeWidth="1.8" />
        </g>
        {/* Hanging spatula */}
        <g transform="translate(128, 433)">
          <line x1="10" y1="0" x2="10" y2="48" stroke="var(--lk-trim)" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="1" y="48" width="18" height="24" rx="3" fill="url(#lkbSteel)" stroke="var(--lk-trim)" strokeWidth="1.8" />
          <line x1="6" y1="54" x2="6" y2="66" stroke="var(--lk-trim)" strokeWidth="1.6" />
          <line x1="14" y1="54" x2="14" y2="66" stroke="var(--lk-trim)" strokeWidth="1.6" />
        </g>
        {/* Hanging whisk */}
        <g transform="translate(382, 433)">
          <line x1="10" y1="0" x2="10" y2="34" stroke="var(--lk-trim)" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="10" cy="52" rx="10" ry="18" fill="none" stroke="var(--lk-trim)" strokeWidth="2" />
          <ellipse cx="10" cy="52" rx="4.5" ry="18" fill="none" stroke="var(--lk-trim)" strokeWidth="1.6" />
        </g>

        {/* Preview Ticket Clipped onto the Brass Order Rail! */}
        {state === 'preview' && (
          <g transform="translate(262, 424)">
            <g className="lk-ticket-clip" style={{ transformOrigin: '48px 4px' }}>
              <rect x="4" y="10" width="90" height="84" rx="4" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" strokeDasharray="5 3" />
              <rect x="34" y="-4" width="28" height="16" rx="4" fill="url(#lkbSteel)" stroke="#1b1917" strokeWidth="1.8" />
              <rect x="18" y="28" width="62" height="7" rx="2" fill="#1b1917" opacity="0.88" />
              <rect x="18" y="42" width="44" height="5" rx="2" fill="#1e5e39" />
              <rect x="18" y="54" width="56" height="5" rx="2" fill="#d8cebe" />
              <rect x="18" y="68" width="40" height="8" rx="2" fill="#c98521" />
              <text x="49" y="88" textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="700" fill="#b8291e">
                READY
              </text>
            </g>
          </g>
        )}
      </g>

      {/* ── Friendly Doodle Chef (Prominently Visible in Left Stage!) ── */}
      <g transform="translate(110, 344)">
        <g className="lk-bob">
          {/* Shoulders / Coat */}
          <path d="M18 196 C20 144 46 122 86 122 C126 122 152 144 154 196 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.8" />
          {/* Red neckerchief */}
          <path d="M62 126 L86 154 L110 126 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2" />
          {/* Buttons */}
          <circle cx="86" cy="166" r="3" fill="#1b1917" />
          <circle cx="86" cy="182" r="3" fill="#1b1917" />
          {/* Head */}
          <circle cx="86" cy="96" r="33" fill="#f3c59f" stroke="#1b1917" strokeWidth="2.6" />
          {/* Warm cheeks */}
          <ellipse cx="67" cy="103" rx="6" ry="3.5" fill="#e67f6e" opacity="0.55" />
          <ellipse cx="105" cy="103" rx="6" ry="3.5" fill="#e67f6e" opacity="0.55" />
          {/* Eyes (gentle blink) & Smile */}
          <g className="lk-blink" style={{ transformOrigin: '86px 92px' }}>
            <circle cx="75" cy="92" r="3.4" fill="#1b1917" />
            <circle cx="97" cy="92" r="3.4" fill="#1b1917" />
          </g>
          <path d="M74 106 Q86 116 98 106" stroke="#1b1917" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          {/* Classic Puffy Chef Toque Hat */}
          <path
            d="M52 68 C34 62 34 32 58 28 C64 8 108 8 114 28 C138 32 138 62 120 68 Z"
            fill="#fffaf0"
            stroke="#1b1917"
            strokeWidth="2.6"
          />
          <rect x="52" y="64" width="68" height="14" rx="4" fill="#efe6d5" stroke="#1b1917" strokeWidth="2.2" />
        </g>

        {/* Searching: Flipping recipe cards right beside chef */}
        {state === 'searching' && (
          <g transform="translate(128, 72)">
            <g className="lk-card-flip" style={{ transformOrigin: '34px 48px' }}>
              <rect x="0" y="6" width="68" height="84" rx="6" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.2" />
              <rect x="10" y="18" width="48" height="7" rx="2" fill="#c98521" />
              <rect x="10" y="32" width="40" height="5" rx="2" fill="#d8cebe" />
              <rect x="10" y="42" width="32" height="5" rx="2" fill="#d8cebe" />
              <circle cx="20" cy="64" r="8" fill="#1e5e39" opacity="0.25" stroke="#1e5e39" strokeWidth="2" />
            </g>
            <g className="lk-card-flip lk-delay-1" style={{ transformOrigin: '78px 46px' }}>
              <rect x="44" y="0" width="68" height="88" rx="6" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.2" />
              <rect x="54" y="12" width="48" height="7" rx="2" fill="#b8291e" />
              <rect x="54" y="26" width="44" height="5" rx="2" fill="#d8cebe" />
              <rect x="54" y="36" width="34" height="5" rx="2" fill="#d8cebe" />
              <path d="M58 64 L66 72 L80 56" stroke="#1e5e39" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        )}
      </g>

      {/* ── Countertop, 3D Front Apron & Lower Shaker Cabinetry ── */}
      <g>
        {/* Top counter plane */}
        <polygon points="0,540 1440,540 1440,602 0,602" fill="url(#lkbCounterTop)" stroke="var(--lk-trim)" strokeWidth="2" />
        {/* Bevel edge */}
        <rect x="0" y="600" width="1440" height="16" fill="var(--lk-counter-front)" stroke="var(--lk-trim)" strokeWidth="1.8" />
        {/* Lower cabinets */}
        <rect x="0" y="616" width="1440" height="284" fill="url(#lkbCounterFront)" />
        {[40, 290, 540, 790, 1040, 1270].map((x) => (
          <g key={x}>
            <rect x={x} y="646" width="210" height="218" rx="8" fill="var(--lk-cab)" stroke="var(--lk-trim)" strokeWidth="2.2" opacity="0.88" />
            <rect x={x + 18} y="664" width="174" height="182" rx="4" fill="none" stroke="var(--lk-trim)" strokeWidth="1.5" opacity="0.4" />
            <circle cx={x + 178} cy="726" r="5.5" fill="url(#lkbBrass)" stroke="#1b1917" strokeWidth="1.2" />
          </g>
        ))}
      </g>

      {/* ── Built-in Gas Stove & Glowing Burner Flames (Left Stage) ── */}
      <g transform="translate(262, 536)">
        <rect x="0" y="2" width="224" height="32" rx="6" fill="#2b2623" stroke="#14110f" strokeWidth="2.5" />
        {/* Left & Right burner grates */}
        <ellipse cx="64" cy="14" rx="42" ry="9" fill="#181513" stroke="#524b42" strokeWidth="2" />
        <ellipse cx="162" cy="14" rx="44" ry="9" fill="#181513" stroke="#524b42" strokeWidth="2" />
        {/* Soft glowing heat halo (brighter in dark night kitchen!) */}
        <ellipse cx="162" cy="10" rx="76" ry="30" fill="url(#lkbStoveGlow)" />
        <ellipse cx="64" cy="12" rx="48" ry="18" fill="url(#lkbStoveGlow)" opacity="0.55" />
        {/* Animated dancing flames */}
        <g className={highFlame ? 'lkb-flame-high' : 'lkb-flame-idle'} style={{ transformOrigin: '162px 14px' }}>
          <path d="M134 14 Q140 -10 148 12 Q156 -16 164 10 Q172 -18 180 12 Q186 -8 192 14 Z" fill="#ff7b24" opacity="0.92" />
          <path d="M144 14 Q152 -2 162 12 Q170 -6 180 14 Z" fill="#ffe17d" opacity="0.95" />
        </g>
        {/* Stove knobs */}
        <circle cx="48" cy="26" r="5" fill="url(#lkbBrass)" stroke="#14110f" strokeWidth="1.2" />
        <circle cx="88" cy="26" r="5" fill="url(#lkbBrass)" stroke="#14110f" strokeWidth="1.2" />
        <circle cx="138" cy="26" r="5" fill="url(#lkbBrass)" stroke="#14110f" strokeWidth="1.2" />
        <circle cx="178" cy="26" r="5" fill="url(#lkbBrass)" stroke="#14110f" strokeWidth="1.2" />
      </g>

      {/* ── Idle / Simmering Pot on Left Burner (Boiling Bubbles + Steam) ── */}
      <g transform="translate(274, 488)">
        <path className="lk-steam" d="M36 -2 Q42 -20 36 -38" stroke="var(--lk-steam)" strokeWidth="3.5" strokeLinecap="round" />
        <path className="lk-steam lk-delay-1" d="M62 -6 Q56 -24 62 -44" stroke="var(--lk-steam)" strokeWidth="3.5" strokeLinecap="round" />
        <circle className="boil-bubble" cx="30" cy="4" r="4" fill="#fffaf0" opacity="0.85" />
        <circle className="boil-bubble" style={{ animationDelay: '0.55s' }} cx="54" cy="6" r="4.5" fill="#fffaf0" opacity="0.85" />
        <circle className="boil-bubble" style={{ animationDelay: '1.1s' }} cx="70" cy="3" r="3.5" fill="#fffaf0" opacity="0.8" />
        <rect x="6" y="16" width="82" height="44" rx="10" fill="url(#lkbCopper)" stroke="#1b1917" strokeWidth="2.4" />
        <rect x="0" y="10" width="94" height="10" rx="5" fill="url(#lkbSteel)" stroke="#1b1917" strokeWidth="2" />
        <rect x="34" y="2" width="26" height="8" rx="4" fill="url(#lkbBrass)" stroke="#1b1917" strokeWidth="1.6" />
      </g>

      {/* ── Falling Fresh Ingredients Into Active Wok / Prep Station ── */}
      <g transform="translate(410, 444)" className="scene-desktop-only">
        <circle className="veg-drop" cx="0" cy="0" r="5" fill="#2e7d47" stroke="#1b1917" strokeWidth="1.4" />
        <circle className="veg-drop" style={{ animationDelay: '0.8s' }} cx="16" cy="-6" r="5" fill="#b8291e" stroke="#1b1917" strokeWidth="1.4" />
        <rect className="veg-drop" style={{ animationDelay: '1.6s' }} x="28" y="-2" width="9" height="9" rx="2" fill="#f2b959" stroke="#1b1917" strokeWidth="1.4" />
      </g>

      {/* ── Right Side Simmering Stockpot & Props ── */}
      <g transform="translate(1122, 474)">
        <path className="lk-steam lk-delay-1" d="M48 -4 Q54 -22 48 -40" stroke="var(--lk-steam)" strokeWidth="3.5" strokeLinecap="round" />
        <circle className="boil-bubble" cx="34" cy="6" r="4" fill="#fffaf0" opacity="0.8" />
        <circle className="boil-bubble" style={{ animationDelay: '0.7s' }} cx="60" cy="4" r="4.5" fill="#fffaf0" opacity="0.8" />
        <rect x="6" y="20" width="92" height="58" rx="12" fill="#2e3136" stroke="#1b1917" strokeWidth="2.6" />
        <rect x="0" y="12" width="104" height="12" rx="6" fill="url(#lkbSteel)" stroke="#1b1917" strokeWidth="2" />
        <rect x="36" y="2" width="32" height="10" rx="4" fill="#b8291e" stroke="#1b1917" strokeWidth="1.6" />
      </g>

      {/* ── Staff #2: Prep Chef Chopping Vegetables (Right Station) ── */}
      <g transform="translate(1238, 356)" data-staff="prep-chef">
        <g className="lk-bob" style={{ animationDelay: '0.35s' }}>
          <path d="M16 184 C18 136 40 116 74 116 C108 116 130 136 132 184 Z" fill="#e6f2ea" stroke="#1b1917" strokeWidth="2.6" />
          <path d="M52 120 L74 146 L96 120 Z" fill="#1e5e39" stroke="#1b1917" strokeWidth="1.8" />
          <circle cx="74" cy="92" r="27" fill="#e0a980" stroke="#1b1917" strokeWidth="2.4" />
          <g className="lk-blink" style={{ transformOrigin: '74px 90px' }}>
            <circle cx="65" cy="90" r="2.8" fill="#1b1917" />
            <circle cx="83" cy="90" r="2.8" fill="#1b1917" />
          </g>
          <path d="M65 101 Q74 109 83 101" stroke="#1b1917" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M46 70 C36 62 42 40 74 38 C106 40 112 62 102 70 Z" fill="#1e5e39" stroke="#1b1917" strokeWidth="2.2" />
        </g>
      </g>

      {/* Cutting board + animated chopping knife */}
      <g transform="translate(1254, 536)">
        <rect x="0" y="0" width="112" height="18" rx="5" fill="#d9a15a" stroke="#1b1917" strokeWidth="2" />
        <circle cx="34" cy="-6" r="8" fill="#c94335" stroke="#1b1917" strokeWidth="1.6" />
        <circle cx="62" cy="-5" r="7" fill="#3a7a52" stroke="#1b1917" strokeWidth="1.6" />
      </g>

      {/* ── Staff #3: Plating Chef Ringing Service Bell (Far Left Counter Edge) ── */}
      <g transform="translate(4, 376)" data-staff="plating-chef" className="hidden sm:block">
        <g className="lk-bob" style={{ animationDelay: '0.8s' }}>
          <path d="M12 164 C14 122 34 104 62 104 C90 104 110 122 112 164 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" />
          <path d="M44 108 L62 130 L80 108 Z" fill="#c98521" stroke="#1b1917" strokeWidth="1.8" />
          <circle cx="62" cy="82" r="24" fill="#d3966e" stroke="#1b1917" strokeWidth="2.2" />
          <circle cx="54" cy="80" r="2.5" fill="#1b1917" />
          <circle cx="70" cy="80" r="2.5" fill="#1b1917" />
          <path d="M54 90 Q62 96 70 90" stroke="#1b1917" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M38 62 C30 50 42 32 62 32 C82 32 94 50 86 62 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
        </g>
        {/* Continuous plating bell */}
        <g transform="translate(76, 134)">
          <g className="lk-bell-ring" style={{ transformOrigin: '18px 26px', animationDuration: '1.8s' }}>
            <path d="M4 24 C4 8 32 8 32 24 Z" fill="url(#lkbBrass)" stroke="#1b1917" strokeWidth="1.8" />
            <rect x="0" y="24" width="36" height="6" rx="2" fill="#1b1917" />
          </g>
        </g>
      </g>

      {/* ── Waiter Carrying Delivery Bags Walking Across Kitchen ── */}
      <g transform="translate(120, 488)" className="scene-desktop-only" data-staff="waiter">
        <g className="waiter-walk">
          {/* Paper takeaway bags */}
          <rect x="-8" y="34" width="24" height="28" rx="3" fill="#d99f5e" stroke="#1b1917" strokeWidth="1.8" />
          <rect x="38" y="30" width="26" height="32" rx="3" fill="#b8291e" stroke="#1b1917" strokeWidth="1.8" />
          <path d="M43 30 C43 22 59 22 59 30" stroke="#fffaf0" strokeWidth="2" fill="none" />
          {/* Waiter silhouette */}
          <circle cx="26" cy="14" r="11" fill="#f3c59f" stroke="#1b1917" strokeWidth="2" />
          <path d="M12 60 C14 34 38 34 40 60 Z" fill="#2c2420" stroke="#1b1917" strokeWidth="2" />
        </g>
      </g>

      {/* ── Idle / Active Wok Toss & Steam on Right Burner (`x = 384`) ── */}
      {(state === 'idle' || state === 'searching' || state === 'preview' || state === 'out_for_delivery') && (
        <g transform="translate(384, 486)">
          <path className="lk-steam" d="M36 -2 Q42 -18 36 -34" stroke="var(--lk-steam)" strokeWidth="3" strokeLinecap="round" />
          <g className="lk-wok-big scene-desktop-only" style={{ transformOrigin: '44px 36px' }}>
            <circle cx="38" cy="14" r="3.5" fill="#b8291e" />
            <circle cx="52" cy="10" r="3.2" fill="#2d7a4c" />
            <path d="M4 26 C4 48 20 56 44 56 C68 56 84 48 84 26 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.4" />
            <rect x="0" y="20" width="92" height="9" rx="4.5" fill="url(#lkbSteel)" stroke="#1b1917" strokeWidth="2" />
            <path d="M84 32 L114 20" stroke="#4e3b2b" strokeWidth="5.5" strokeLinecap="round" />
          </g>
        </g>
      )}

      {/* ── Helper Carrying Fresh Ingredient Crate (Busy Kitchen Life, Desktop Animated) ── */}
      <g transform="translate(64, 472)" className="scene-desktop-only">
        <g className="lk-helper-walk">
          {/* Crate of tomatoes & greens */}
          <rect x="18" y="32" width="40" height="24" rx="4" fill="#c89763" stroke="#1b1917" strokeWidth="2" />
          <circle cx="28" cy="29" r="5" fill="#b8291e" stroke="#1b1917" strokeWidth="1.4" />
          <circle cx="40" cy="27" r="5.5" fill="#2d7a4c" stroke="#1b1917" strokeWidth="1.4" />
          <circle cx="50" cy="30" r="4.5" fill="#f2b959" stroke="#1b1917" strokeWidth="1.4" />
        </g>
      </g>

      {/* ── Second Chopping Station on Right Counter (Busy Kitchen Life) ── */}
      <g transform="translate(1258, 496)">
        <g className="lk-chop scene-desktop-only" style={{ transformOrigin: '78px 34px' }}>
          <path d="M26 22 L70 22 L62 38 L30 38 Z" fill="url(#lkbSteel)" stroke="#1b1917" strokeWidth="1.8" />
          <rect x="70" y="22" width="26" height="9" rx="3" fill="#4e3b2b" stroke="#1b1917" strokeWidth="1.6" />
        </g>
      </g>

      {state === 'accepted' && (
        <g transform="translate(110, 492)">
          {/* Fresh apron tie bow animation as chef gears up! */}
          <g className="lk-bob">
            <rect x="44" y="8" width="84" height="44" rx="6" fill="#1e5e39" stroke="#1b1917" strokeWidth="2.4" />
            <path d="M62 24 C46 10 46 38 62 24 Z M110 24 C126 10 126 38 110 24 Z" fill="#f2b959" stroke="#1b1917" strokeWidth="2" />
            <circle cx="86" cy="24" r="6" fill="#f2b959" stroke="#1b1917" strokeWidth="1.8" />
            <path d="M84 30 L74 48 M88 30 L98 48" stroke="#f2b959" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
      )}

      {state === 'safety_check' && (
        <g transform="translate(30, 480)">
          {/* Blocked red allergen dropping into labelled bin */}
          <g className="lk-push-bin">
            <circle cx="28" cy="-14" r="14" fill="#b8291e" stroke="#1b1917" strokeWidth="2.2" />
            <path d="M22 -20 L34 -8 M34 -20 L22 -8" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" />
          </g>
          <g transform="translate(72, -10)">
            <path d="M8 14 L82 14 L74 78 L16 78 Z" fill="#fffaf0" stroke="#b8291e" strokeWidth="2.8" />
            <rect x="2" y="4" width="86" height="12" rx="4" fill="#b8291e" stroke="#1b1917" strokeWidth="2" />
            <text x="45" y="44" textAnchor="middle" fill="#b8291e" fontSize="11" fontWeight="800" fontFamily="monospace">
              BLOCKED
            </text>
            <text x="45" y="60" textAnchor="middle" fill="#524b42" fontSize="10" fontWeight="700" fontFamily="monospace">
              BIN
            </text>
          </g>
        </g>
      )}

      {state === 'added_to_cart' && (
        <g transform="translate(362, 486)">
          {/* Serving tray */}
          <ellipse cx="64" cy="58" rx="70" ry="12" fill="url(#lkbSteel)" stroke="#1b1917" strokeWidth="2.4" />
          <g className="lk-drop-in">
            <path d="M18 24 C18 46 38 54 64 54 C90 54 110 46 110 24 Z" fill="#d9942a" stroke="#1b1917" strokeWidth="2.4" />
            <ellipse cx="64" cy="24" rx="46" ry="12" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
            <circle cx="52" cy="22" r="5" fill="#1e5e39" />
            <circle cx="76" cy="24" r="5" fill="#b8291e" />
            <circle cx="64" cy="18" r="4" fill="#f2b959" />
          </g>
        </g>
      )}

      {state === 'approved_placed' && (
        <g transform="translate(360, 478)">
          <g className="lk-bell-ring" style={{ transformOrigin: '60px 66px' }}>
            <path d="M12 60 C12 16 108 16 108 60 Z" fill="url(#lkbBrass)" stroke="#1b1917" strokeWidth="2.6" />
            <rect x="2" y="60" width="116" height="12" rx="5" fill="#1b1917" />
            <rect x="50" y="6" width="20" height="10" rx="4" fill="#b8291e" stroke="#1b1917" strokeWidth="1.8" />
          </g>
          <path className="lk-wave" d="M-8 28 Q-22 14 -8 0" stroke="#b8291e" strokeWidth="3.2" strokeLinecap="round" />
          <path className="lk-wave lk-delay-1" d="M128 28 Q142 14 128 0" stroke="#b8291e" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {state === 'preparing' && (
        <g transform="translate(362, 472)">
          <g className="lk-wok-big" style={{ transformOrigin: '60px 44px' }}>
            <circle cx="48" cy="6" r="5.5" fill="#b8291e" />
            <circle cx="70" cy="-2" r="5" fill="#2d7a4c" />
            <circle cx="30" cy="12" r="4.5" fill="#f2b959" />
            <path d="M8 26 C8 54 28 66 56 66 C84 66 104 54 104 26 Z" fill="#221f1c" stroke="#14110f" strokeWidth="2.6" />
            <path d="M104 34 L144 16" stroke="#b8291e" strokeWidth="7.5" strokeLinecap="round" />
          </g>
        </g>
      )}

      {state === 'delivered' && (
        <g transform="translate(358, 476)">
          <ellipse cx="66" cy="66" rx="70" ry="11" fill="url(#lkbSteel)" stroke="#1b1917" strokeWidth="2.4" />
          <path d="M26 62 Q66 32 106 62 Z" fill="#d9942a" stroke="#1b1917" strokeWidth="2.2" />
          <circle cx="56" cy="52" r="4" fill="#1e5e39" />
          <circle cx="78" cy="53" r="4" fill="#b8291e" />
          <g className="lk-cloche-lift">
            <path d="M14 54 C14 8 118 8 118 54 Z" fill="url(#lkbSteel)" stroke="#1b1917" strokeWidth="2.4" />
            <circle cx="66" cy="2" r="8" fill="url(#lkbBrass)" stroke="#1b1917" strokeWidth="1.8" />
          </g>
          <path className="lk-steam" d="M52 44 Q58 30 52 18" stroke="var(--lk-steam)" strokeWidth="3" strokeLinecap="round" />
          <path className="lk-steam lk-delay-1" d="M80 44 Q74 30 80 18" stroke="var(--lk-steam)" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function LivingKitchen({
  state,
  mode = 'compact',
  compact,
  badgeOverride,
  titleOverride,
  captionOverride,
}: {
  state: KitchenSceneState;
  mode?: 'background' | 'compact' | 'wide';
  compact?: boolean;
  badgeOverride?: string;
  titleOverride?: string;
  captionOverride?: string;
}) {
  const { paused } = useSceneMotion();

  const baseMeta = KITCHEN_SCENE_META[state];
  const meta = {
    badge: badgeOverride ?? baseMeta.badge,
    title: titleOverride ?? baseMeta.title,
    caption: captionOverride ?? baseMeta.caption,
  };
  const resolvedMode =
    mode === 'background' ? 'background' : mode === 'wide' ? 'wide' : compact ? 'compact' : 'compact';

  if (resolvedMode === 'wide') {
    return (
      <section
        aria-label={`Kitchen scene: ${meta.title}`}
        data-kitchen-state={state}
        data-kitchen-mode="wide"
        data-paused={paused ? 'true' : 'false'}
        className={`lk-root lk-scene-bg ticket-stamp overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)]/95 shadow-sm ${paused ? 'scene-paused' : ''}`}
      >
        <div className="h-52 w-full overflow-hidden border-b border-[var(--border)] sm:h-64">
          <FullKitchenSvg state={state} wide />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="min-w-0">
            <span className="inline-block rounded bg-[var(--leaf)]/15 px-2.5 py-0.5 font-ticket text-xs font-bold uppercase tracking-wider text-[var(--leaf)]">
              ● {meta.badge}
            </span>
            <h2 className="mt-1 font-display text-lg font-bold text-[var(--ink)]">{meta.title}</h2>
            <p className="text-base text-[var(--ink-muted)]">{meta.caption}</p>
          </div>
        </div>
      </section>
    );
  }

  if (resolvedMode === 'background') {
    return (
      <>
        <div
          aria-hidden="true"
          data-scene="genie-kitchen"
          data-scene-backdrop="true"
          data-kitchen-state={state}
          data-kitchen-mode="background"
          data-paused={paused ? 'true' : 'false'}
          className={`lk-root lk-scene-bg pointer-events-none fixed inset-0 z-0 overflow-hidden ${paused ? 'scene-paused' : ''}`}
        >
          <FullKitchenSvg state={state} />
        </div>
        {/* Small unobtrusive live state caption (no animation toggle button) */}
        <div
          data-kitchen-caption={state}
          className="fixed bottom-[4.6rem] left-3 z-20 hidden max-w-[260px] flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]/85 px-2.5 py-2 shadow-sm backdrop-blur-md lg:bottom-4 lg:left-4 lg:flex"
        >
          <span className="w-fit rounded bg-[var(--leaf)]/15 px-1.5 py-0.5 font-ticket text-[9px] font-bold uppercase tracking-wider text-[var(--leaf)]">
            ● {meta.badge}
          </span>
          <p className="text-xs font-semibold leading-tight text-[var(--ink)]">{meta.title}</p>
          <p className="text-[11px] leading-snug text-[var(--ink-muted)]">{meta.caption}</p>
        </div>
        {/* Mobile non-overlapping status strip without blocking chat or ticket */}
        <div className="relative z-10 mx-3 mb-2 mt-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]/82 px-2.5 py-1.5 backdrop-blur-md lg:hidden">
          <div className="min-w-0 flex-1">
            <span className="font-ticket text-[9px] font-bold uppercase tracking-wider text-[var(--leaf)]">
              ● {meta.badge}
            </span>
            <p className="truncate text-[11px] font-semibold text-[var(--ink)]">{meta.title}</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <section
      aria-label={`Living Kitchen scene: ${meta.title}`}
      data-kitchen-state={state}
      data-kitchen-mode="compact"
      data-paused={paused ? 'true' : 'false'}
      className={`lk-root lk-scene-bg ticket-stamp overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)]/95 shadow-sm ${paused ? 'scene-paused' : ''}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center">
        <div className="h-32 w-full shrink-0 overflow-hidden border-b border-[var(--border)] sm:h-36 sm:w-[320px] sm:border-b-0 sm:border-r">
          <FullKitchenSvg state={state} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1 px-4 py-3">
          <span className="w-fit rounded bg-[var(--leaf)]/15 px-2 py-0.5 font-ticket text-[10px] font-bold uppercase tracking-wider text-[var(--leaf)]">
            ● {meta.badge}
          </span>
          <p className="font-display text-sm font-bold text-[var(--ink)] sm:text-base">
            {meta.title}
          </p>
          <p className="text-xs leading-snug text-[var(--ink-muted)]">{meta.caption}</p>
        </div>
      </div>
    </section>
  );
}
