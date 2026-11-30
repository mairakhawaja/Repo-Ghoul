import type { CheckedPet } from '@repo-ghoul/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { moodAnnouncement, mulchLine } from './mulch-line.js';
import { PetStage } from './PetStage.js';
import { StatList } from './StatList.js';

const pet = (over: Partial<CheckedPet> = {}): CheckedPet => ({
  kind: 'checked',
  health: 42,
  stats: { tests: 20, deps: 80, todos: 100, recency: 100, a11y: 55 },
  mood: 'sick',
  stage: 'sprout',
  xp: 12,
  issues: {},
  isGhoul: false,
  symptoms: [
    { signal: 'tests', severity: 'bad', reason: '3 tests are failing.', nextStep: 'Fix.' },
  ],
  unknownSignals: { lint: 'no ESLint config found' },
  at: '2026-11-30T00:00:00.000Z',
  ...over,
});

const sentences = (s: string) => s.split(/(?<=[.!?])\s+/).filter(Boolean);

describe('mulchLine', () => {
  it('names the real cause first, then the feeling', () => {
    expect(mulchLine(pet())).toBe('3 tests are failing. I feel funny.');
    expect(mulchLine(pet({ mood: 'hungry' }))).toBe('3 tests are failing. Snack?');
  });
  it('says so when a ghoul and still names the cause', () => {
    const line = mulchLine(pet({ mood: 'ghoul', isGhoul: true }));
    expect(line.startsWith('3 tests are failing.')).toBe(true);
    expect(line).toContain('ghoul');
  });
  it('is cheerful when happy, with or without a symptom', () => {
    expect(mulchLine(pet({ mood: 'happy', symptoms: [] }))).toBe(
      'Everything looks good. I could dance.',
    );
    expect(mulchLine(pet({ mood: 'happy' }))).toContain('I could dance');
  });
  it('thanks the Vet when revived', () => {
    expect(mulchLine(pet({ mood: 'revived' }))).toBe("I'm back! Thank you, Vet.");
  });
  it('stays within two sentences, without blame, for every mood', () => {
    for (const mood of ['happy', 'hungry', 'sick', 'ghoul', 'revived'] as const) {
      const line = mulchLine(pet({ mood }));
      expect(sentences(line).length).toBeLessThanOrEqual(2);
      expect(line).not.toMatch(/\byour\b|\byou (broke|forgot|should)/i);
    }
  });
});

describe('PetStage', () => {
  const html = renderToStaticMarkup(createElement(PetStage, { pet: pet() }));
  it('shows mood, stage, health and the line as text', () => {
    expect(html).toContain('Mood: <strong>sick</strong>');
    expect(html).toContain('Stage: Sprout');
    expect(html).toContain('<strong>42/100</strong>');
    expect(html).toContain('3 tests are failing. I feel funny.');
  });
  it('has a live region that announces the mood', () => {
    expect(html).toContain('role="status"');
    expect(html).toContain(moodAnnouncement(pet()));
  });
  it('marks the decorative health bar as hidden from screen readers', () => {
    expect(html).toContain('class="bar" aria-hidden="true"');
  });
});

describe('StatList', () => {
  const html = renderToStaticMarkup(createElement(StatList, { pet: pet() }));
  it('lists every stat with its number or the reason it was not checked', () => {
    expect(html).toContain('Heart (tests)');
    expect(html).toContain('20/100');
    expect(html).toContain('not checked: no ESLint config found');
    expect((html.match(/<li/g) ?? []).length).toBe(6);
  });
});
