'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const COLUMNS = [
  {
    heading: 'Order',
    links: [
      { label: 'Genie', href: '/genie', external: false },
      { label: 'Explore', href: '/explore', external: false },
      { label: 'Group', href: '/group', external: false },
      { label: 'Orders', href: '/orders', external: false },
    ],
  },
  {
    heading: 'Account',
    links: [
      { label: 'Profile', href: '/profile', external: false },
      { label: 'Log in', href: '/login', external: false },
      { label: 'Sign up', href: '/signup', external: false },
    ],
  },
  {
    heading: 'Developers',
    links: [
      { label: 'Connect MCP', href: '/connect', external: false },
      { label: 'Evals', href: '/evals', external: false },
      {
        label: 'GitHub repo',
        href: 'https://github.com/Gowtham5611/twiggy-genie',
        external: true,
      },
      {
        label: 'ARCHITECTURE.md',
        href: 'https://github.com/Gowtham5611/twiggy-genie/blob/main/ARCHITECTURE.md',
        external: true,
      },
    ],
  },
] as const;

export function Footer() {
  const pathname = usePathname();
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const onVis = () => setTabHidden(document.visibilityState === 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);

    let observer: IntersectionObserver | null = null;
    if (ref.current && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
        { threshold: 0.05 },
      );
      observer.observe(ref.current);
    } else {
      setVisible(true);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      observer?.disconnect();
    };
  }, []);

  // Keep Genie completely full-screen with no footer.
  if (pathname?.startsWith('/genie')) return null;

  const paused = !visible || tabHidden;

  return (
    <footer
      ref={ref}
      data-testid="site-footer"
      data-paused={paused ? 'true' : 'false'}
      className={`relative z-10 mt-12 overflow-hidden border-t border-[var(--border)] bg-[var(--paper-elevated)] text-[var(--ink)] ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <h2 className="font-ticket text-xs font-bold uppercase tracking-widest text-[var(--ink-muted)]">
                {col.heading}
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--ink)] transition-colors hover:text-[var(--chilli)]"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-[var(--ink)] transition-colors hover:text-[var(--chilli)]"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-dashed border-[var(--border)] pt-6 text-sm text-[var(--ink-muted)]">
          <p>Built by Gowtham R · © 2026 · Demo project, no real orders or payments</p>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/Gowtham5611"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Gowtham R on GitHub"
              className="rounded-md border border-[var(--border)] bg-[var(--paper)] p-2 text-[var(--ink)] transition-colors hover:border-[var(--chilli)] hover:text-[var(--chilli)]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.06 11.06 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
              </svg>
            </a>
            <a
              href="https://linkedin.com/in/gowtham-r-837a762a8"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Gowtham R on LinkedIn"
              className="rounded-md border border-[var(--border)] bg-[var(--paper)] p-2 text-[var(--ink)] transition-colors hover:border-[var(--chilli)] hover:text-[var(--chilli)]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5ZM.5 8h4v14h-4V8Zm7 0h3.84v1.91h.05c.53-1.01 1.84-2.07 3.79-2.07 4.05 0 4.8 2.67 4.8 6.13V22h-4v-7.03c0-1.68-.03-3.83-2.34-3.83-2.34 0-2.7 1.83-2.7 3.71V22h-4V8Z" />
              </svg>
            </a>
            <a
              href="mailto:gowthammysonrgr@gmail.com"
              aria-label="Email Gowtham R"
              className="rounded-md border border-[var(--border)] bg-[var(--paper)] p-2 text-[var(--ink)] transition-colors hover:border-[var(--chilli)] hover:text-[var(--chilli)]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 6-10 7L2 6" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Large faded wordmark with slow food animation strictly behind it */}
      <div className="relative overflow-hidden border-t border-[var(--border)]/60 pb-20 pt-6 sm:py-8 md:pb-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-around opacity-20"
        >
          <svg viewBox="0 0 80 80" className="footer-food-a h-16 w-16 sm:h-20 sm:w-20" fill="none">
            <ellipse cx="40" cy="54" rx="28" ry="10" fill="#1e5e39" />
            <path d="M12 48 L58 20 L66 36 L20 58 Z" fill="#d9942a" />
          </svg>
          <svg viewBox="0 0 80 80" className="footer-food-b hidden h-16 w-16 sm:block sm:h-20 sm:w-20" fill="none">
            <path d="M14 40 C14 60 26 66 40 66 C54 66 66 60 66 40 Z" fill="#b8291e" />
            <path d="M18 38 Q30 22 40 38 T62 36" stroke="#f2b959" strokeWidth="5" strokeLinecap="round" />
          </svg>
          <svg viewBox="0 0 80 80" className="footer-food-a h-14 w-14 sm:h-20 sm:w-20" fill="none" style={{ animationDelay: '1.2s' }}>
            <circle cx="40" cy="40" r="22" fill="#e07a24" />
            <circle cx="34" cy="36" r="5" fill="#fffaf0" />
            <circle cx="48" cy="44" r="4" fill="#1e5e39" />
          </svg>
        </div>

        <p
          aria-hidden="true"
          className="relative z-10 select-none text-center font-display text-[13vw] font-extrabold leading-none tracking-tight text-[var(--ink)] opacity-[0.07] sm:text-8xl lg:text-[9rem]"
        >
          TwiggyGenie
        </p>
      </div>
    </footer>
  );
}
