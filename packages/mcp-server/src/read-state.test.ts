import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readState, resolveRoot } from './read-state.js';

const checked = {
  kind: 'checked',
  health: 41,
  stats: { tests: 40, lint: 100 },
  mood: 'sick',
  stage: 'sprout',
  xp: 12,
  issues: { tests: 2 },
  isGhoul: false,
  symptoms: [{ signal: 'tests', severity: 'bad', reason: '2 tests fail.', nextStep: 'Fix them.' }],
  unknownSignals: { deps: 'npm audit failed' },
  at: '2026-12-02T10:00:00.000Z',
};
const unchecked = {
  kind: 'unchecked',
  reasons: { tests: 'a', deps: 'b', lint: 'c', todos: 'd', recency: 'e', a11y: 'f' },
  at: '2026-12-02T10:00:00.000Z',
};

let root: string;
const save = (content: string) => {
  mkdirSync(join(root, '.repoghoul'), { recursive: true });
  writeFileSync(join(root, '.repoghoul', 'state.json'), content);
};
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ghoul-mcp-'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('readState', () => {
  it('reads a checked state', async () => {
    save(JSON.stringify(checked));
    const r = await readState(root);
    expect(r).toEqual({
      kind: 'found',
      pet: checked,
      path: join(root, '.repoghoul', 'state.json'),
    });
  });
  it('reads an unchecked state', async () => {
    save(JSON.stringify(unchecked));
    expect((await readState(root)).kind).toBe('found');
  });
  it('reports a missing file with its path', async () => {
    const r = await readState(root);
    expect(r).toEqual({ kind: 'none', path: join(root, '.repoghoul', 'state.json') });
  });
  it.each([
    ['invalid JSON', '{nope', 'not valid JSON'],
    ['an unknown kind', '{"kind":"other"}', 'not a Repo Ghoul pet state'],
    [
      'a checked state missing fields',
      '{"kind":"checked","health":5}',
      'not a Repo Ghoul pet state',
    ],
    ['a non-object', '[]', 'not a Repo Ghoul pet state'],
  ])('reports %s as unreadable', async (_n, text, reason) => {
    save(text);
    const r = await readState(root);
    expect(r).toMatchObject({ kind: 'unreadable', reason });
  });
  it('reports a directory in place of the file as unreadable', async () => {
    mkdirSync(join(root, '.repoghoul', 'state.json'), { recursive: true });
    expect((await readState(root)).kind).toBe('unreadable');
  });
});

describe('resolveRoot', () => {
  it('uses REPOGHOUL_ROOT when set', () => {
    expect(resolveRoot({ REPOGHOUL_ROOT: '/a/b' }, '/cwd')).toBe('/a/b');
  });
  it('resolves a relative REPOGHOUL_ROOT against the current directory', () => {
    expect(resolveRoot({ REPOGHOUL_ROOT: '../demo' }, '/x/y')).toBe(resolve('/x/demo'));
  });
  it.each([[{}], [{ REPOGHOUL_ROOT: '' }]])('falls back to the current directory for %j', (env) => {
    expect(resolveRoot(env, '/cwd')).toBe('/cwd');
  });
});
