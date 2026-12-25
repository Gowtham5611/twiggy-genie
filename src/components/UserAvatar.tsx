'use client';

export const PRESET_AVATARS = ['chef', 'dosa', 'chilli', 'bowl', 'pot', 'scooter'] as const;
export type PresetAvatarId = (typeof PRESET_AVATARS)[number];

export function PresetAvatarArt({ id }: { id: string }) {
  switch (id) {
    case 'dosa':
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full" fill="none">
          <rect width="40" height="40" rx="20" fill="#f7e3bd" />
          <ellipse cx="20" cy="27" rx="13" ry="5" fill="#1e5e39" />
          <path d="M8 25 L29 12 L32 18 L12 29 Z" fill="#c98521" stroke="#1b1917" strokeWidth="1.4" />
          <circle cx="15" cy="14" r="3" fill="#fffaf0" stroke="#1b1917" strokeWidth="1" />
        </svg>
      );
    case 'chilli':
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full" fill="none">
          <rect width="40" height="40" rx="20" fill="#fae1df" />
          <path d="M27 11 C24 22 18 28 11 30 C13 24 17 18 22 12 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="1.5" />
          <path d="M25 10 C27 6 31 6 32 9" stroke="#1e5e39" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'bowl':
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full" fill="none">
          <rect width="40" height="40" rx="20" fill="#e2efe7" />
          <path d="M8 20 C8 28 13 31 20 31 C27 31 32 28 32 20 Z" fill="#1b1917" />
          <ellipse cx="20" cy="20" rx="12" ry="4" fill="#c98521" />
          <circle cx="17" cy="19" r="2" fill="#1e5e39" />
          <circle cx="24" cy="20" r="1.8" fill="#b8291e" />
        </svg>
      );
    case 'pot':
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full" fill="none">
          <rect width="40" height="40" rx="20" fill="#f3ebd9" />
          <rect x="10" y="16" width="20" height="14" rx="4" fill="#b8291e" stroke="#1b1917" strokeWidth="1.4" />
          <rect x="8" y="13" width="24" height="4" rx="2" fill="#d8cebe" stroke="#1b1917" strokeWidth="1.2" />
          <path d="M16 11 Q18 8 16 6 M24 11 Q26 8 24 6" stroke="#524b42" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'scooter':
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full" fill="none">
          <rect width="40" height="40" rx="20" fill="#f5e6c8" />
          <rect x="9" y="16" width="9" height="8" rx="2" fill="#b8291e" />
          <path d="M14 25 L26 25 L29 18" stroke="#1b1917" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="14" cy="28" r="4" fill="#fffaf0" stroke="#1b1917" strokeWidth="1.8" />
          <circle cx="27" cy="28" r="4" fill="#fffaf0" stroke="#1b1917" strokeWidth="1.8" />
        </svg>
      );
    case 'chef':
    default:
      return (
        <svg viewBox="0 0 40 40" className="h-full w-full" fill="none">
          <rect width="40" height="40" rx="20" fill="#ece3d3" />
          <path d="M12 22 C8 21 8 14 13 13 C14 8 26 8 27 13 C32 14 32 21 28 22 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="1.4" />
          <rect x="13" y="22" width="14" height="5" rx="1.5" fill="#d8cebe" stroke="#1b1917" strokeWidth="1.2" />
          <circle cx="17" cy="30" r="1.4" fill="#1b1917" />
          <circle cx="23" cy="30" r="1.4" fill="#1b1917" />
        </svg>
      );
  }
}

export function UserAvatar({
  preset,
  hasUpload,
  size = 28,
  cacheKey,
}: {
  preset?: string | null;
  hasUpload?: boolean;
  size?: number;
  cacheKey?: string | number;
}) {
  const style = { width: size, height: size };
  if (hasUpload) {
    const src = cacheKey ? `/api/auth/avatar?v=${cacheKey}` : '/api/auth/avatar';
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt="Your avatar"
        style={style}
        className="shrink-0 rounded-full border border-[var(--border)] object-cover"
      />
    );
  }
  return (
    <span
      style={style}
      className="inline-flex shrink-0 overflow-hidden rounded-full border border-[var(--border)]"
      aria-hidden="true"
    >
      <PresetAvatarArt id={preset || 'chef'} />
    </span>
  );
}
