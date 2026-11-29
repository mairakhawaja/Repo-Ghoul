import { describe, expect, it } from 'vitest';
import type { Signals } from '../types.js';
import { computeHealth, computeStats } from './health.js';

const unknownAll: Signals = {
  tests: { status: 'unknown', reason: 'no test script' },
  deps: { status: 'unknown', reason: 'offline' },
  lint: { status: 'unknown', reason: 'no ESLint config' },
  todos: { status: 'unknown', reason: 'not a git repo' },
  recency: { status: 'unknown', reason: 'not a git repo' },
  a11y: { status: 'unknown', reason: 'no web files' },
};

const healthy: Signals = {
  tests: { status: 'ok', value: { passed: 12, failed: 0 } },
  deps: { status: 'ok', value: { outdated: 0, moderate: 0, high: 0, critical: 0 } },
  lint: { status: 'ok', value: { errors: 0, warnings: 0 } },
  todos: { status: 'ok', value: { count: 0 } },
  recency: { status: 'ok', value: { daysSinceLastCommit: 0 } },
  a11y: { status: 'ok', value: { critical: 0, serious: 0, moderate: 0, minor: 0 } },
};

// Example from design.md: broken demo commit.
const broken: Signals = {
  tests: { status: 'ok', value: { passed: 0, failed: 9 } },
  deps: { status: 'ok', value: { outdated: 10, moderate: 0, high: 2, critical: 0 } }, // 100-40-40 => 20
  lint: { status: 'ok', value: { errors: 22, warnings: 3 } },
  todos: { status: 'ok', value: { count: 27 } },
  recency: { status: 'ok', value: { daysSinceLastCommit: 0 } },
  a11y: { status: 'ok', value: { critical: 6, serious: 0, moderate: 0, minor: 0 } },
};

describe('computeStats', () => {
  it('collects reasons for unknown signals and no stats', () => {
    const r = computeStats(unknownAll);
    expect(r.stats).toEqual({});
    expect(r.unknown.tests).toBe('no test script');
    expect(Object.keys(r.unknown)).toHaveLength(6);
  });
});

describe('computeHealth', () => {
  it('is 100 for a fully healthy project', () => {
    expect(computeHealth(computeStats(healthy).stats)).toBe(100);
  });

  it('scores the broken demo example as 16 (ghoul with margin)', () => {
    const { stats } = computeStats(broken);
    expect(stats).toEqual({ tests: 0, deps: 20, lint: 0, todos: 0, recency: 100, a11y: 10 });
    expect(computeHealth(stats)).toBe(16);
  });

  it('renormalizes weights when a signal is absent', () => {
    expect(computeHealth({ tests: 50 })).toBe(50);
    expect(computeHealth({ tests: 100, deps: 0 })).toBe(60); // (30 + 0) / 0.5
  });

  it('returns null when there are no stats', () => {
    expect(computeHealth({})).toBeNull();
  });
});
