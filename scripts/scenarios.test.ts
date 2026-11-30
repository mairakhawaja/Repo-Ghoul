import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SCENARIO_NAMES, type ScenarioFile, type ScenarioName } from '@repo-ghoul/core';
import { commitUrl, parseScenarioConfig } from './build-scenarios.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (name: ScenarioName): ScenarioFile =>
  JSON.parse(readFileSync(join(root, 'fixtures', 'scenarios', `${name}.json`), 'utf8'));
const config = parseScenarioConfig(
  readFileSync(join(root, 'fixtures', 'scenarios.config.json'), 'utf8'),
);

function health(f: ScenarioFile): number {
  if (f.pet.kind !== 'checked') throw new Error(`${f.scenario} is unchecked`);
  return f.pet.health;
}

describe('scenario files (R5.9)', () => {
  it('healthy scores 75 or more', () => expect(health(load('healthy'))).toBeGreaterThanOrEqual(75));
  it('broken scores 20 or less, and is a ghoul', () => {
    const f = load('broken');
    expect(health(f)).toBeLessThanOrEqual(20);
    expect(f.pet.kind === 'checked' && f.pet.mood).toBe('ghoul');
  });
  it('healed scores 60 or more, and is revived', () => {
    const f = load('healed');
    expect(health(f)).toBeGreaterThanOrEqual(60);
    expect(f.pet.kind === 'checked' && f.pet.mood).toBe('revived');
  });
  it.each(SCENARIO_NAMES)(
    '%s records the pinned commit, its URL, dates and tool versions',
    (name) => {
      const f = load(name);
      const pinned = config.scenarios.find((s) => s.name === name);
      expect(f.scenario).toBe(name);
      expect(f.commit.sha).toBe(pinned?.sha);
      expect(f.commit.url).toBe(commitUrl(config.repo, f.commit.sha));
      expect(f.commit.url).toMatch(/^https:\/\/github\.com\/.+\/commit\/[0-9a-f]{40}$/);
      expect(new Date(f.commit.date).toString()).not.toBe('Invalid Date');
      expect(new Date(f.scannedAt).toString()).not.toBe('Invalid Date');
      expect(f.pet.at).toBe(f.commit.date);
      expect(f.commit.message).not.toBe('');
      expect(f.tools.node).toMatch(/^v\d+/);
      expect(f.tools.npm).not.toBe('');
      expect(f.tools.repoghoul).not.toBe('');
    },
  );
});

describe('parseScenarioConfig', () => {
  const sha = 'a'.repeat(40);
  const good = {
    repo: 'https://github.com/o/r',
    scenarios: SCENARIO_NAMES.map((name) => ({ name, sha })),
  };
  it('accepts a valid config', () =>
    expect(parseScenarioConfig(JSON.stringify(good)).repo).toBe(good.repo));
  it('rejects a short sha, a wrong order and a non-GitHub repo', () => {
    const bad = (c: unknown) => () => parseScenarioConfig(JSON.stringify(c));
    expect(
      bad({ ...good, scenarios: [{ name: 'healthy', sha: 'abc' }, ...good.scenarios.slice(1)] }),
    ).toThrow('40-character');
    expect(bad({ ...good, scenarios: [...good.scenarios].reverse() })).toThrow('in order');
    expect(bad({ ...good, repo: 'https://example.com/x' })).toThrow('"repo"');
  });
});
