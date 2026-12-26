'use client';

import { useEffect, useState } from 'react';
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
    caption: 'Pots simmer gently while our chefs prep fresh stations for your ticket.',
    badge: 'IDLE',
  },
  searching: {
    title: 'Reading Recipe Cards',
    caption: 'Head chef reviews open restaurant menus for matching dishes.',
    badge: 'SEARCHING',
  },
  safety_check: {
    title: 'Safety Inspection',
    caption: 'Chef checks every ingredient and bins blocked allergens.',
    badge: 'SAFETY CHECK',
  },
  added_to_cart: {
    title: 'Dish on Tray',
    caption: 'Safe dish plated onto your tray — server updated your ticket.',
    badge: 'IN CART',
  },
  preview: {
    title: 'Ticket on the Rail',
    caption: 'Order preview clipped on the brass rail, awaiting your stamp.',
    badge: 'PREVIEW',
  },
  approved_placed: {
    title: 'Order Up!',
    caption: 'Service bell rings — your approved order is live in the kitchen.',
    badge: 'Placed',
  },
  accepted: {
    title: 'Chef Ties the Apron',
    caption: 'Kitchen accepted your ticket and is warming stations.',
    badge: 'Accepted',
  },
  preparing: {
    title: 'Tossing the Wok',
    caption: 'Flames glow high while the head chef tosses your dish fresh.',
    badge: 'PREPARING',
  },
  out_for_delivery: {
    title: 'Scooter Passing By',
    caption: 'Rider glides past the kitchen window toward your address.',
    badge: 'OUT FOR DELIVERY',
  },
  delivered: {
    title: 'Served Hot',
    caption: 'Silver cloche lifts off your steaming delivered dish.',
    badge: 'DELIVERED',
  },
};

function KitchenDefs() {
  return (
    <defs>
      {/* Subtle Ceramic Subway Tile */}
      <pattern id="lkTileV2" width="76" height="36" patternUnits="userSpaceOnUse">
        <rect width="76" height="36" fill="var(--lk-tile)" />
        <path d="M0 18H76M0 36H76M38 0V18M0 18V36M76 18V36" stroke="var(--lk-mortar)" strokeWidth="1.2" opacity="0.7" />
        <rect x="2" y="2" width="34" height="14" rx="1.5" fill="#ffffff" opacity="0.06" />
        <rect x="40" y="20" width="34" height="14" rx="1.5" fill="#ffffff" opacity="0.04" />
      </pattern>

      <linearGradient id="lkWallV2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--lk-wall-top)" />
        <stop offset="65%" stopColor="var(--lk-wall)" />
        <stop offset="100%" stopColor="var(--lk-counter-front)" stopOpacity="0.2" />
      </linearGradient>
      <linearGradient id="lkSkyV2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--lk-sky-top)" />
        <stop offset="100%" stopColor="var(--lk-sky-bot)" />
      </linearGradient>
      <linearGradient id="lkCounterTopV2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--lk-counter-hi)" />
        <stop offset="100%" stopColor="var(--lk-counter)" />
      </linearGradient>
      <linearGradient id="lkCounterFrontV2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--lk-counter-front)" />
        <stop offset="100%" stopColor="var(--lk-cab)" />
      </linearGradient>
      <linearGradient id="lkLampConeV2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--lk-glow)" stopOpacity="var(--lk-glow-op)" />
        <stop offset="65%" stopColor="var(--lk-glow)" stopOpacity="0.05" />
        <stop offset="100%" stopColor="var(--lk-glow)" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="lkStoveGlowV2" cx="50%" cy="55%" r="55%">
        <stop offset="0%" stopColor="#ff9438" stopOpacity="var(--lk-flame-op)" />
        <stop offset="48%" stopColor="#e85820" stopOpacity="0.24" />
        <stop offset="100%" stopColor="#e85820" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="lkSteelV2" x1="0" y1="0" x2="1" y2="0.3">
        <stop offset="0%" stopColor="#8d877e" />
        <stop offset="32%" stopColor="#f3eee6" />
        <stop offset="56%" stopColor="#d8d1c7" />
        <stop offset="100%" stopColor="#777168" />
      </linearGradient>
      <linearGradient id="lkBrassV2" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffe194" />
        <stop offset="46%" stopColor="#d69632" />
        <stop offset="100%" stopColor="#875512" />
      </linearGradient>
      <linearGradient id="lkCopperV2" x1="0" y1="0" x2="1" y2="0.2">
        <stop offset="0%" stopColor="#6f2f19" />
        <stop offset="36%" stopColor="#e38252" />
        <stop offset="68%" stopColor="#b8532a" />
        <stop offset="100%" stopColor="#5d2312" />
      </linearGradient>
      <linearGradient id="lkWoodV2" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--lk-shelf-hi)" />
        <stop offset="100%" stopColor="var(--lk-shelf)" />
      </linearGradient>
      <linearGradient id="lkCastIron" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#46403c" />
        <stop offset="55%" stopColor="#262220" />
        <stop offset="100%" stopColor="#171412" />
      </linearGradient>

      {/* Natural Skin Tone Gradients */}
      <linearGradient id="lkSkinA" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f2c49e" />
        <stop offset="65%" stopColor="#d99d73" />
        <stop offset="100%" stopColor="#be8057" />
      </linearGradient>
      <linearGradient id="lkSkinB" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#d69a70" />
        <stop offset="70%" stopColor="#b3734a" />
        <stop offset="100%" stopColor="#8e5430" />
      </linearGradient>
      <linearGradient id="lkSkinC" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#e8b38a" />
        <stop offset="70%" stopColor="#c98b60" />
        <stop offset="100%" stopColor="#a66b43" />
      </linearGradient>

      {/* Crisp Tailored Chef Coat Fabrics */}
      <linearGradient id="lkCoatWhite" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fffdf9" />
        <stop offset="60%" stopColor="#efe7d9" />
        <stop offset="100%" stopColor="#d4c7b4" />
      </linearGradient>
      <linearGradient id="lkCoatSage" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#356f4c" />
        <stop offset="65%" stopColor="#235237" />
        <stop offset="100%" stopColor="#173825" />
      </linearGradient>
      <linearGradient id="lkVestDark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#3c332d" />
        <stop offset="100%" stopColor="#1e1815" />
      </linearGradient>
      <linearGradient id="lkFlameOuter" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#d93818" />
        <stop offset="55%" stopColor="#ff7f24" />
        <stop offset="100%" stopColor="#ffd166" stopOpacity="0.1" />
      </linearGradient>
      <linearGradient id="lkFlameInner" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#ff9f38" />
        <stop offset="65%" stopColor="#fff0a6" />
        <stop offset="100%" stopColor="#ffffff" stopOpacity="0.2" />
      </linearGradient>

      <filter id="lkSoftShadow" x="-15%" y="-15%" width="130%" height="140%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#18120c" floodOpacity="0.22" />
      </filter>
      <filter id="lkGlowSoft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="8" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      <clipPath id="lkWindowClipV2">
        <rect x="78" y="138" width="336" height="236" rx="16" />
      </clipPath>
    </defs>
  );
}

function FullKitchenSvg({
  state,
  wide = false,
  compactMobile = false,
}: {
  state: KitchenSceneState;
  wide?: boolean;
  compactMobile?: boolean;
}) {
  const highFlame = state === 'preparing' || state === 'approved_placed';
  const viewBox = compactMobile
    ? '18 110 472 520'
    : wide
      ? '0 112 1440 500'
      : '0 0 1440 900';

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio={compactMobile ? 'xMidYMin slice' : wide ? 'xMidYMid slice' : 'xMidYMid slice'}
      className="h-full w-full"
      role="img"
      aria-label={KITCHEN_SCENE_META[state].caption}
      fill="none"
    >
      <KitchenDefs />

      {/* ── Plaster Wall & Soft Ceramic Tile Backsplash ── */}
      <rect x="0" y="0" width="1440" height="900" fill="url(#lkWallV2)" />
      <rect x="0" y="346" width="1440" height="234" fill="url(#lkTileV2)" opacity="0.92" />
      {/* Molding ledge with soft cast shadow */}
      <rect x="0" y="342" width="1440" height="7" fill="url(#lkWoodV2)" />
      <rect x="0" y="349" width="1440" height="10" fill="#18120c" opacity="0.08" />

      {/* ── Ambient Overhead Pendant Lamps & Volumetric Light Cones ── */}
      <g>
        <polygon points="245,76 30,570 460,570" fill="url(#lkLampConeV2)" />
        <line x1="245" y1="0" x2="245" y2="60" stroke="var(--lk-trim)" strokeWidth="2.4" opacity="0.7" />
        <path d="M204 82 C208 52 282 52 286 82 Z" fill="url(#lkCastIron)" />
        <ellipse cx="245" cy="82" rx="41" ry="7" fill="var(--lk-glow)" opacity="0.82" />
      </g>
      {!compactMobile && (
        <g>
          <polygon points="1210,80 1005,570 1415,570" fill="url(#lkLampConeV2)" opacity="0.9" />
          <line x1="1210" y1="0" x2="1210" y2="64" stroke="var(--lk-trim)" strokeWidth="2.4" opacity="0.7" />
          <path d="M1170 86 C1174 56 1246 56 1250 86 Z" fill="url(#lkCastIron)" />
          <ellipse cx="1210" cy="86" rx="40" ry="6.5" fill="var(--lk-glow)" opacity="0.76" />
        </g>
      )}

      {/* ── Kitchen Window (Left Stage) with Layered Cityscape & Passing Rider ── */}
      <g filter="url(#lkSoftShadow)">
        <rect x="66" y="126" width="360" height="260" rx="20" fill="url(#lkWoodV2)" />
        <g clipPath="url(#lkWindowClipV2)">
          <rect x="78" y="138" width="336" height="236" fill="url(#lkSkyV2)" />

          {/* Day sun & soft clouds */}
          <g className="lkb-day-only">
            <circle cx="348" cy="184" r="24" fill="#ffe6a1" opacity="0.92" />
            <circle cx="348" cy="184" r="38" fill="#ffe6a1" opacity="0.22" />
            <g fill="#fffdf8" opacity="0.72" className="lk-drift-a">
              <ellipse cx="158" cy="186" rx="34" ry="12" />
              <ellipse cx="186" cy="180" rx="22" ry="10" />
              <ellipse cx="282" cy="208" rx="26" ry="9" />
            </g>
          </g>

          {/* Night moon & stars */}
          <g className="lkb-night-only">
            <circle cx="346" cy="186" r="20" fill="#f9e6a2" />
            <circle cx="355" cy="180" r="17" fill="var(--lk-sky-top)" />
            <circle cx="118" cy="168" r="2" fill="#fff7d4" opacity="0.88" />
            <circle cx="176" cy="194" r="1.4" fill="#fff7d4" opacity="0.7" />
            <circle cx="236" cy="160" r="2" fill="#fff7d4" opacity="0.82" />
            <circle cx="294" cy="182" r="1.5" fill="#fff7d4" opacity="0.65" />
          </g>

          {/* Layered atmospheric skyline */}
          <g fill="var(--lk-city-far)" opacity="0.85">
            <rect x="76" y="276" width="48" height="100" rx="2" />
            <rect x="130" y="246" width="52" height="130" rx="2" />
            <rect x="188" y="266" width="42" height="110" rx="2" />
            <rect x="238" y="232" width="60" height="144" rx="2" />
            <rect x="306" y="256" width="48" height="120" rx="2" />
            <rect x="360" y="240" width="56" height="136" rx="2" />
          </g>
          <g fill="var(--lk-city-near)">
            <rect x="76" y="314" width="60" height="62" rx="2" />
            <rect x="148" y="294" width="48" height="82" rx="2" />
            <rect x="208" y="310" width="66" height="66" rx="2" />
            <rect x="284" y="298" width="54" height="78" rx="2" />
            <rect x="348" y="308" width="68" height="68" rx="2" />
          </g>
          <g className="lkb-night-only" fill="#ffd273" opacity="0.85">
            <rect x="142" y="260" width="6" height="9" rx="1" />
            <rect x="160" y="276" width="6" height="9" rx="1" />
            <rect x="252" y="248" width="7" height="10" rx="1" />
            <rect x="272" y="264" width="7" height="10" rx="1" />
            <rect x="260" y="286" width="7" height="10" rx="1" />
            <rect x="374" y="258" width="6" height="9" rx="1" />
            <rect x="162" y="312" width="6" height="8" rx="1" />
          </g>
          {/* Window road */}
          <rect x="76" y="352" width="340" height="24" fill="var(--lk-trim)" opacity="0.55" />

          {/* Delivery Scooter passing window on real out_for_delivery state */}
          {state === 'out_for_delivery' && (
            <g className="lkb-window-scooter">
              <polygon points="88,28 172,10 172,48" fill="#ffe599" opacity="0.42" />
              <g className="ap-rider-bounce">
                {/* Delivery bag */}
                <rect x="12" y="4" width="26" height="22" rx="4" fill="#b8291e" />
                <rect x="15" y="10" width="20" height="3" rx="1.5" fill="#fffaf0" opacity="0.7" />
                {/* Rider torso & helmet */}
                <path d="M44 9 C48 6 58 6 60 11 L64 26 L44 26 Z" fill="#1e5e39" />
                <circle cx="52" cy="0" r="8" fill="#f2b959" />
                <path d="M54 -2 L60 -1 L59 3 L54 3 Z" fill="#2b2623" />
                {/* Scooter body */}
                <path d="M24 30 L74 30 L84 18 L73 10" stroke="#f2b959" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M28 24 L42 24" stroke="#b8291e" strokeWidth="3.5" strokeLinecap="round" />
              </g>
              {/* Spinning spoked wheels resting on road */}
              <g transform="translate(32, 34)">
                <g className="ap-wheel">
                  <circle cx="0" cy="0" r="8" fill="#221e1c" />
                  <circle cx="0" cy="0" r="4.5" fill="#e6dfd5" />
                  <line x1="-4.5" y1="0" x2="4.5" y2="0" stroke="#524b42" strokeWidth="1.4" />
                  <line x1="0" y1="-4.5" x2="0" y2="4.5" stroke="#524b42" strokeWidth="1.4" />
                </g>
              </g>
              <g transform="translate(76, 34)">
                <g className="ap-wheel">
                  <circle cx="0" cy="0" r="8" fill="#221e1c" />
                  <circle cx="0" cy="0" r="4.5" fill="#e6dfd5" />
                  <line x1="-4.5" y1="0" x2="4.5" y2="0" stroke="#524b42" strokeWidth="1.4" />
                  <line x1="0" y1="-4.5" x2="0" y2="4.5" stroke="#524b42" strokeWidth="1.4" />
                </g>
              </g>
            </g>
          )}
        </g>
        {/* Clean wooden mullions + sill */}
        <line x1="246" y1="138" x2="246" y2="374" stroke="var(--lk-shelf)" strokeWidth="6" />
        <line x1="78" y1="262" x2="414" y2="262" stroke="var(--lk-shelf)" strokeWidth="5" />
        <rect x="58" y="376" width="376" height="15" rx="4" fill="url(#lkWoodV2)" />
        {/* Soft glass reflection diagonal */}
        <polygon points="94,140 132,140 94,250" fill="#ffffff" opacity="0.08" />
      </g>

      {/* ── Upper Shelving & Warm Kitchen Props (Desktop/Wide) ── */}
      {!compactMobile && (
        <>
          <g filter="url(#lkSoftShadow)">
            <rect x="478" y="218" width="268" height="13" rx="4" fill="url(#lkWoodV2)" />
            <rect x="502" y="231" width="10" height="16" rx="2" fill="var(--lk-trim)" opacity="0.55" />
            <rect x="708" y="231" width="10" height="16" rx="2" fill="var(--lk-trim)" opacity="0.55" />
            {/* Glass spice jars with glossy highlights */}
            <rect x="504" y="176" width="28" height="42" rx="7" fill="#e6a93c" opacity="0.92" />
            <rect x="509" y="182" width="5" height="30" rx="2.5" fill="#fffaf0" opacity="0.35" />
            <rect x="507" y="168" width="22" height="9" rx="3" fill="var(--lk-shelf)" />
            <rect x="542" y="182" width="26" height="36" rx="7" fill="#c94335" opacity="0.9" />
            <rect x="547" y="188" width="4" height="24" rx="2" fill="#fffaf0" opacity="0.3" />
            <rect x="545" y="174" width="20" height="9" rx="3" fill="var(--lk-shelf)" />
            <rect x="578" y="174" width="28" height="44" rx="7" fill="#3a7a52" opacity="0.9" />
            <rect x="583" y="180" width="4.5" height="31" rx="2" fill="#fffaf0" opacity="0.28" />
            <rect x="581" y="166" width="22" height="9" rx="3" fill="var(--lk-shelf)" />
            {/* Olive oil bottle */}
            <path d="M628 218 L628 176 C628 168 634 166 636 160 L636 148 L646 148 L646 160 C648 166 654 168 654 176 L654 218 Z" fill="#7d9d44" opacity="0.88" />
            <rect x="633" y="178" width="4" height="34" rx="2" fill="#fffaf0" opacity="0.28" />
            {/* Terracotta herb pot */}
            <path d="M680 200 L720 200 L713 218 L687 218 Z" fill="#c96b45" />
            <path d="M700 200 C686 184 684 170 694 168 C701 174 702 186 700 200 Z" fill="#2d7a4c" />
            <path d="M700 200 C712 182 720 174 714 166 C704 172 700 186 700 200 Z" fill="#4fa671" />
          </g>

          <g filter="url(#lkSoftShadow)">
            <rect x="1084" y="218" width="296" height="13" rx="4" fill="url(#lkWoodV2)" />
            <rect x="1118" y="231" width="10" height="16" rx="2" fill="var(--lk-trim)" opacity="0.55" />
            <rect x="1334" y="231" width="10" height="16" rx="2" fill="var(--lk-trim)" opacity="0.55" />
            <rect x="1116" y="172" width="30" height="46" rx="7" fill="#d98d29" opacity="0.92" />
            <rect x="1122" y="179" width="5" height="32" rx="2.5" fill="#fffaf0" opacity="0.32" />
            <rect x="1120" y="164" width="22" height="9" rx="3" fill="var(--lk-shelf)" />
            <rect x="1156" y="180" width="26" height="38" rx="7" fill="#f7f1e5" opacity="0.9" />
            <rect x="1159" y="172" width="20" height="9" rx="3" fill="#b8291e" />
            <path d="M1212 202 C1212 218 1260 218 1260 202 Z" fill="#fffaf0" />
            <path d="M1218 190 C1218 202 1254 202 1254 190 Z" fill="#e29d47" />
            <path d="M1298 192 L1344 192 L1336 218 L1306 218 Z" fill="#b95838" />
            <path d="M1321 192 C1304 172 1302 154 1314 150 C1324 158 1323 176 1321 192 Z" fill="#2d7a4c" />
            <path d="M1321 192 C1336 170 1344 156 1334 146 C1324 154 1321 174 1321 192 Z" fill="#52ad74" />
          </g>
        </>
      )}

      {/* ── Hanging Brass Utensil Rail (Clear of Chef Head/Neck!) & Clipped Preview Ticket ── */}
      <g>
        <rect x="64" y="400" width="122" height="7" rx="3.5" fill="url(#lkBrassV2)" />
        <circle cx="70" cy="403.5" r="4.5" fill="var(--lk-trim)" opacity="0.8" />
        <circle cx="180" cy="403.5" r="4.5" fill="var(--lk-trim)" opacity="0.8" />
        {/* Ladle */}
        <g transform="translate(86, 407)">
          <line x1="7" y1="0" x2="7" y2="50" stroke="url(#lkSteelV2)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M0 50 C0 64 16 64 16 50 Z" fill="url(#lkSteelV2)" />
        </g>
        {/* Spatula */}
        <g transform="translate(122, 407)">
          <line x1="9" y1="0" x2="9" y2="44" stroke="url(#lkSteelV2)" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="1" y="44" width="16" height="22" rx="3" fill="url(#lkSteelV2)" />
          <line x1="6" y1="50" x2="6" y2="60" stroke="#524b42" strokeWidth="1.5" opacity="0.5" />
          <line x1="12" y1="50" x2="12" y2="60" stroke="#524b42" strokeWidth="1.5" opacity="0.5" />
        </g>
        {/* Right brass rail holding preview ticket */}
        <rect x="330" y="400" width="122" height="7" rx="3.5" fill="url(#lkBrassV2)" />
        <circle cx="336" cy="403.5" r="4.5" fill="var(--lk-trim)" opacity="0.8" />
        <circle cx="446" cy="403.5" r="4.5" fill="var(--lk-trim)" opacity="0.8" />
        {/* Preview ticket clipped to brass rail */}
        {state === 'preview' && (
          <g transform="translate(342, 400)" filter="url(#lkSoftShadow)">
            <g className="lk-ticket-clip" style={{ transformOrigin: '48px 4px' }}>
              <rect x="4" y="10" width="92" height="86" rx="4" fill="#fffaf0" stroke="#d8cebe" strokeWidth="1.5" strokeDasharray="5 3" />
              <rect x="34" y="-3" width="32" height="16" rx="4" fill="url(#lkSteelV2)" />
              <rect x="18" y="28" width="64" height="7" rx="2" fill="#2c2420" opacity="0.88" />
              <rect x="18" y="42" width="46" height="5" rx="2" fill="#1e5e39" />
              <rect x="18" y="54" width="58" height="5" rx="2" fill="#d8cebe" />
              <rect x="18" y="68" width="42" height="8" rx="2" fill="#d69632" />
              <text x="50" y="89" textAnchor="middle" fontSize="8" fontFamily="monospace" fontWeight="700" fill="#b8291e">
                READY
              </text>
            </g>
          </g>
        )}
      </g>

      {/* ── STAFF #1: HEAD CHEF (Articulated Arms Physically Holding Wok Handle!) ── */}
      <g transform="translate(152, 316)" data-staff="head-chef">
        {/* Soft depth shadow behind torso */}
        <ellipse cx="90" cy="226" rx="70" ry="12" fill="#18120c" opacity="0.18" />
        <g className="ap-breathe-a">
          {/* Torso & Double-Breasted Linen Coat */}
          <path d="M24 228 C26 168 48 144 90 144 C132 144 154 168 156 228 Z" fill="url(#lkCoatWhite)" />
          {/* Tailored lapel shadow & double buttons */}
          <path d="M90 148 L90 228" stroke="#cfc1ac" strokeWidth="1.6" />
          <circle cx="80" cy="178" r="2.8" fill="#524b42" opacity="0.7" />
          <circle cx="100" cy="178" r="2.8" fill="#524b42" opacity="0.7" />
          <circle cx="80" cy="198" r="2.8" fill="#524b42" opacity="0.7" />
          <circle cx="100" cy="198" r="2.8" fill="#524b42" opacity="0.7" />
          {/* Crimson silk neckerchief */}
          <path d="M68 142 L90 168 L112 142 C104 136 76 136 68 142 Z" fill="#b8291e" />
          <path d="M84 160 L78 186 L90 176 L102 186 L96 160 Z" fill="#992017" />

          {/* Sculpted Neck */}
          <rect x="78" y="122" width="24" height="24" rx="10" fill="url(#lkSkinA)" />
          <ellipse cx="90" cy="128" rx="13" ry="6" fill="#9c623d" opacity="0.26" />

          {/* Head with Gentle Tilt */}
          <g className="ap-head-tilt-a">
            {/* Ears */}
            <circle cx="58" cy="100" r="8" fill="#d99d73" />
            <circle cx="122" cy="100" r="8" fill="#d99d73" />
            {/* Face contour */}
            <path d="M62 84 C62 62 118 62 118 84 C118 114 108 130 90 130 C72 130 62 114 62 84 Z" fill="url(#lkSkinA)" />
            {/* Soft warm cheek blush & stove light rim */}
            <ellipse cx="73" cy="108" rx="6.5" ry="3.5" fill="#d86f5e" opacity="0.34" />
            <ellipse cx="107" cy="108" rx="6.5" ry="3.5" fill="#ff9e4a" opacity="0.28" />
            {/* Dark side hair peeking beneath toque */}
            <path d="M60 80 C62 64 76 62 82 68 L64 88 Z" fill="#3b2820" />
            <path d="M120 80 C118 64 104 62 98 68 L116 88 Z" fill="#3b2820" />
            {/* Brows & Expressive Blinking Eyes */}
            <path d="M72 88 Q79 84 85 88" stroke="#3b2820" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M95 88 Q101 84 108 88" stroke="#3b2820" strokeWidth="2.2" strokeLinecap="round" />
            <g className="lk-blink" style={{ transformOrigin: '90px 95px' }}>
              <ellipse cx="79" cy="95" rx="3.4" ry="3.8" fill="#231c18" />
              <ellipse cx="101" cy="95" rx="3.4" ry="3.8" fill="#231c18" />
              <circle cx="80" cy="93.8" r="1.2" fill="#ffffff" />
              <circle cx="102" cy="93.8" r="1.2" fill="#ffffff" />
            </g>
            {/* Subtle nose bridge & smile */}
            <path d="M90 95 L88 106 L94 107" stroke="#ad7148" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M79 114 Q90 122 101 114" stroke="#8a4e35" strokeWidth="2.3" strokeLinecap="round" />

            {/* Pleated Classic Chef Toque Hat */}
            <path
              d="M54 68 C36 62 36 30 62 24 C68 6 112 6 118 24 C144 30 144 62 126 68 Z"
              fill="url(#lkCoatWhite)"
            />
            <path d="M72 28 C70 42 71 56 72 64 M90 22 L90 64 M108 28 C110 42 109 56 108 64" stroke="#dfd3be" strokeWidth="1.6" opacity="0.85" />
            <rect x="54" y="62" width="72" height="14" rx="4" fill="#efe7d9" />
            <rect x="54" y="72" width="72" height="4" rx="2" fill="#d1c2ac" />
          </g>

          {/* Left Relaxed Jointed Arm */}
          <path d="M36 156 C24 176 22 198 30 222 L52 222 C48 198 50 180 58 164 Z" fill="url(#lkCoatWhite)" />
          <ellipse cx="42" cy="224" rx="11" ry="9" fill="url(#lkSkinA)" />

          {/* Right Jointed Arm + Wok Unit (Physically Connected Handle & Hand!) */}
          <g className={highFlame ? 'ap-wok-arm-toss' : 'ap-wok-arm-idle'} style={{ transformOrigin: '136px 162px' }}>
            {/* Upper sleeve + rolled cuff */}
            <path d="M128 156 C148 164 166 178 184 190 L176 208 C156 198 138 188 122 174 Z" fill="url(#lkCoatWhite)" />
            <path d="M174 188 L190 198 L182 212 L166 202 Z" fill="#dfd3be" />
            {/* Forearm reaching right onto wok handle */}
            <path d="M184 194 L232 206 L228 220 L178 210 Z" fill="url(#lkSkinA)" />
            {/* Hand gripping wooden wok handle */}
            <path d="M226 202 C236 198 248 202 248 214 C248 222 238 226 226 222 Z" fill="url(#lkSkinA)" />

            {/* Cast-Iron Wok (mounted directly to chef's hand at 242,212!) */}
            {(state === 'idle' || state === 'searching' || state === 'preview' || state === 'preparing' || state === 'out_for_delivery') && (
              <g transform="translate(232, 166)">
                {/* Wooden handle held inside chef's fist */}
                <path d="M10 46 L52 38" stroke="#6f4627" strokeWidth="9" strokeLinecap="round" />
                <path d="M10 45 L46 39" stroke="#a66f42" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
                {/* Wok bowl sitting on the glowing gas burner */}
                <path d="M46 28 C46 58 70 72 100 72 C130 72 154 58 154 28 Z" fill="url(#lkCastIron)" />
                <ellipse cx="100" cy="28" rx="54" ry="10" fill="#3a332f" />
                <ellipse cx="100" cy="28" rx="46" ry="7" fill="#52463d" opacity="0.6" />
                {/* Sizzling tossed ingredients inside/above wok */}
                <circle cx="84" cy={highFlame ? 6 : 22} r="5" fill="#c94335" />
                <circle cx="104" cy={highFlame ? -2 : 19} r="4.8" fill="#3a8a56" />
                <circle cx="122" cy={highFlame ? 8 : 23} r="4.5" fill="#f2b959" />
                <ellipse cx="94" cy={highFlame ? 12 : 24} rx="5" ry="3" fill="#fffaf0" opacity="0.85" />
                {/* Multi-layered steam curls */}
                <path className="ap-steam-curl" d="M84 14 Q94 -4 84 -24" stroke="var(--lk-steam)" strokeWidth="4.5" strokeLinecap="round" opacity="0.4" />
                <path className="ap-steam-curl-b" d="M110 12 Q100 -8 110 -30" stroke="var(--lk-steam)" strokeWidth="4" strokeLinecap="round" opacity="0.35" />
                {highFlame && (
                  <>
                    <circle className="ap-ember" cx="92" cy="14" r="2.8" fill="#ffd166" />
                    <circle className="ap-ember" style={{ animationDelay: '0.55s' }} cx="116" cy="12" r="2.2" fill="#ff7b24" />
                  </>
                )}
              </g>
            )}
          </g>
        </g>

        {/* Searching: Flipping Recipe Cards */}
        {state === 'searching' && (
          <g transform="translate(154, 48)" filter="url(#lkSoftShadow)">
            <g className="lk-card-flip" style={{ transformOrigin: '34px 48px' }}>
              <rect x="0" y="6" width="68" height="84" rx="7" fill="#fffaf0" stroke="#e4d8c5" strokeWidth="1.5" />
              <rect x="10" y="18" width="48" height="7" rx="2" fill="#d69632" />
              <rect x="10" y="32" width="40" height="5" rx="2" fill="#d8cebe" />
              <rect x="10" y="42" width="32" height="5" rx="2" fill="#d8cebe" />
              <circle cx="20" cy="64" r="8" fill="#1e5e39" opacity="0.22" />
            </g>
            <g className="lk-card-flip lk-delay-1" style={{ transformOrigin: '78px 46px' }}>
              <rect x="44" y="0" width="68" height="88" rx="7" fill="#fffaf0" stroke="#e4d8c5" strokeWidth="1.5" />
              <rect x="54" y="12" width="48" height="7" rx="2" fill="#b8291e" />
              <rect x="54" y="26" width="44" height="5" rx="2" fill="#d8cebe" />
              <path d="M58 64 L66 72 L80 56" stroke="#1e5e39" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        )}
      </g>

      {/* ── Countertop, Warm Wood Apron & Shaker Cabinets ── */}
      <g>
        <rect x="0" y="542" width="1440" height="58" fill="url(#lkCounterTopV2)" />
        <rect x="0" y="598" width="1440" height="14" fill="var(--lk-counter-front)" />
        <rect x="0" y="612" width="1440" height="288" fill="url(#lkCounterFrontV2)" />
        {[40, 290, 540, 790, 1040, 1270].map((x) => (
          <g key={x}>
            <rect x={x} y="646" width="210" height="218" rx="10" fill="var(--lk-cab)" opacity="0.92" />
            <rect x={x + 18} y="664" width="174" height="182" rx="6" fill="none" stroke="var(--lk-trim)" strokeWidth="1.4" opacity="0.28" />
            <circle cx={x + 178} cy="726" r="5.5" fill="url(#lkBrassV2)" />
          </g>
        ))}
      </g>

      {/* ── Gas Range Stove & Multi-Layer Flames (Left Stage) ── */}
      <g transform="translate(274, 536)" filter="url(#lkSoftShadow)">
        <rect x="0" y="2" width="256" height="32" rx="6" fill="url(#lkCastIron)" />
        <ellipse cx="70" cy="14" rx="44" ry="9" fill="#171412" stroke="#574e47" strokeWidth="1.8" />
        <ellipse cx="182" cy="14" rx="48" ry="10" fill="#171412" stroke="#574e47" strokeWidth="1.8" />
        {/* Warm ambient fire glow */}
        <ellipse cx="182" cy="12" rx="92" ry="38" fill="url(#lkStoveGlowV2)" />
        <ellipse cx="70" cy="12" rx="52" ry="20" fill="url(#lkStoveGlowV2)" opacity="0.58" />
        {/* Layered dancing flames */}
        <g className={highFlame ? 'lkb-flame-high' : 'lkb-flame-idle'} style={{ transformOrigin: '182px 14px' }}>
          <path d="M148 15 Q156 -16 168 12 Q178 -24 188 10 Q198 -22 208 12 Q216 -10 222 15 Z" fill="url(#lkFlameOuter)" />
          <path d="M160 15 Q168 -4 182 12 Q196 -8 208 15 Z" fill="url(#lkFlameInner)" />
        </g>
        <circle cx="52" cy="26" r="4.5" fill="url(#lkBrassV2)" />
        <circle cx="92" cy="26" r="4.5" fill="url(#lkBrassV2)" />
        <circle cx="156" cy="26" r="4.5" fill="url(#lkBrassV2)" />
        <circle cx="204" cy="26" r="4.5" fill="url(#lkBrassV2)" />
      </g>

      {/* ── Simmering Copper Pot on Left Burner ── */}
      <g transform="translate(298, 492)" filter="url(#lkSoftShadow)">
        <path className="ap-steam-curl" d="M36 -2 Q48 -24 36 -48" stroke="var(--lk-steam)" strokeWidth="4.5" strokeLinecap="round" opacity="0.38" />
        <path className="ap-steam-curl-c" d="M62 -6 Q52 -28 62 -54" stroke="var(--lk-steam)" strokeWidth="3.8" strokeLinecap="round" opacity="0.3" />
        <circle className="boil-bubble" cx="30" cy="4" r="3.8" fill="#fffaf0" opacity="0.82" />
        <circle className="boil-bubble" style={{ animationDelay: '0.6s' }} cx="56" cy="6" r="4.2" fill="#fffaf0" opacity="0.78" />
        <rect x="6" y="16" width="82" height="44" rx="12" fill="url(#lkCopperV2)" />
        <rect x="0" y="10" width="94" height="9" rx="4.5" fill="url(#lkSteelV2)" />
        <rect x="34" y="2" width="26" height="8" rx="4" fill="url(#lkBrassV2)" />
      </g>

      {/* ── DESKTOP RIGHT STATION: Stockpot + STAFF #2 Prep Chef Chopping ── */}
      {!compactMobile && (
        <>
          <g transform="translate(1118, 474)" filter="url(#lkSoftShadow)">
            <path className="ap-steam-curl-b" d="M48 -4 Q60 -28 48 -52" stroke="var(--lk-steam)" strokeWidth="4.5" strokeLinecap="round" opacity="0.38" />
            <circle className="boil-bubble" cx="34" cy="6" r="4" fill="#fffaf0" opacity="0.8" />
            <circle className="boil-bubble" style={{ animationDelay: '0.7s' }} cx="60" cy="4" r="4.5" fill="#fffaf0" opacity="0.8" />
            <rect x="6" y="20" width="92" height="58" rx="14" fill="url(#lkCastIron)" />
            <rect x="0" y="12" width="104" height="11" rx="5.5" fill="url(#lkSteelV2)" />
            <rect x="36" y="2" width="32" height="10" rx="4" fill="#b8291e" />
          </g>

          {/* STAFF #2: Prep Chef with Jointed Chopping Arm */}
          <g transform="translate(1236, 336)" data-staff="prep-chef">
            <ellipse cx="76" cy="210" rx="60" ry="11" fill="#18120c" opacity="0.18" />
            <g className="ap-breathe-b">
              <path d="M22 212 C24 158 44 138 76 138 C108 138 128 158 130 212 Z" fill="url(#lkCoatSage)" />
              <path d="M56 140 L76 168 L96 140 Z" fill="#fffaf0" opacity="0.92" />
              <rect x="66" y="116" width="20" height="22" rx="9" fill="url(#lkSkinB)" />
              <g className="ap-head-tilt-b">
                <circle cx="52" cy="96" r="7" fill="#b3734a" />
                <circle cx="100" cy="96" r="7" fill="#b3734a" />
                <path d="M54 84 C54 62 98 62 98 84 C98 108 90 124 76 124 C62 124 54 108 54 84 Z" fill="url(#lkSkinB)" />
                <g className="lk-blink" style={{ transformOrigin: '76px 92px' }}>
                  <ellipse cx="67" cy="92" rx="2.8" ry="3.2" fill="#1f1713" />
                  <ellipse cx="85" cy="92" rx="2.8" ry="3.2" fill="#1f1713" />
                </g>
                <path d="M68 108 Q76 114 84 108" stroke="#61361c" strokeWidth="2.1" strokeLinecap="round" />
                {/* Fitted olive chef cap */}
                <path d="M48 74 C44 48 64 42 76 42 C88 42 108 48 104 74 Z" fill="#214f34" />
                <rect x="48" y="68" width="56" height="9" rx="4" fill="#183a26" />
              </g>
              {/* Jointed Right Arm Holding Chef's Knife Over Butcher Block */}
              <g className="ap-chop-arm" style={{ transformOrigin: '104px 154px' }}>
                <path d="M98 150 C110 162 118 176 108 190 L92 184 C96 172 92 162 84 156 Z" fill="url(#lkCoatSage)" />
                <path d="M96 184 L62 192 L60 202 L98 198 Z" fill="url(#lkSkinB)" />
                <circle cx="58" cy="197" r="7.5" fill="url(#lkSkinB)" />
                {/* Chef Knife held directly by hand */}
                <rect x="48" y="191" width="20" height="8" rx="3" fill="#4e3523" />
                <path d="M48 192 L2 195 L8 210 L48 202 Z" fill="url(#lkSteelV2)" />
              </g>
            </g>
          </g>

          {/* Butcher block with fresh sliced veg */}
          <g transform="translate(1248, 536)" filter="url(#lkSoftShadow)">
            <rect x="0" y="0" width="120" height="17" rx="5" fill="#d9a15a" />
            <rect x="0" y="11" width="120" height="6" rx="2" fill="#b47d3b" />
            <circle cx="28" cy="-4" r="7" fill="#c94335" />
            <circle cx="48" cy="-3" r="6" fill="#3a8a56" />
            <rect x="64" y="-7" width="12" height="7" rx="2" fill="#f2b959" />
          </g>

          {/* STAFF #3: Plating Chef at Far-Left Pass (Reaching Arm Rings Bell) */}
          <g transform="translate(8, 368)" data-staff="plating-chef">
            <g className="ap-breathe-c">
              <path d="M16 174 C18 130 36 112 64 112 C92 112 110 130 112 174 Z" fill="url(#lkCoatWhite)" />
              <path d="M48 114 L64 136 L80 114 Z" fill="#d69632" />
              <rect x="55" y="94" width="18" height="20" rx="8" fill="url(#lkSkinC)" />
              <circle cx="64" cy="80" r="23" fill="url(#lkSkinC)" />
              <g className="lk-blink" style={{ transformOrigin: '64px 79px' }}>
                <ellipse cx="56" cy="79" rx="2.4" ry="2.8" fill="#1f1713" />
                <ellipse cx="72" cy="79" rx="2.4" ry="2.8" fill="#1f1713" />
              </g>
              <path d="M56 90 Q64 96 72 90" stroke="#7d4a2b" strokeWidth="2" strokeLinecap="round" />
              <path d="M40 62 C34 46 44 28 64 28 C84 28 94 46 88 62 Z" fill="url(#lkCoatWhite)" />
              {/* Reaching arm tapping bell */}
              <g className="ap-bell-arm" style={{ transformOrigin: '86px 124px' }}>
                <path d="M84 122 L114 138 L108 150 L78 136 Z" fill="url(#lkCoatWhite)" />
                <circle cx="114" cy="144" r="7" fill="url(#lkSkinC)" />
              </g>
            </g>
            <g transform="translate(102, 148)">
              <g className="ap-bell-tap">
                <path d="M4 24 C4 8 32 8 32 24 Z" fill="url(#lkBrassV2)" />
                <rect x="0" y="24" width="36" height="5" rx="2" fill="#221e1c" />
              </g>
            </g>
          </g>

          {/* Midground Waiter Carrying Branded Kraft Takeaway Bags */}
          <g transform="translate(0, 488)" className="scene-desktop-only" data-staff="waiter">
            <g className="ap-waiter-stride">
              <ellipse cx="28" cy="68" rx="22" ry="5" fill="#18120c" opacity="0.2" />
              <g className="ap-arm-sway">
                <rect x="-12" y="34" width="24" height="30" rx="3" fill="#c98f54" />
                <rect x="42" y="30" width="26" height="34" rx="3" fill="#b8291e" />
                <path d="M47 30 C47 22 63 22 63 30" stroke="#fffaf0" strokeWidth="2" fill="none" />
              </g>
              <path d="M12 66 C14 36 42 36 44 66 Z" fill="url(#lkVestDark)" />
              <path d="M24 38 L28 50 L32 38 Z" fill="#fffaf0" />
              <circle cx="28" cy="20" r="12" fill="url(#lkSkinA)" />
              <path d="M16 18 C16 6 40 6 40 18 Z" fill="#2c201a" />
            </g>
          </g>
        </>
      )}

      {/* ── Real Order-State Props (Never Lost on Any Viewport!) ── */}
      {state === 'accepted' && (
        <g transform="translate(174, 492)" filter="url(#lkSoftShadow)">
          <g className="ap-breathe-a">
            <rect x="28" y="8" width="84" height="44" rx="8" fill="#1e5e39" />
            <path d="M46 24 C30 10 30 38 46 24 Z M94 24 C110 10 110 38 94 24 Z" fill="#f2b959" />
            <circle cx="70" cy="24" r="6" fill="#ffd984" />
            <path d="M68 30 L58 48 M72 30 L82 48" stroke="#f2b959" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
      )}

      {state === 'safety_check' && (
        <g transform="translate(56, 474)" filter="url(#lkSoftShadow)">
          <g className="lk-push-bin">
            <circle cx="28" cy="-14" r="14" fill="#b8291e" />
            <path d="M22 -20 L34 -8 M34 -20 L22 -8" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" />
          </g>
          <g transform="translate(72, -10)">
            <path d="M8 14 L82 14 L74 78 L16 78 Z" fill="#fffaf0" stroke="#b8291e" strokeWidth="2.4" />
            <rect x="2" y="4" width="86" height="12" rx="4" fill="#b8291e" />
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
        <g transform="translate(324, 486)" filter="url(#lkSoftShadow)">
          <ellipse cx="64" cy="58" rx="70" ry="12" fill="url(#lkSteelV2)" />
          <g className="lk-drop-in">
            <path d="M18 24 C18 46 38 54 64 54 C90 54 110 46 110 24 Z" fill="url(#lkCopperV2)" />
            <ellipse cx="64" cy="24" rx="46" ry="12" fill="#fffaf0" />
            <circle cx="52" cy="22" r="5" fill="#1e5e39" />
            <circle cx="76" cy="24" r="5" fill="#b8291e" />
            <circle cx="64" cy="18" r="4" fill="#f2b959" />
          </g>
        </g>
      )}

      {state === 'approved_placed' && (
        <g transform="translate(332, 478)" filter="url(#lkSoftShadow)">
          <g className="lk-bell-ring" style={{ transformOrigin: '60px 66px' }}>
            <path d="M12 60 C12 16 108 16 108 60 Z" fill="url(#lkBrassV2)" />
            <rect x="2" y="60" width="116" height="12" rx="5" fill="#221e1c" />
            <rect x="50" y="6" width="20" height="10" rx="4" fill="#b8291e" />
          </g>
          <path className="lk-wave" d="M-8 28 Q-22 14 -8 0" stroke="#b8291e" strokeWidth="3.2" strokeLinecap="round" />
          <path className="lk-wave lk-delay-1" d="M128 28 Q142 14 128 0" stroke="#b8291e" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {state === 'delivered' && (
        <g transform="translate(324, 476)" filter="url(#lkSoftShadow)">
          <ellipse cx="66" cy="66" rx="70" ry="11" fill="url(#lkSteelV2)" />
          <path d="M26 62 Q66 32 106 62 Z" fill="url(#lkCopperV2)" />
          <circle cx="56" cy="52" r="4" fill="#1e5e39" />
          <circle cx="78" cy="53" r="4" fill="#b8291e" />
          <g className="lk-cloche-lift">
            <path d="M14 54 C14 8 118 8 118 54 Z" fill="url(#lkSteelV2)" />
            <circle cx="66" cy="2" r="8" fill="url(#lkBrassV2)" />
          </g>
          <path className="ap-steam-curl" d="M52 44 Q58 24 52 10" stroke="var(--lk-steam)" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
          <path className="ap-steam-curl-b" d="M80 44 Q74 24 80 10" stroke="var(--lk-steam)" strokeWidth="3.5" strokeLinecap="round" opacity="0.35" />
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
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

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
          <FullKitchenSvg state={state} compactMobile={isPhone} />
        </div>

        {/* Desktop subtle live state caption */}
        <div
          data-kitchen-caption={state}
          className="fixed bottom-[4.6rem] left-3 z-20 hidden max-w-[260px] flex-col gap-1 rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]/88 px-2.5 py-2 shadow-sm backdrop-blur-md lg:bottom-4 lg:left-4 lg:flex"
        >
          <span className="w-fit rounded bg-[var(--leaf)]/15 px-1.5 py-0.5 font-ticket text-[9px] font-bold uppercase tracking-wider text-[var(--leaf)]">
            ● {meta.badge}
          </span>
          <p className="text-xs font-semibold leading-tight text-[var(--ink)]">{meta.title}</p>
          <p className="text-[11px] leading-snug text-[var(--ink-muted)]">{meta.caption}</p>
        </div>

        {/* Mobile non-overlapping status strip */}
        <div className="relative z-10 mx-3 mb-2 mt-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]/85 px-2.5 py-1.5 backdrop-blur-md lg:hidden">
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
