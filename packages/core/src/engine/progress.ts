import type { SignalName, Signals, Stage } from '../types.js';

export const STAGE_AT_XP: ReadonlyArray<readonly [number, Stage]> = [
  [80, 'elder'],
  [30, 'cap'],
  [10, 'sprout'],
  [0, 'spore'],
];

/** Issue count per signal that is `ok`. Recency is not an issue count, so it is skipped. */
export function issuesOf(signals: Signals): Partial<Record<SignalName, number>> {
  const out: Partial<Record<SignalName, number>> = {};
  if (signals.tests.status === 'ok') out.tests = signals.tests.value.failed;
  if (signals.deps.status === 'ok') {
    const d = signals.deps.value;
    out.deps = d.outdated + d.moderate + d.high + d.critical;
  }
  if (signals.lint.status === 'ok') out.lint = signals.lint.value.errors;
  if (signals.todos.status === 'ok') out.todos = signals.todos.value.count;
  if (signals.a11y.status === 'ok') {
    const a = signals.a11y.value;
    out.a11y = a.critical + a.serious + a.moderate + a.minor;
  }
  return out;
}

/** +1 XP per issue fixed, per signal, only when both scans have that signal. */
export function xpGained(
  before: Partial<Record<SignalName, number>>,
  after: Partial<Record<SignalName, number>>,
): number {
  let gained = 0;
  for (const name of Object.keys(after) as SignalName[]) {
    const prev = before[name];
    const now = after[name];
    if (prev === undefined || now === undefined) continue;
    gained += Math.max(0, prev - now);
  }
  return gained;
}

export function stageForXp(xp: number): Stage {
  for (const [min, stage] of STAGE_AT_XP) if (xp >= min) return stage;
  return 'spore';
}
