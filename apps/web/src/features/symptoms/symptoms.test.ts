import type { Symptom, UncheckedPet } from '@repo-ghoul/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SymptomList, sortWorstFirst } from './SymptomList.js';
import { UncheckedPanel } from './UncheckedPanel.js';

const sym = (signal: Symptom['signal'], severity: Symptom['severity']): Symptom => ({
  signal,
  severity,
  reason: `reason ${signal}`,
  nextStep: `step ${signal}`,
});

describe('sortWorstFirst', () => {
  it('orders bad, warn, info and keeps input order within a severity', () => {
    const input = [
      sym('todos', 'info'),
      sym('lint', 'warn'),
      sym('tests', 'bad'),
      sym('deps', 'bad'),
    ];
    expect(sortWorstFirst(input).map((s) => s.signal)).toEqual(['tests', 'deps', 'lint', 'todos']);
  });
  it('does not change the input array', () => {
    const input = [sym('todos', 'info'), sym('tests', 'bad')];
    sortWorstFirst(input);
    expect(input[0]?.signal).toBe('todos');
  });
});

describe('SymptomList', () => {
  it('shows reason, next step and a severity word, worst first', () => {
    const html = renderToStaticMarkup(
      createElement(SymptomList, { symptoms: [sym('todos', 'info'), sym('tests', 'bad')] }),
    );
    expect(html).toContain('<strong>Serious:</strong> reason tests');
    expect(html).toContain('Next step: step tests');
    expect(html.indexOf('reason tests')).toBeLessThan(html.indexOf('reason todos'));
  });
  it('says there are no symptoms when the list is empty', () => {
    expect(renderToStaticMarkup(createElement(SymptomList, { symptoms: [] }))).toContain(
      'No symptoms. Mulch feels fine.',
    );
  });
});

describe('UncheckedPanel', () => {
  const pet: UncheckedPet = {
    kind: 'unchecked',
    at: 'x',
    reasons: { tests: 'no npm', deps: 'b', lint: 'c', todos: 'd', recency: 'e', a11y: 'f' },
  };
  const html = renderToStaticMarkup(createElement(UncheckedPanel, { pet }));
  it('says it could not check, lists every reason, and shows no health', () => {
    expect(html).toContain('I couldn&#x27;t check this project');
    expect(html).toContain('Heart (tests):</strong> no npm');
    expect((html.match(/<li/g) ?? []).length).toBe(6);
    expect(html).not.toMatch(/Health:|\d+\/100/);
  });
});
