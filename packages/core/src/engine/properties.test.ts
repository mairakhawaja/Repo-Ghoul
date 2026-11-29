import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { PetState, SignalName, Signals } from '../types.js';
import { SIGNAL_NAMES } from '../types.js';
import { evaluate } from './evaluate.js';
import { NOW } from './test-helpers.js';

// ---- arbitraries ----------------------------------------------------------------------------

// Mostly small numbers, where the scoring formulas actually change, plus rare huge ones.
const count = fc.oneof(
  { weight: 4, arbitrary: fc.nat({ max: 40 }) },
  { weight: 1, arbitrary: fc.nat({ max: 100_000 }) },
);

const okOr = <T>(value: fc.Arbitrary<T>) =>
  fc.oneof(
    value.map((v) => ({ status: 'ok' as const, value: v })),
    fc.string().map((reason) => ({ status: 'unknown' as const, reason })),
  );

const testsV = fc.record({ passed: count, failed: count });
const depsV = fc.record({ outdated: count, moderate: count, high: count, critical: count });
const lintV = fc.record({ errors: count, warnings: count });
const todosV = fc.record({ count });
const recencyV = fc.record({
  daysSinceLastCommit: fc.oneof(
    { weight: 4, arbitrary: fc.nat({ max: 80 }) },
    { weight: 1, arbitrary: fc.nat({ max: 100_000 }) },
  ),
});
const a11yV = fc.record({ critical: count, serious: count, moderate: count, minor: count });

const anySignals: fc.Arbitrary<Signals> = fc.record({
  tests: okOr(testsV),
  deps: okOr(depsV),
  lint: okOr(lintV),
  todos: okOr(todosV),
  recency: okOr(recencyV),
  a11y: okOr(a11yV),
});

const anyPrior: fc.Arbitrary<PetState | null> = fc.oneof(
  fc.constant(null),
  anySignals.map((s) => evaluate(s, null, NOW)),
);

/** Lower every numeric field by a random amount, never below 0. */
function shrinkFields<T extends Record<string, number>>(base: fc.Arbitrary<T>) {
  return fc.tuple(base, base).map(([before, cut]) => {
    const after = Object.fromEntries(
      Object.entries(before).map(([k, v]) => [k, v - Math.min(v, cut[k] ?? 0)]),
    ) as T;
    return { before, after };
  });
}

/** Per signal: a value and an improved version of it (fewer problems, same scale). */
const improvements: Record<SignalName, fc.Arbitrary<{ before: unknown; after: unknown }>> = {
  tests: fc.tuple(testsV, count).map(([before, shift]) => {
    const moved = Math.min(shift, before.failed);
    return {
      before,
      after: { passed: before.passed + moved, failed: before.failed - moved },
    };
  }),
  deps: shrinkFields(depsV),
  lint: shrinkFields(lintV),
  todos: shrinkFields(todosV),
  recency: shrinkFields(recencyV),
  a11y: shrinkFields(a11yV),
};

// ---- properties -----------------------------------------------------------------------------

describe('engine properties', () => {
  it('health and every stat are integers from 0 to 100', () => {
    fc.assert(
      fc.property(anySignals, anyPrior, (signals, prior) => {
        const r = evaluate(signals, prior, NOW);
        if (r.kind !== 'checked') return;
        const values = [r.health, ...Object.values(r.stats)];
        for (const v of values) {
          expect(Number.isInteger(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(100);
        }
      }),
    );
  });

  it('improving any one signal never lowers overall health', () => {
    for (const name of SIGNAL_NAMES) {
      fc.assert(
        fc.property(anySignals, improvements[name], (context, { before, after }) => {
          const worse = { ...context, [name]: { status: 'ok', value: before } } as Signals;
          const better = { ...context, [name]: { status: 'ok', value: after } } as Signals;
          const a = evaluate(worse, null, NOW);
          const b = evaluate(better, null, NOW);
          if (a.kind !== 'checked' || b.kind !== 'checked') throw new Error('expected checked');
          expect(b.health).toBeGreaterThanOrEqual(a.health);
          expect(b.stats[name]).toBeGreaterThanOrEqual(a.stats[name] ?? 0);
        }),
      );
    }
  });

  it('gives identical output for identical inputs, without mutating them', () => {
    fc.assert(
      fc.property(anySignals, anyPrior, (signals, prior) => {
        const signalsCopy = structuredClone(signals);
        const priorCopy = structuredClone(prior);
        const first = evaluate(signals, prior, NOW);
        const second = evaluate(structuredClone(signals), structuredClone(prior), NOW);
        expect(second).toEqual(first);
        expect(signals).toEqual(signalsCopy);
        expect(prior).toEqual(priorCopy);
      }),
    );
  });

  it('only leaves ghoul at health 60 or more, and only enters below 25', () => {
    fc.assert(
      fc.property(anySignals, anyPrior, (signals, prior) => {
        const r = evaluate(signals, prior, NOW);
        if (r.kind !== 'checked') return;
        const wasGhoul = prior?.kind === 'checked' && prior.isGhoul;
        if (wasGhoul) {
          expect(r.isGhoul).toBe(r.health < 60);
          expect(r.mood).toBe(r.health < 60 ? 'ghoul' : 'revived');
        } else {
          expect(r.isGhoul).toBe(r.health < 25);
          expect(r.mood === 'revived').toBe(false);
        }
      }),
    );
  });

  it('returns the unchecked state, with no score, when every signal is unknown', () => {
    const allUnknown = fc
      .tuple(...SIGNAL_NAMES.map(() => fc.string()))
      .map(
        (reasons) =>
          Object.fromEntries(
            SIGNAL_NAMES.map((n, i) => [n, { status: 'unknown', reason: reasons[i] }]),
          ) as unknown as Signals,
      );
    fc.assert(
      fc.property(allUnknown, anyPrior, (signals, prior) => {
        const r = evaluate(signals, prior, NOW);
        expect(r.kind).toBe('unchecked');
        expect(r).not.toHaveProperty('health');
        expect(r).not.toHaveProperty('mood');
      }),
    );
  });

  it('never lowers XP between consecutive scans', () => {
    fc.assert(
      fc.property(anySignals, anySignals, (first, second) => {
        const a = evaluate(first, null, NOW);
        const b = evaluate(second, a, NOW);
        if (a.kind === 'checked' && b.kind === 'checked') expect(b.xp).toBeGreaterThanOrEqual(a.xp);
      }),
    );
  });
});
