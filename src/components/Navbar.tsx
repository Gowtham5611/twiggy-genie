'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/genie', label: 'Genie' },
  { href: '/explore', label: 'Explore' },
  { href: '/group', label: 'Group' },
  { href: '/orders', label: 'Orders' },
  { href: '/connect', label: 'Connect' },
  { href: '/evals', label: 'Evals' },
  { href: '/profile', label: 'Profile' },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--paper)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-display text-lg font-bold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chilli)]"
        >
          <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-[var(--chilli)] text-xs font-bold text-white">
            T
          </span>
          Twiggy Genie
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chilli)] ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--paper-elevated)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/login"
            className="ml-2 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--ink)]"
          >
            Log in
          </Link>
        </nav>

        {/* Mobile toggle */}
        <button
          type="button"
          aria-expanded={open}
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((v) => !v)}
          className="rounded-md border border-[var(--border)] px-2.5 py-1.5 font-ticket text-xs md:hidden"
        >
          {open ? 'CLOSE' : 'MENU'}
        </button>
      </div>

      {open && (
        <nav
          aria-label="Mobile"
          className="flex flex-wrap gap-1.5 border-t border-[var(--border)] bg-[var(--paper-elevated)] px-4 py-3 md:hidden"
        >
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'border border-[var(--border)] text-[var(--ink)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm font-semibold text-[var(--chilli)]"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            onClick={() => setOpen(false)}
            className="rounded-md bg-[var(--ink)] px-3 py-1.5 text-sm font-semibold text-[var(--paper)]"
          >
            Sign up
          </Link>
        </nav>
      )}
    </header>
  );
}
