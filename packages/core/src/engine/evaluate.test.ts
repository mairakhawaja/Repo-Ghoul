import { describe, expect, it } from 'vitest';
import type { Signals } from '../types.js';
import { uncheckedIfAllUnknown } from './evaluate.js';

const NOW = '2026-11-29T12:00:00.000Z';
const allUnknown: Signals = {
  tests: { status: 'unknown', reason: 'no test script' },
  deps: { status: 'unknown', reason: 'npm failed' },
  lint: { status: 'unknown', reason: 'no ESLint config' },
  todos: { status: 'unknown', reason: 'not a git repo' },
  recency: { status: 'unknown', reason: 'not a git repo' },
  a11y: { status: 'unknown', reason: 'no web files' },
};

describe('uncheckedIfAllUnknown', () => {
  it('returns the unchecked state with every reason and no score fields', () => {
    const r = uncheckedIfAllUnknown(allUnknown, NOW);
    expect(r).toEqual({
      kind: 'unchecked',
      at: NOW,
      reasons: {
        tests: 'no test script',
        deps: 'npm failed',
        lint: 'no ESLint config',
        todos: 'not a git repo',
        recency: 'not a git repo',
        a11y: 'no web files',
      },
    });
    expect(r).not.toHaveProperty('health');
    expect(r).not.toHaveProperty('mood');
  });

  it('returns null when at least one signal is ok', () => {
    const one: Signals = { ...allUnknown, todos: { status: 'ok', value: { count: 0 } } };
    expect(uncheckedIfAllUnknown(one, NOW)).toBeNull();
  });
});
