import { describe, expect, it } from 'vitest';
import { BROKEN, HEALTHY } from './test-helpers.js';
import { issuesOf, stageForXp, xpGained } from './progress.js';

describe('issuesOf', () => {
  it('counts issues per ok signal and skips recency', () => {
    expect(issuesOf(BROKEN)).toEqual({ tests: 9, deps: 12, lint: 22, todos: 27, a11y: 6 });
    expect(issuesOf(HEALTHY)).toEqual({ tests: 0, deps: 0, lint: 0, todos: 0, a11y: 0 });
  });
  it('omits unknown signals', () => {
    const s = { ...HEALTHY, lint: { status: 'unknown', reason: 'x' } as const };
    expect(issuesOf(s)).not.toHaveProperty('lint');
  });
});

describe('xpGained', () => {
  it('awards +1 per fixed issue', () => {
    expect(xpGained({ tests: 9, lint: 22 }, { tests: 0, lint: 20 })).toBe(11);
  });
  it('never awards for new issues and ignores signals missing in either scan', () => {
    expect(xpGained({ tests: 0 }, { tests: 5 })).toBe(0);
    expect(xpGained({ tests: 9 }, { lint: 0 })).toBe(0);
  });
});

describe('stageForXp', () => {
  it.each([
    [0, 'spore'],
    [9, 'spore'],
    [10, 'sprout'],
    [29, 'sprout'],
    [30, 'cap'],
    [79, 'cap'],
    [80, 'elder'],
  ])('xp %i is %s', (xp, stage) => expect(stageForXp(xp)).toBe(stage));
});
