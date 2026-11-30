import { SCENARIO_NAMES as CORE_NAMES, type ScenarioFile } from '@repo-ghoul/core';
import { describe, expect, it } from 'vitest';
import { getPet, SCENARIO_NAMES } from './pet-handler.js';

const call = (query: string) => getPet(new Request(`https://example.test/api/pet${query}`));

describe('GET /api/pet', () => {
  it('uses the same scenario names as core', () => {
    expect([...SCENARIO_NAMES]).toEqual([...CORE_NAMES]);
  });
  it.each(SCENARIO_NAMES)('returns the %s scenario with a cache header', async (name) => {
    const res = call(`?scenario=${name}`);
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=300');
    const body = (await res.json()) as ScenarioFile;
    expect(body.scenario).toBe(name);
    expect(body.commit.url).toMatch(/\/commit\/[0-9a-f]{40}$/);
  });
  it.each([
    ['', 'missing'],
    ['?scenario=nope', 'unknown'],
    ['?scenario=', 'empty'],
    ['?scenario=Healthy', 'wrong case'],
    ['?scenario=healthy&scenario=broken', 'duplicated (first wins, still valid)'],
  ])('%s (%s)', async (query, label) => {
    const res = call(query);
    if (label.startsWith('duplicated')) return expect(res.status).toBe(200);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'unknown scenario', allowed: [...SCENARIO_NAMES] });
  });
  it('does not leak file paths or stack traces on a bad request', async () => {
    const text = await call('?scenario=../../etc/passwd').text();
    expect(text).not.toMatch(/etc\/passwd|at .*\.ts|node_modules/);
  });
});
