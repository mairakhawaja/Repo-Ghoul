import { describe, expect, it } from 'vitest';
import { decideMood } from './mood.js';

describe('decideMood without a prior ghoul', () => {
  it.each([
    [100, 'happy'],
    [75, 'happy'],
    [74, 'hungry'],
    [50, 'hungry'],
    [49, 'sick'],
    [25, 'sick'],
    [24, 'ghoul'],
    [0, 'ghoul'],
  ])('health %i is %s', (health, mood) => {
    expect(decideMood(health, false).mood).toBe(mood);
  });

  it('marks only health below 25 as a ghoul', () => {
    expect(decideMood(24, false).isGhoul).toBe(true);
    expect(decideMood(25, false).isGhoul).toBe(false);
  });
});

describe('decideMood after a ghoul (latch)', () => {
  it.each([
    [0, 'ghoul', true],
    [24, 'ghoul', true],
    [25, 'ghoul', true],
    [59, 'ghoul', true],
    [60, 'revived', false],
    [100, 'revived', false],
  ])('health %i is %s', (health, mood, isGhoul) => {
    expect(decideMood(health, true)).toEqual({ mood, isGhoul });
  });
});
