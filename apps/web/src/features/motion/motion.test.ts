import { describe, expect, it } from 'vitest';
import { transitionKind } from './choreography.js';
import { healTimeline, T } from './timings.js';
describe('transitionKind', () => {
  it('plays nothing on the first load and when the scenario does not change', () => {
    expect(transitionKind(null, 'healthy')).toBe('none');
    expect(transitionKind('broken', 'broken')).toBe('none');
  });
  it('maps each button to its sequence, from any starting scenario', () => {
    expect(transitionKind('healthy', 'broken')).toBe('break');
    expect(transitionKind('healed', 'broken')).toBe('break');
    expect(transitionKind('broken', 'healed')).toBe('heal');
    expect(transitionKind('healthy', 'healed')).toBe('heal');
    expect(transitionKind('broken', 'healthy')).toBe('reset');
    expect(transitionKind('healed', 'healthy')).toBe('reset');
  });
});
describe('healTimeline', () => {
  it('runs in order: fly out, cross off, revive, fly home', () => {
    for (const n of [0, 1, 3, 5, 12]) {
      const t = healTimeline(n);
      expect(t.outEnd).toBeLessThanOrEqual(t.crossStart);
      expect(t.crossStart).toBeLessThanOrEqual(t.crossEnd);
      expect(t.crossEnd).toBeLessThan(t.swapAt);
      expect(t.swapAt).toBeLessThan(t.backStart);
      expect(t.backStart).toBeLessThan(t.backEnd);
    }
  });
  it('gives each symptom its own staggered moment, then waits for the last one', () => {
    const five = healTimeline(5);
    expect(five.crossEnd).toBe(T.crossStart + 4 * T.crossStagger + T.crossLine);
    expect(five.swapAt).toBeGreaterThanOrEqual(five.crossEnd + 160);
  });
  it('still hovers for a beat when there is nothing to cross off', () => {
    const none = healTimeline(0);
    expect(none.swapAt).toBe(T.healMinSwap);
    expect(none.backStart - none.swapAt).toBe(T.hoverAfterSwap);
  });
  it('keeps the whole sequence short enough that a test or a visitor is not left waiting', () => {
    expect(healTimeline(5).backEnd).toBeLessThan(4500);
  });
  it('treats a negative or fractional count as a whole count of zero or more', () => {
    expect(healTimeline(-3)).toEqual(healTimeline(0));
    expect(healTimeline(2.9)).toEqual(healTimeline(2));
  });
});
