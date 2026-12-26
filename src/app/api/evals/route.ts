import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-dynamic';

function readJsonIfExists(filePath: string) {
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export async function GET() {
  const evalsDir = path.resolve(process.cwd(), 'evals');
  const latest = readJsonIfExists(path.join(evalsDir, 'latest-report.json'));
  const v2 = readJsonIfExists(path.join(evalsDir, 'report-v2-phase5.json'));
  const baseline = readJsonIfExists(path.join(evalsDir, 'report-v1-baseline.json'));
  const mtRetest = readJsonIfExists(path.join(evalsDir, 'report-mt-retest-2026-12-26.json'));
  return Response.json(
    { latest, v2, baseline, mtRetest },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    },
  );
}
