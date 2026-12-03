import type { CheckedPet } from '@repo-ghoul/core';
import { describe, expect, it } from 'vitest';
import { worstStat } from './worst-stat.js';
const pet = (over: Partial<CheckedPet> = {}): CheckedPet => ({
  kind: 'checked',
  health: 50,
  stats: { tests: 100, deps: 100, lint: 100, todos: 100, recency: 100, a11y: 100 },
  mood: 'hungry',
  stage: 'spore',
  xp: 0,
  issues: {},
  isGhoul: false,
  symptoms: [],
  unknownSignals: {},
  at: '2026-12-02T00:00:00.000Z',
  ...over,
});
describe('worstStat', () => {
  it('is null when every stat is 100', () => {
    expect(worstStat(pet())).toBeNull();
  });
  it('picks the lowest stat', () => {
    expect(worstStat(pet({ stats: { tests: 90, deps: 40, lint: 70 } }))).toBe('deps');
  });
  it('breaks a tie with the symptom the list names first', () => {
    const symptoms = [
      { signal: 'todos', severity: 'warn', reason: 'r', nextStep: 's' },
      { signal: 'lint', severity: 'bad', reason: 'r', nextStep: 's' },
    ] as const;
    const stats = { tests: 0, lint: 0, todos: 0 };
    expect(worstStat(pet({ stats, symptoms: [...symptoms] }))).toBe('lint');
  });
  it('falls back to the first stat in the usual order on a tie with no symptom', () => {
    expect(worstStat(pet({ stats: { deps: 10, lint: 10 } }))).toBe('deps');
  });
  it('ignores stats that were not checked', () => {
    expect(worstStat(pet({ stats: { a11y: 60 } }))).toBe('a11y');
    expect(worstStat(pet({ stats: {} }))).toBeNull();
  });
});
