'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/genie', label: 'Genie' },
  { href: '/profile', label: 'Profile' },
  { href: '/login', label: 'Log in' },
  { href: '/signup', label: 'Sign up' },
];

export function Navbar() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--paper)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[var(--chilli)] text-xs font-bold text-white">
            T
          </span>
          Twiggy Genie
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--paper-elevated)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
