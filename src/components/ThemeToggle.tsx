'use client';

import { useEffect, useState } from 'react';

type ThemeMode = 'system' | 'light' | 'dark';

function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === 'system') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', mode);
  }
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>('system');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('twiggy_theme') as ThemeMode | null;
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setMode(saved);
        applyTheme(saved);
      }
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  function select(next: ThemeMode) {
    setMode(next);
    applyTheme(next);
    try {
      localStorage.setItem('twiggy_theme', next);
    } catch {
      // Ignore storage errors
    }
  }

  if (compact) {
    const order: ThemeMode[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(mode) + 1) % order.length]!;
    const label = mode === 'light' ? '☀' : mode === 'dark' ? '☾' : '◐';
    return (
      <button
        type="button"
        onClick={() => select(next)}
        aria-label={`Theme: ${mode}. Click to switch to ${next}.`}
        title={`Theme: ${mode} (click for ${next})`}
        data-testid="theme-toggle-compact"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--paper-elevated)] font-ticket text-xs text-[var(--ink)] hover:border-[var(--ink)]"
      >
        {label}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme"
      data-testid="theme-toggle"
      className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--paper-elevated)] p-0.5 font-ticket text-[10px]"
    >
      {(['light', 'dark', 'system'] as ThemeMode[]).map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => select(opt)}
          aria-pressed={mode === opt}
          className={`rounded px-2 py-1 uppercase transition-colors ${
            mode === opt
              ? 'bg-[var(--ink)] text-[var(--paper)] font-semibold'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          {opt === 'light' ? '☀' : opt === 'dark' ? '☾' : 'Auto'}
        </button>
      ))}
    </div>
  );
}
