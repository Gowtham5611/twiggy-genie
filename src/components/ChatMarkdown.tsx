'use client';

import type { ReactNode } from 'react';
import { stripDishIds } from '@/lib/format-reply';

function renderInline(line: string, keyPrefix: string): ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    const key = `${keyPrefix}_${i}`;
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={key} className="font-semibold text-[var(--ink)]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={key} className="italic">
          {tok.slice(1, -1)}
        </em>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={key}
          className="rounded bg-[var(--paper-elevated)] px-1 py-0.5 font-ticket text-[12px]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <span key={key}>{tok}</span>;
  });
}

/**
 * Lightweight, XSS-safe React markdown renderer (no dangerouslySetInnerHTML).
 * Also strips internal dish/restaurant IDs (D0123, R007) from user-facing text.
 */
export function ChatMarkdown({ text }: { text: string }) {
  const clean = stripDishIds(text);
  const lines = clean.split('\n');
  const blocks: ReactNode[] = [];
  let listItems: ReactNode[] = [];

  const flushList = (idx: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul_${idx}`} className="my-1.5 list-disc space-y-1 pl-5">
          {listItems}
        </ul>,
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    const bulletMatch = /^[-*•]\s+(.+)$/.exec(line);
    const numMatch = /^\d+\.\s+(.+)$/.exec(line);
    if (bulletMatch || numMatch) {
      listItems.push(
        <li key={`li_${idx}`} className="leading-relaxed">
          {renderInline((bulletMatch?.[1] ?? numMatch?.[1] ?? '').trim(), `l_${idx}`)}
        </li>,
      );
      return;
    }
    flushList(idx);
    if (/^###?\s+/.test(line)) {
      blocks.push(
        <p key={`h_${idx}`} className="mt-2 font-display text-sm font-bold text-[var(--ink)]">
          {renderInline(line.replace(/^###?\s+/, ''), `h_${idx}`)}
        </p>,
      );
      return;
    }
    blocks.push(
      <p key={`p_${idx}`} className={idx > 0 ? 'mt-1.5 leading-relaxed' : 'leading-relaxed'}>
        {renderInline(line, `p_${idx}`)}
      </p>,
    );
  });

  flushList(lines.length);
  return <div className="space-y-0.5 text-sm">{blocks}</div>;
}
