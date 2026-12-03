import type { Symptom } from '@repo-ghoul/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { buildVetPrompt, copyText } from './vet-prompt.js';
import { VetPanel } from './VetPanel.js';

const sym = (signal: Symptom['signal'], severity: Symptom['severity']): Symptom => ({
  signal,
  severity,
  reason: `reason ${signal}.`,
  nextStep: `step ${signal}.`,
});
const commit = {
  sha: 'abcdef0123',
  url: 'https://github.com/o/r/commit/abcdef0123',
  date: 'd',
  message: 'm',
};

describe('buildVetPrompt', () => {
  it('numbers the symptoms worst first with reason and next step', () => {
    const p = buildVetPrompt([sym('todos', 'info'), sym('tests', 'bad')], commit);
    const lines = p.split('\n');
    expect(lines[0]).toContain('Vet');
    expect(p).toContain('commit abcdef0 (https://github.com/o/r/commit/abcdef0123)');
    expect(p).toContain('1. [Serious] reason tests. Next step: step tests.');
    expect(p).toContain('2. [Minor] reason todos. Next step: step todos.');
  });
  it('works without a commit', () => {
    expect(buildVetPrompt([sym('lint', 'warn')])).not.toContain('commit');
  });
});

describe('copyText', () => {
  it('copies and reports success', async () => {
    let written = '';
    expect(await copyText('hi', { writeText: async (t) => void (written = t) })).toBe(true);
    expect(written).toBe('hi');
  });
  it('reports failure when there is no clipboard or it refuses', async () => {
    expect(await copyText('hi')).toBe(false);
    expect(
      await copyText('hi', {
        writeText: async () => {
          throw new Error('denied');
        },
      }),
    ).toBe(false);
  });
});

describe('VetPanel', () => {
  it('shows the prompt as plain text with a copy button', () => {
    const h = renderToStaticMarkup(
      createElement(VetPanel, { symptoms: [sym('tests', 'bad')], commit }),
    );
    expect(h).toContain('Fix with the Vet');
    expect(h).toContain('<pre');
    expect(h).toContain('reason tests.');
    expect(h).toContain('Copy prompt');
    expect(h).toContain('role="status"');
  });
  it('says the Vet is on call when there is nothing to fix, with no prompt or copy button', () => {
    const h = renderToStaticMarkup(createElement(VetPanel, { symptoms: [] }));
    expect(h).toContain('Vet on call');
    expect(h).toContain('Dr. Glow is on call.');
    expect(h).not.toContain('<pre');
    expect(h).not.toContain('Copy prompt');
  });
  it('shows the Vet as a decorative picture, so the text carries the meaning', () => {
    for (const symptoms of [[], [sym('tests', 'bad')]]) {
      const h = renderToStaticMarkup(createElement(VetPanel, { symptoms }));
      expect(h).toContain('class="vet-portrait"');
      expect(h).toMatch(/<img[^>]*alt=""/);
    }
  });
  it('keeps the perch in place and marks it empty while the Vet is away', () => {
    const away = renderToStaticMarkup(createElement(VetPanel, { symptoms: [], away: true }));
    expect(away).toContain('data-away="true"');
    expect(away).toContain('class="vet-portrait"');
  });
  it('is the prominent panel in the sick and ghoul moods', () => {
    const loud = renderToStaticMarkup(
      createElement(VetPanel, { symptoms: [sym('tests', 'bad')], alert: true }),
    );
    expect(loud).toContain('vet vet--alert');
    expect(loud).toContain('Fix with the Vet');
  });
});
