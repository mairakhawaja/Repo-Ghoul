import type { ScenarioFile } from '@repo-ghoul/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DemoControls } from './DemoControls.js';
import { ProvenanceNote } from './ProvenanceNote.js';
import { fetchScenario, INITIAL_STATE, scenarioReducer } from './scenario-state.js';

const file = (scenario: ScenarioFile['scenario']): ScenarioFile => ({
  scenario,
  pet: {
    kind: 'unchecked',
    at: 'x',
    reasons: { tests: '', deps: '', lint: '', todos: '', recency: '', a11y: '' },
  },
  signals: {} as ScenarioFile['signals'],
  commit: {
    sha: 'abcdef0123456789abcdef0123456789abcdef01',
    url: 'https://github.com/o/r/commit/abcdef0123456789abcdef0123456789abcdef01',
    date: '2026-11-29T22:14:17-05:00',
    message: 'healed: fix',
  },
  scannedAt: 'x',
  tools: { node: 'v24', npm: '11', repoghoul: '0.1.0' },
});

describe('scenarioReducer', () => {
  it('starts on healthy, loading', () => {
    expect(INITIAL_STATE).toEqual({ selected: 'healthy', status: 'loading', data: null });
  });
  it('select sets loading; loaded sets ready and stores the data', () => {
    let s = scenarioReducer(INITIAL_STATE, { type: 'select', scenario: 'broken' });
    expect(s).toMatchObject({ selected: 'broken', status: 'loading' });
    s = scenarioReducer(s, { type: 'loaded', file: file('broken') });
    expect(s).toMatchObject({ status: 'ready', data: { scenario: 'broken' } });
  });
  it('ignores a stale response for a scenario that is no longer selected', () => {
    let s = scenarioReducer(INITIAL_STATE, { type: 'select', scenario: 'broken' });
    s = scenarioReducer(s, { type: 'select', scenario: 'healed' });
    const after = scenarioReducer(s, { type: 'loaded', file: file('broken') });
    expect(after).toBe(s);
    expect(scenarioReducer(s, { type: 'failed', scenario: 'broken' })).toBe(s);
  });
  it('keeps the last good data when a load fails', () => {
    let s = scenarioReducer(INITIAL_STATE, { type: 'loaded', file: file('healthy') });
    s = scenarioReducer(s, { type: 'select', scenario: 'broken' });
    s = scenarioReducer(s, { type: 'failed', scenario: 'broken' });
    expect(s).toMatchObject({ status: 'error', selected: 'broken', data: { scenario: 'healthy' } });
  });
  it('Reset is select healthy from any scenario', () => {
    for (const from of ['healthy', 'broken', 'healed'] as const) {
      const s = scenarioReducer(
        { ...INITIAL_STATE, selected: from },
        { type: 'select', scenario: 'healthy' },
      );
      expect(s.selected).toBe('healthy');
    }
  });
});

describe('fetchScenario', () => {
  const respond = (init: { ok: boolean; status?: number; body?: unknown }) =>
    vi.fn(async () => ({
      ok: init.ok,
      status: init.status ?? 200,
      json: async () => init.body,
    })) as unknown as typeof fetch;
  it('asks the REST API for the scenario and returns the file', async () => {
    const f = respond({ ok: true, body: file('broken') });
    expect((await fetchScenario('broken', f)).scenario).toBe('broken');
    expect(f).toHaveBeenCalledWith('/api/pet?scenario=broken');
  });
  it('throws on an HTTP error, a wrong scenario and a bad shape', async () => {
    await expect(fetchScenario('broken', respond({ ok: false, status: 500 }))).rejects.toThrow(
      '500',
    );
    await expect(
      fetchScenario('broken', respond({ ok: true, body: file('healed') })),
    ).rejects.toThrow('unexpected');
    await expect(fetchScenario('broken', respond({ ok: true, body: {} }))).rejects.toThrow(
      'unexpected',
    );
  });
  it('throws when the network fails', async () => {
    const down = (async () => {
      throw new TypeError('network');
    }) as unknown as typeof fetch;
    await expect(fetchScenario('healthy', down)).rejects.toThrow('network');
  });
});

describe('DemoControls', () => {
  const html = (selected: ScenarioFile['scenario']) =>
    renderToStaticMarkup(createElement(DemoControls, { selected, onSelect: () => {} }));
  it('has three real buttons in a labelled group, and states the active scenario in text', () => {
    const h = html('broken');
    expect(h).toContain('role="group"');
    expect((h.match(/<button type="button"/g) ?? []).length).toBe(3);
    expect(h).toContain('Showing the broken scenario.');
  });
  it('marks Break it pressed only in the broken scenario and Heal it only in healed', () => {
    expect(html('broken')).toMatch(/aria-pressed="true"[^>]*>Break it/);
    expect(html('broken')).toMatch(/aria-pressed="false"[^>]*>Heal it/);
    expect(html('healed')).toMatch(/aria-pressed="true"[^>]*>Heal it/);
    expect(html('healthy')).toMatch(/aria-pressed="false"[^>]*>Break it/);
  });
  it('never disables Reset', () => {
    for (const s of ['healthy', 'broken', 'healed'] as const)
      expect(html(s)).not.toContain('disabled');
  });
});

describe('ProvenanceNote', () => {
  it('says demo mode and links to the commit with a short SHA', () => {
    const h = renderToStaticMarkup(createElement(ProvenanceNote, { file: file('healed') }));
    expect(h).toContain('Demo mode');
    expect(h).toContain('saved scans of real commits');
    expect(h).toContain(
      'href="https://github.com/o/r/commit/abcdef0123456789abcdef0123456789abcdef01"',
    );
    expect(h).toContain('<code>abcdef0</code>');
  });
});
