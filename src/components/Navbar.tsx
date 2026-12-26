'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { UserAvatar } from '@/components/UserAvatar';
import { clearClientSessionCache, getClientSession } from '@/lib/client-auth';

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

interface HeaderUser {
  name: string;
  email: string;
  city: string;
  diet: string;
  allergens: string[];
  avatar_preset?: string | null;
  has_avatar_upload?: boolean;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<HeaderUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    void getClientSession(false).then((sess) => {
      if (!active) return;
      setUser(sess.authenticated ? (sess.user as unknown as HeaderUser) : null);
    });
    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      clearClientSessionCache();
      setUser(null);
      setOpen(false);
      router.push('/');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const isJudge = user?.email?.endsWith('@judge.twiggy.local');
  const shortBadge = isJudge
    ? 'Judge Demo'
    : (user?.name?.split(' ')[0] ?? user?.email?.split('@')[0] ?? 'Signed in');

  return (
    <>
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[var(--border)] bg-[var(--paper)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 font-display text-lg font-bold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chilli)]"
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
                className={`rounded-md px-2 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--chilli)] ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--paper-elevated)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {user ? (
            <div className="ml-2 flex items-center gap-1.5">
              <Link
                href="/profile"
                data-testid="header-user-badge"
                className="flex items-center gap-1.5 rounded-full border border-[var(--leaf)]/50 bg-[var(--leaf)]/10 py-0.5 pl-1 pr-2.5 font-ticket text-[11px] font-semibold text-[var(--leaf)]"
              >
                <UserAvatar preset={user.avatar_preset} hasUpload={user.has_avatar_upload} size={22} />
                <span>{shortBadge}</span>
                <span className="hidden text-[10px] opacity-80 lg:inline">
                  · {user.diet}
                </span>
              </Link>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-muted)] hover:border-[var(--chilli)] hover:text-[var(--chilli)] disabled:opacity-50"
              >
                Log out
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="ml-2 rounded-md border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--ink)]"
            >
              Log in
            </Link>
          )}
          <div className="ml-1.5 shrink-0">
            <ThemeToggle compact />
          </div>
        </nav>

        {/* Mobile auth badge + theme + toggle */}
        <div className="flex items-center gap-1.5 md:hidden">
          <ThemeToggle compact />
          {user && (
            <Link
              href="/profile"
              data-testid="header-user-badge-mobile"
              className="flex items-center gap-1 rounded-full border border-[var(--leaf)]/50 bg-[var(--leaf)]/10 py-0.5 pl-0.5 pr-2 font-ticket text-[10px] font-bold text-[var(--leaf)]"
            >
              <UserAvatar preset={user.avatar_preset} hasUpload={user.has_avatar_upload} size={20} />
              <span>{shortBadge}</span>
            </Link>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-label="Toggle navigation menu"
            onClick={() => setOpen((v) => !v)}
            className="rounded-md border border-[var(--border)] px-2.5 py-1.5 font-ticket text-xs"
          >
            {open ? 'CLOSE' : 'MENU'}
          </button>
        </div>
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
          {user ? (
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="rounded-md border border-[var(--chilli)]/50 px-3 py-1.5 text-sm font-semibold text-[var(--chilli)]"
            >
              Log out ({shortBadge})
            </button>
          ) : (
            <>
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
            </>
          )}
          <div className="w-full pt-1">
            <ThemeToggle />
          </div>
        </nav>
      )}
    </header>
    <div className="h-[57px] shrink-0" aria-hidden="true" />
    </>
  );
}
