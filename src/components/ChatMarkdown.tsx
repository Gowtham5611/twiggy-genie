'use client';

import type { ReactNode } from 'react';
import { stripDishIds } from '@/lib/format-reply';

function renderInline(line: string, keyPrefix: string): ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|(?<![A-Za-z0-9])_[^_\n]+_(?![A-Za-z0-9])|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    const key = `${keyPrefix}_${i}`;
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={key} className="font-semibold text-[var(--ink)]">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (
      ((tok.startsWith('*') && tok.endsWith('*')) || (tok.startsWith('_') && tok.endsWith('_'))) &&
      tok.length > 2
    ) {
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

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx]!.trim();
    if (!line) {
      flushList(idx);
      continue;
    }

    // Markdown table block: header | sep | rows...
    if (
      line.startsWith('|') &&
      line.endsWith('|') &&
      idx + 1 < lines.length &&
      /^\|[\s:|-]+\|$/.test(lines[idx + 1]!.trim())
    ) {
      flushList(idx);
      const parseRow = (r: string) =>
        r
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseRow(line);
      const rows: string[][] = [];
      let j = idx + 2;
      while (j < lines.length && lines[j]!.trim().startsWith('|') && lines[j]!.trim().endsWith('|')) {
        rows.push(parseRow(lines[j]!));
        j++;
      }
      blocks.push(
        <div key={`tbl_${idx}`} className="my-2 w-full max-w-full overflow-x-auto rounded-md border border-[var(--border)]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-[var(--paper-elevated)] font-ticket text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              <tr>
                {headers.map((h, hi) => (
                  <th key={`th_${idx}_${hi}`} className="border-b border-[var(--border)] px-2.5 py-1.5 font-semibold">
                    {renderInline(h, `th_${idx}_${hi}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={`tr_${idx}_${ri}`} className="border-b border-[var(--border)] last:border-b-0">
                  {row.map((cell, ci) => (
                    <td key={`td_${idx}_${ri}_${ci}`} className="px-2.5 py-1.5 align-top">
                      {renderInline(cell, `td_${idx}_${ri}_${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      idx = j - 1;
      continue;
    }

    const bulletMatch = /^[-*•]\s+(.+)$/.exec(line);
    const numMatch = /^\d+\.\s+(.+)$/.exec(line);
    if (bulletMatch || numMatch) {
      listItems.push(
        <li key={`li_${idx}`} className="leading-relaxed">
          {renderInline((bulletMatch?.[1] ?? numMatch?.[1] ?? '').trim(), `l_${idx}`)}
        </li>,
      );
      continue;
    }
    flushList(idx);
    if (/^###?\s+/.test(line)) {
      blocks.push(
        <p key={`h_${idx}`} className="mt-2 font-display text-sm font-bold text-[var(--ink)]">
          {renderInline(line.replace(/^###?\s+/, ''), `h_${idx}`)}
        </p>,
      );
      continue;
    }
    blocks.push(
      <p key={`p_${idx}`} className={idx > 0 ? 'mt-1.5 leading-relaxed' : 'leading-relaxed'}>
        {renderInline(line, `p_${idx}`)}
      </p>,
    );
  }

  flushList(lines.length);
  return <div className="space-y-0.5 text-base">{blocks}</div>;
}
