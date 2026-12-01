import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { symptomsHookText } from './symptoms-hook.js';

// The spawned tests run the built script, so run `npx tsc -b` first.
const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'symptoms-hook.js');
let dir: string;
const run = (env: Record<string, string> = {}) => {
  if (!existsSync(SCRIPT)) throw new Error('Not built. Run `npx tsc -b` first.');
  return spawnSync('node', [SCRIPT], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, REPOGHOUL_ROOT: dir, ...env },
  });
};
afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = '';
});

describe('symptomsHookText', () => {
  it('gives a one-line note for missing state', () => {
    const text = symptomsHookText({ kind: 'none', path: '/x/.repoghoul/state.json' });
    expect(text).toContain('no saved pet state');
    expect(text.split('\n')).toHaveLength(1);
  });

  it('gives a note, not an error, for unreadable state', () => {
    const text = symptomsHookText({ kind: 'unreadable', path: '/x', reason: 'not valid JSON' });
    expect(text).toContain('not valid JSON');
  });
});

describe('symptoms-hook (spawned)', () => {
  it('exits 0 with a short note when there is no state.json', () => {
    dir = mkdtempSync(join(tmpdir(), 'ghoul-hook-'));
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('no saved pet state');
    expect(r.stderr).toBe('');
  });

  it('exits 0 for a corrupt state.json', () => {
    dir = mkdtempSync(join(tmpdir(), 'ghoul-hook-'));
    mkdirSync(join(dir, '.repoghoul'));
    writeFileSync(join(dir, '.repoghoul', 'state.json'), '{nope');
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('could not be read');
  });

  it('prints list_symptoms-style text for a saved state', () => {
    dir = mkdtempSync(join(tmpdir(), 'ghoul-hook-'));
    mkdirSync(join(dir, '.repoghoul'));
    const pet = {
      kind: 'checked',
      health: 40,
      stats: { tests: 40 },
      mood: 'sick',
      stage: 'spore',
      xp: 0,
      issues: {},
      isGhoul: false,
      symptoms: [
        { signal: 'tests', severity: 'bad', reason: '2 tests fail.', nextStep: 'Fix them.' },
      ],
      unknownSignals: {},
      at: '2025-01-01T00:00:00.000Z',
    };
    writeFileSync(join(dir, '.repoghoul', 'state.json'), JSON.stringify(pet));
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout).toContain('1. [bad] tests: 2 tests fail. Next: Fix them.');
  });
});
