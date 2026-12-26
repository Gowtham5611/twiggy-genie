'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { clearClientSessionCache } from '@/lib/client-auth';

export function JudgeModeButton({ className = '' }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function launch() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch('/api/judge', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? 'Could not start Judge Mode.');
      clearClientSessionCache();
      router.push(json.redirect ?? '/genie?judge=1');
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to start demo.');
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={loading}
        onClick={() => void launch()}
        className={
          className ||
          'rounded-md bg-[var(--chilli)] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5 disabled:opacity-60'
        }
      >
        {loading ? 'Creating Demo Pass…' : 'Launch Judge Mode (90s Demo) →'}
      </button>
      {err && <span className="font-ticket text-[11px] text-[var(--chilli)]">{err}</span>}
    </div>
  );
}
