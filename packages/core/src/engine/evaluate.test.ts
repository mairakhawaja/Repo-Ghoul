import { describe, expect, it } from 'vitest';
import type { Signals } from '../types.js';
import { evaluate, uncheckedIfAllUnknown } from './evaluate.js';
import { BROKEN, HEALTHY } from './test-helpers.js';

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

describe('evaluate', () => {
  it('gives a happy full-health spore for a healthy first scan', () => {
    const r = evaluate(HEALTHY, null, NOW);
    expect(r).toMatchObject({ kind: 'checked', health: 100, mood: 'happy', stage: 'spore', xp: 0 });
    expect(r.kind === 'checked' && r.symptoms).toEqual([]);
  });

  it('turns the broken example into a ghoul with symptoms, worst first', () => {
    const r = evaluate(BROKEN, null, NOW);
    expect(r).toMatchObject({ kind: 'checked', health: 16, mood: 'ghoul', isGhoul: true });
    if (r.kind !== 'checked') throw new Error('expected checked');
    expect(r.symptoms.map((s) => s.signal)).toEqual(['tests', 'lint', 'todos', 'a11y', 'deps']);
    expect(r.symptoms[0]?.reason).toBe('9 tests are failing out of 9.');
  });

  it('revives a ghoul after healing and awards XP for fixed issues', () => {
    const ghoul = evaluate(BROKEN, null, NOW);
    const healed = evaluate(HEALTHY, ghoul, NOW);
    expect(healed).toMatchObject({
      kind: 'checked',
      mood: 'revived',
      isGhoul: false,
      xp: 9 + 12 + 22 + 27 + 6,
    });
    expect(healed.kind === 'checked' && healed.stage).toBe('cap');
  });

  it('keeps a ghoul a ghoul until health reaches 60', () => {
    const ghoul = evaluate(BROKEN, null, NOW);
    const better: Signals = { ...BROKEN, tests: { status: 'ok', value: { passed: 9, failed: 0 } } };
    const r = evaluate(better, ghoul, NOW);
    expect(r.kind === 'checked' && r.health).toBeLessThan(60);
    expect(r).toMatchObject({ mood: 'ghoul', isGhoul: true });
  });

  it('ignores a prior unchecked state and does not mutate its inputs', () => {
    const frozen = structuredClone(HEALTHY);
    const prior = uncheckedIfAllUnknown(allUnknown, NOW);
    const r = evaluate(HEALTHY, prior, NOW);
    expect(r).toMatchObject({ kind: 'checked', xp: 0 });
    expect(HEALTHY).toEqual(frozen);
  });

  it('excludes unknown signals and reports why', () => {
    const s: Signals = { ...HEALTHY, a11y: { status: 'unknown', reason: 'no web files' } };
    const r = evaluate(s, null, NOW);
    expect(r).toMatchObject({ health: 100, unknownSignals: { a11y: 'no web files' } });
    expect(r.kind === 'checked' && 'a11y' in r.stats).toBe(false);
  });
});
