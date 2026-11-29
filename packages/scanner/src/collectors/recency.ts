import type { SignalResult } from '@repo-ghoul/core';
import { run } from '../exec.js';

const DAY_MS = 86_400_000;

export type RecencyValue = { daysSinceLastCommit: number };

/** Days since the last commit, from `git log -1`. `now` is passed in so results are testable. */
export async function collectRecency(cwd: string, now: Date): Promise<SignalResult<RecencyValue>> {
  const r = await run('git', ['log', '-1', '--format=%cI'], { cwd });
  if (r.spawnError) return { status: 'unknown', reason: `git is not available: ${r.spawnError}` };
  const iso = r.stdout.trim();
  if (r.code !== 0 || iso === '') {
    return { status: 'unknown', reason: 'not a git repository, or it has no commits yet' };
  }
  const when = new Date(iso).getTime();
  if (Number.isNaN(when)) return { status: 'unknown', reason: `unreadable commit date: ${iso}` };
  const days = Math.max(0, Math.floor((now.getTime() - when) / DAY_MS));
  return { status: 'ok', value: { daysSinceLastCommit: days } };
}
