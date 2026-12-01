import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { PetState, Signals } from '../types.js';
import { evaluate } from './evaluate.js';
import { reactionLine } from './reaction.js';
import { BROKEN, HEALTHY, NOW } from './test-helpers.js';
const sentences = (s: string) => s.split(/[.!?]+(?:\s+|$)/).filter((x) => x.trim() !== '');
const emojis = (s: string) => s.match(/\p{Extended_Pictographic}/gu) ?? [];
const unknownAll: Signals = {
  tests: { status: 'unknown', reason: 'x' },
  deps: { status: 'unknown', reason: 'x' },
  lint: { status: 'unknown', reason: 'x' },
  todos: { status: 'unknown', reason: 'x' },
  recency: { status: 'unknown', reason: 'x' },
  a11y: { status: 'unknown', reason: 'x' },
};
const withTests = (failed: number, passed = 10): Signals => ({
  ...HEALTHY,
  tests: { status: 'ok', value: { passed, failed } },
});
const sickSignals: Signals = {
  ...withTests(10, 0),
  deps: { status: 'ok', value: { outdated: 25, moderate: 0, high: 0, critical: 0 } },
  lint: { status: 'ok', value: { errors: 20, warnings: 0 } },
};
const ghoul = evaluate(BROKEN, null, NOW);
const revived = evaluate(HEALTHY, ghoul, NOW);
describe('reactionLine', () => {
  it.each<[string, PetState, string]>([
    ['happy', evaluate(HEALTHY, null, NOW), 'Tests pass and nothing hurts. I could dance! 🍄'],
    ['hungry', evaluate(withTests(10, 0), null, NOW), 'Some tests are failing. Snack?'],
    ['sick', evaluate(sickSignals, null, NOW), 'Some tests are failing. I feel funny.'],
    ['ghoul', ghoul, 'Some tests are failing. I am fading...'],
    ['revived', revived, "I'm back! Thank you, Vet. ✨"],
    [
      'unchecked',
      evaluate(unknownAll, null, NOW),
      "I couldn't check anything this time. I'm waiting for a clean scan.",
    ],
  ])('%s', (_name, pet, line) => {
    expect(reactionLine(pet)).toBe(line);
  });
  it('happy with a leftover symptom still names it', () => {
    expect(reactionLine(evaluate(withTests(5, 5), null, NOW))).toBe(
      'Some tests are failing. But I feel fine overall!',
    );
  });
  it('says there are no tests when none exist', () => {
    expect(reactionLine(evaluate(withTests(0, 0), null, NOW))).toContain('no tests');
  });
  it('is the same for the same pet, with at most 2 sentences and one emoji, never empty', () => {
    const count = fc.nat({ max: 60 });
    const signals = fc.record({
      tests: fc
        .record({ passed: count, failed: count })
        .map((value) => ({ status: 'ok' as const, value })),
      deps: fc
        .record({ outdated: count, moderate: count, high: count, critical: count })
        .map((value) => ({ status: 'ok' as const, value })),
      lint: fc
        .record({ errors: count, warnings: count })
        .map((value) => ({ status: 'ok' as const, value })),
      todos: fc.record({ count }).map((value) => ({ status: 'ok' as const, value })),
      recency: fc
        .record({ daysSinceLastCommit: fc.nat({ max: 90 }) })
        .map((value) => ({ status: 'ok' as const, value })),
      a11y: fc
        .record({ critical: count, serious: count, moderate: count, minor: count })
        .map((value) => ({ status: 'ok' as const, value })),
    });
    const maybeUnknown = fc.oneof(signals, fc.constant(unknownAll));
    fc.assert(
      fc.property(maybeUnknown, fc.option(maybeUnknown, { nil: undefined }), (s, priorSignals) => {
        const prior = priorSignals ? evaluate(priorSignals, null, NOW) : null;
        const pet = evaluate(s, prior, NOW);
        const line = reactionLine(pet);
        expect(line).toBe(reactionLine(structuredClone(pet)));
        expect(line.trim()).not.toBe('');
        expect(sentences(line).length).toBeLessThanOrEqual(2);
        expect(emojis(line).length).toBeLessThanOrEqual(1);
      }),
    );
  });
});
