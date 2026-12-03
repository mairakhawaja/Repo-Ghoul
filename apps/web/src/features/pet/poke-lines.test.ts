import type { CheckedPet, Mood, Symptom } from '@repo-ghoul/core';
import { MOODS } from '@repo-ghoul/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { isCoolingDown, POKE_LINES, pokeLine } from './poke-lines.js';
const symptom = (reason: string): Symptom => ({
  signal: 'tests',
  severity: 'bad',
  reason,
  nextStep: 'Fix.',
});
const pet = (mood: Mood, symptoms: Symptom[] = []): CheckedPet => ({
  kind: 'checked',
  health: 40,
  stats: {},
  mood,
  stage: 'spore',
  xp: 0,
  issues: {},
  isGhoul: mood === 'ghoul',
  symptoms,
  unknownSignals: {},
  at: '2026-12-03T00:00:00.000Z',
});
/** Sentences, not counting a trailing emoji as one. */
const sentences = (s: string) =>
  s
    .replace(/\p{Extended_Pictographic}/gu, '')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
const emoji = (s: string) => s.match(/\p{Extended_Pictographic}/gu) ?? [];
describe('pokeLine', () => {
  it('has lines for every mood', () => {
    for (const mood of MOODS) expect(POKE_LINES[mood].length).toBeGreaterThanOrEqual(3);
  });
  it('names the real cause when there is one, and never invents one when there is not', () => {
    const reason = '3 tests are failing.';
    const seen = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      seen.add(pokeLine(pet('sick', [symptom(reason)]), () => i / 40));
      seen.add(pokeLine(pet('sick'), () => i / 40));
    }
    expect([...seen].some((line) => line.includes(reason))).toBe(true);
    for (const line of seen) expect(line).not.toContain('{reason}');
    for (let i = 0; i < 20; i += 1) {
      expect(pokeLine(pet('sick'), () => i / 20)).not.toContain('tests');
    }
  });
  it('is deterministic for a given random source', () => {
    const p = pet('happy');
    expect(pokeLine(p, () => 0.4)).toBe(pokeLine(p, () => 0.4));
  });
  it('does not say the same line twice in a row', () => {
    const p = pet('happy');
    const first = pokeLine(p, () => 0);
    expect(pokeLine(p, () => 0, first)).not.toBe(first);
  });
  it('stays in Mulch voice: at most 2 sentences, at most one emoji, no blame, any mood and cause', () => {
    const reason = fc
      .stringMatching(/^[A-Z][a-z0-9 ]{3,40}\.$/)
      .map((r) => r.replace(/\.\s/g, ' '));
    fc.assert(
      fc.property(
        fc.constantFrom(...MOODS),
        fc.option(reason, { nil: undefined }),
        fc.double({ min: 0, max: 0.999999, noNaN: true }),
        (mood, cause, r) => {
          const line = pokeLine(pet(mood, cause === undefined ? [] : [symptom(cause)]), () => r);
          expect(line.length).toBeGreaterThan(0);
          expect(sentences(line).length).toBeLessThanOrEqual(2);
          expect(emoji(line).length).toBeLessThanOrEqual(1);
          expect(line).not.toMatch(/\byour\b|\byou (broke|forgot|should)/i);
        },
      ),
    );
  });
});
describe('isCoolingDown', () => {
  it('lets the first poke through and blocks pokes inside the cooldown', () => {
    expect(isCoolingDown(1000, null, 1200)).toBe(false);
    expect(isCoolingDown(1500, 1000, 1200)).toBe(true);
    expect(isCoolingDown(2200, 1000, 1200)).toBe(false);
  });
});
