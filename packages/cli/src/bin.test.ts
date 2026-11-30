import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
// These tests spawn the built CLI, so run `npx tsc -b` first.
const BIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'bin.js');
let dir: string;
function project(
  files: Record<string, string> = { 'package.json': '{"name":"x","version":"1.0.0"}' },
) {
  dir = mkdtempSync(join(tmpdir(), 'ghoul-bin-'));
  const git = (...a: string[]) =>
    spawnSync('git', a, { cwd: dir, env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null' } });
  git('init', '-q');
  git('config', 'user.email', 't@example.com');
  git('config', 'user.name', 'T');
  for (const [p, c] of Object.entries(files)) writeFileSync(join(dir, p), c);
  git('add', '-A');
  git('commit', '-q', '-m', 'c');
}
const cli = (...args: string[]) =>
  spawnSync('node', [BIN, ...args], { cwd: dir, encoding: 'utf8', timeout: 60_000 });
beforeAll(() => {
  if (!existsSync(BIN)) throw new Error('CLI is not built. Run `npx tsc -b` first.');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));
// Each test runs a real scan in a child process; allow time when the whole suite runs in parallel.
describe('repoghoul (spawned)', { timeout: 30_000 }, () => {
  it('status --json prints only JSON on stdout, logs on stderr, exits 0', () => {
    project();
    const r = cli('status', '--json');
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).kind).toBe('checked');
    expect(
      r.stderr
        .split('\n')
        .filter(Boolean)
        .every((l) => JSON.parse(l).scope),
    ).toBe(true);
    expect(existsSync(join(dir, '.repoghoul', 'state.json'))).toBe(true);
  });
  it('status prints words for mood, stage and health', () => {
    project();
    const r = cli('status');
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/Mood: \w+/);
    expect(r.stdout).toMatch(/Stage: \w+ \(\d+ XP\)/);
    expect(r.stdout).toMatch(/Health: \d+\/100/);
  });
  it('status --no-scan reads what scan saved', () => {
    project();
    cli('scan');
    const r = cli('status', '--no-scan', '--json');
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout).kind).toBe('checked');
  });
  it('exits 1 with a message for a broken config and writes no state', () => {
    project({ 'package.json': '{}', 'repoghoul.config.json': '{nope' });
    const r = cli('scan');
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('repoghoul.config.json: not valid JSON');
    expect(existsSync(join(dir, '.repoghoul'))).toBe(false);
  });
  it('exits 2 for an unknown command', () => {
    project();
    const r = cli('nope');
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('Usage:');
  });
});
