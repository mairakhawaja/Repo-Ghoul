import type { SignalName, SignalResult, Signals } from '../types.js';
import { a11yStat, depsStat, lintStat, recencyStat, testsStat, todosStat } from './stats.js';

export const WEIGHTS: Record<SignalName, number> = {
  tests: 0.3,
  deps: 0.2,
  lint: 0.15,
  todos: 0.1,
  recency: 0.1,
  a11y: 0.15,
};

export interface StatsResult {
  stats: Partial<Record<SignalName, number>>;
  /** Reason for each signal that could not be checked. */
  unknown: Partial<Record<SignalName, string>>;
}

/** Turn each `ok` signal into a 0-100 stat and collect reasons for unknown ones. */
export function computeStats(signals: Signals): StatsResult {
  const out: StatsResult = { stats: {}, unknown: {} };
  const put = <T>(name: SignalName, r: SignalResult<T>, toStat: (v: T) => number): void => {
    if (r.status === 'ok') out.stats[name] = toStat(r.value);
    else out.unknown[name] = r.reason;
  };
  put('tests', signals.tests, testsStat);
  put('deps', signals.deps, depsStat);
  put('lint', signals.lint, lintStat);
  put('todos', signals.todos, todosStat);
  put('recency', signals.recency, recencyStat);
  put('a11y', signals.a11y, a11yStat);
  return out;
}

/**
 * Weighted average of the stats that are present, with weights renormalized.
 * Returns null when there are no stats at all.
 */
export function computeHealth(stats: Partial<Record<SignalName, number>>): number | null {
  let weighted = 0;
  let total = 0;
  for (const name of Object.keys(WEIGHTS) as SignalName[]) {
    const stat = stats[name];
    if (stat === undefined) continue;
    weighted += stat * WEIGHTS[name];
    total += WEIGHTS[name];
  }
  if (total === 0) return null;
  return Math.round(weighted / total);
}
