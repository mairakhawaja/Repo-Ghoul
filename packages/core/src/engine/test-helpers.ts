import type { Signals } from '../types.js';

export const NOW = '2026-11-29T12:00:00.000Z';

export const HEALTHY: Signals = {
  tests: { status: 'ok', value: { passed: 12, failed: 0 } },
  deps: { status: 'ok', value: { outdated: 0, moderate: 0, high: 0, critical: 0 } },
  lint: { status: 'ok', value: { errors: 0, warnings: 0 } },
  todos: { status: 'ok', value: { count: 0 } },
  recency: { status: 'ok', value: { daysSinceLastCommit: 0 } },
  a11y: { status: 'ok', value: { critical: 0, serious: 0, moderate: 0, minor: 0 } },
};

/** Matches the broken demo example in design.md (health 16). */
export const BROKEN: Signals = {
  tests: { status: 'ok', value: { passed: 0, failed: 9 } },
  deps: { status: 'ok', value: { outdated: 10, moderate: 0, high: 2, critical: 0 } },
  lint: { status: 'ok', value: { errors: 22, warnings: 3 } },
  todos: { status: 'ok', value: { count: 27 } },
  recency: { status: 'ok', value: { daysSinceLastCommit: 0 } },
  a11y: { status: 'ok', value: { critical: 6, serious: 0, moderate: 0, minor: 0 } },
};
