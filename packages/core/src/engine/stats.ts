import type { Signals } from '../types.js';

type Ok<K extends keyof Signals> = Extract<Signals[K], { status: 'ok' }>['value'];

/** Clamp to 0-100 and round to an integer. Non-finite input scores 0. */
export function toStat(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round(Math.min(100, Math.max(0, n)));
}

export function testsStat({ passed, failed }: Ok<'tests'>): number {
  const total = passed + failed;
  if (total === 0) return 40; // no tests at all
  return toStat(100 - (100 * failed) / total);
}

export function depsStat({ outdated, moderate, high, critical }: Ok<'deps'>): number {
  return toStat(100 - 4 * outdated - 10 * moderate - 20 * high - 30 * critical);
}

export function lintStat({ errors, warnings }: Ok<'lint'>): number {
  return toStat(100 - 5 * errors - warnings);
}

export function todosStat({ count }: Ok<'todos'>): number {
  return toStat(100 - 4 * count);
}

/** 100 up to 3 days, falling linearly to 0 at 60 days. */
export function recencyStat({ daysSinceLastCommit }: Ok<'recency'>): number {
  if (daysSinceLastCommit <= 3) return 100;
  if (daysSinceLastCommit >= 60) return 0;
  return toStat(100 - ((daysSinceLastCommit - 3) * 100) / 57);
}

export function a11yStat({ critical, serious, moderate, minor }: Ok<'a11y'>): number {
  return toStat(100 - 15 * critical - 10 * serious - 5 * moderate - 2 * minor);
}
