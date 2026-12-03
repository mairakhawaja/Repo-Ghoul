import type { CheckedPet } from '@repo-ghoul/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { moodAnnouncement, mulchLine } from './mulch-line.js';
import { PatientCard } from './PatientCard.js';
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

describe('PetStage (the LCD)', () => {
  const html = renderToStaticMarkup(createElement(PetStage, { pet: pet() }));
  it('shows health as a big number and the line as text', () => {
    // The number is a row of digit spans (the transitions.dev pop-in), so read its text.
    const number = /<strong class="health-number t-digit-group">(.*?)<\/strong>/.exec(html)?.[1];
    expect(number?.replace(/<[^>]+>/g, '')).toBe('42');
    expect(html).toContain('<span class="health-max">/100</span>');
    expect(html).toContain('3 tests are failing. I feel funny.');
  });
  it('has a live region that announces the mood', () => {
    expect(html).toContain('role="status"');
    expect(html).toContain(moodAnnouncement(pet()));
  });
  it('marks the decorative health segments as hidden from screen readers', () => {
    expect(html).toContain('class="seg-bar" aria-hidden="true"');
  });
  it('lights the segments in proportion to health', () => {
    expect((html.match(/data-on="true"/g) ?? []).length).toBe(4);
  });
  it('shows the message and an empty meadow when there is no pet', () => {
    const empty = renderToStaticMarkup(
      createElement(PetStage, { pet: null, message: 'Loading Mulch...' }),
    );
    expect(empty).toContain('Loading Mulch...');
    expect(empty).not.toContain('class="sprite');
  });
});
describe('PatientCard', () => {
  const html = renderToStaticMarkup(createElement(PatientCard, { pet: pet() }));
  it('labels life stage, mood and XP like a virtual pet, with the mood in one strong tag', () => {
    expect(html).toContain('Life stage');
    expect(html).toContain('Sprout · 12 XP');
    expect(html).toContain('<strong>sick</strong>');
    expect((html.match(/<strong/g) ?? []).length).toBe(1);
  });
  it('notes a ghoul that is no longer in the ghoul mood', () => {
    const h = renderToStaticMarkup(
      createElement(PatientCard, { pet: pet({ mood: 'revived', isGhoul: true }) }),
    );
    expect(h).toContain('<strong>revived</strong> (ghoul)');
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
  it('tags the worst stat in words and flags low stats', () => {
    expect((html.match(/worst-tag/g) ?? []).length).toBe(1);
    expect(html).toMatch(/data-worst="true"[^>]*>.*?Heart \(tests\)/);
    expect(html).toContain('data-low="true"');
  });
  it('hides the pixel icons and the bars from screen readers', () => {
    expect(html).toContain('class="stat-icon"');
    expect(html).toContain('aria-hidden="true"');
  });
});
