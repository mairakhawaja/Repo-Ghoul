import type { CheckedPet, UncheckedPet } from '@repo-ghoul/core';
import { describe, expect, it } from 'vitest';
import type { ReadResult } from './read-state.js';
import { getPetStatus, listSymptoms } from './tools.js';

const path = '/p/.repoghoul/state.json';
const checked: CheckedPet = {
  kind: 'checked',
  health: 41,
  stats: { tests: 40, lint: 100 },
  mood: 'sick',
  stage: 'sprout',
  xp: 12,
  issues: { tests: 2 },
  isGhoul: false,
  symptoms: [
    { signal: 'tests', severity: 'bad', reason: '2 tests fail.', nextStep: 'Fix them.' },
    { signal: 'deps', severity: 'warn', reason: '3 packages are stale.', nextStep: 'Update.' },
  ],
  unknownSignals: { deps: 'npm audit failed' },
  at: '2026-12-02T10:00:00.000Z',
};
const unchecked: UncheckedPet = {
  kind: 'unchecked',
  reasons: {
    tests: 'no runner',
    deps: 'no lockfile',
    lint: 'x',
    todos: 'y',
    recency: 'z',
    a11y: 'w',
  },
  at: '2026-12-02T10:00:00.000Z',
};
const found = (pet: CheckedPet | UncheckedPet): ReadResult => ({ kind: 'found', pet, path });
const body = (r: { content: { text: string }[] }) => r.content[0]?.text ?? '';

describe('getPetStatus', () => {
  it('formats a checked pet', () => {
    const r = getPetStatus(found(checked));
    const lines = body(r).split('\n');
    expect(lines[0]).toBe('Mood: sick. Stage: sprout (12 XP). Health: 41/100.');
    expect(lines).toContain('Heart (tests): 40/100');
    expect(lines).toContain('Unknown: deps: npm audit failed');
    expect(body(r)).toContain('2026-12-02T10:00:00.000Z');
    expect(r.isError).toBeUndefined();
    expect(r.structuredContent).toMatchObject({ checked: true, health: 41, mood: 'sick' });
  });
  it('shows no health, mood or stage for an unchecked pet', () => {
    const r = getPetStatus(found(unchecked));
    expect(body(r)).toMatch(/^Could not check this project:\ntests: no runner/);
    expect(body(r)).not.toMatch(/health|mood|stage/i);
    expect(r.structuredContent).not.toHaveProperty('health');
    expect(r.structuredContent).not.toHaveProperty('mood');
    expect(r.structuredContent).not.toHaveProperty('stage');
    expect(r.isError).toBeUndefined();
  });
  it('returns an error result for a missing file', () => {
    const r = getPetStatus({ kind: 'none', path });
    expect(r.isError).toBe(true);
    expect(body(r)).toBe(`No pet state at ${path}. Run \`repoghoul scan\` in that project first.`);
  });
  it('returns an error result for an unreadable file', () => {
    const r = getPetStatus({ kind: 'unreadable', path, reason: 'not valid JSON' });
    expect(r.isError).toBe(true);
    expect(body(r)).toContain(`No pet state at ${path}.`);
  });
});

describe('listSymptoms', () => {
  it('lists symptoms in saved order with next steps', () => {
    const r = listSymptoms(found(checked));
    expect(body(r).split('\n')).toEqual([
      '1. [bad] tests: 2 tests fail. Next: Fix them.',
      '2. [warn] deps: 3 packages are stale. Next: Update.',
    ]);
    expect(r.structuredContent).toMatchObject({ symptoms: checked.symptoms });
  });
  it('says so when there are no symptoms', () => {
    const r = listSymptoms(found({ ...checked, symptoms: [] }));
    expect(body(r)).toBe('No symptoms. The pet is healthy.');
    expect(r.isError).toBeUndefined();
  });
  it('does not invent symptoms for an unchecked pet', () => {
    const r = listSymptoms(found(unchecked));
    expect(r.structuredContent).toMatchObject({ checked: false, symptoms: [] });
    expect(body(r)).not.toMatch(/health|mood|stage/i);
  });
  it('returns an error result for missing and unreadable files', () => {
    expect(listSymptoms({ kind: 'none', path }).isError).toBe(true);
    expect(listSymptoms({ kind: 'unreadable', path, reason: 'bad' }).isError).toBe(true);
  });
});
