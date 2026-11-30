import type { CheckedPet, PetState } from '@repo-ghoul/core';
import { describe, expect, it } from 'vitest';
import { formatPet } from './format.js';
const checked: CheckedPet = {
  kind: 'checked',
  health: 42,
  stats: { tests: 20, deps: 80, todos: 100, recency: 100, a11y: 55 },
  mood: 'sick',
  stage: 'sprout',
  xp: 12,
  issues: {},
  isGhoul: false,
  symptoms: [
    { signal: 'tests', severity: 'bad', reason: '4 tests are failing.', nextStep: 'Fix them.' },
  ],
  unknownSignals: { lint: 'no ESLint config found' },
  at: '2026-11-30T00:00:00.000Z',
};
describe('formatPet', () => {
  it('names mood, stage, health, every stat, unknowns and symptoms in words', () => {
    const t = formatPet(checked);
    expect(t).toContain('Mood: sick');
    expect(t).toContain('Stage: Sprout (12 XP)');
    expect(t).toContain('Health: 42/100');
    expect(t).toContain('Heart (tests): 20/100');
    expect(t).toContain('Hygiene (lint): not checked');
    expect(t).toContain('Hygiene (lint): no ESLint config found');
    expect(t).toContain('[BAD] 4 tests are failing.');
    expect(t).toContain('Next step: Fix them.');
  });
  it('says so when a ghoul or when there are no symptoms', () => {
    const t = formatPet({ ...checked, mood: 'ghoul', isGhoul: true, symptoms: [] });
    expect(t).toContain('Mood: ghoul (ghoul)');
    expect(t).toContain('Symptoms:\n  none');
  });
  it('prints the reason per signal for an unchecked pet and no health', () => {
    const pet: PetState = {
      kind: 'unchecked',
      at: 'x',
      reasons: { tests: 'a', deps: 'b', lint: 'c', todos: 'd', recency: 'e', a11y: 'f' },
    };
    const t = formatPet(pet);
    expect(t).toContain('Status: unchecked');
    expect(t).toContain('Diet (dependencies): b');
    expect(t).not.toContain('Health:');
  });
});
