import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Signals } from '@repo-ghoul/core';
import type { ScanResult } from '@repo-ghoul/scanner';
import { afterEach, describe, expect, it } from 'vitest';
import { EXIT_FAILED, EXIT_OK, EXIT_USAGE, runCli } from './run.js';
const ok = <T>(value: T) => ({ status: 'ok' as const, value });
const sick: Signals = {
  tests: ok({ passed: 1, failed: 3 }),
  deps: ok({ outdated: 0, moderate: 0, high: 0, critical: 0 }),
  lint: ok({ errors: 0, warnings: 0 }),
  todos: ok({ count: 0 }),
  recency: ok({ daysSinceLastCommit: 0 }),
  a11y: ok({ critical: 0, serious: 0, moderate: 0, minor: 0 }),
};
const nothing = (r: string): Signals => ({
  tests: { status: 'unknown', reason: r },
  deps: { status: 'unknown', reason: r },
  lint: { status: 'unknown', reason: r },
  todos: { status: 'unknown', reason: r },
  recency: { status: 'unknown', reason: r },
  a11y: { status: 'unknown', reason: r },
});
const timings = { tests: 0, deps: 0, lint: 0, todos: 0, recency: 0, a11y: 0 };
const NOW = new Date('2026-11-30T12:00:00Z');
let dir: string;
let out: string;
let err: string;
function setup(withPackage = true): void {
  dir = mkdtempSync(join(tmpdir(), 'ghoul-cli-'));
  if (withPackage) writeFileSync(join(dir, 'package.json'), '{}');
  out = '';
  err = '';
}
const go = (argv: string[], scan?: () => Promise<ScanResult>) =>
  runCli(argv, {
    cwd: dir,
    now: NOW,
    stdout: (t) => (out += t),
    stderr: (t) => (err += t),
    ...(scan ? { scan } : {}),
    logger: { debug() {}, info() {}, warn() {}, error() {} },
  });
const scanning = (signals: Signals) => async (): Promise<ScanResult> => ({
  ok: true,
  signals,
  timingsMs: timings,
});
const stateFile = () => join(dir, '.repoghoul', 'state.json');
afterEach(() => rmSync(dir, { recursive: true, force: true }));
describe('runCli', () => {
  it("scan --line prints only Mulch's line", async () => {
    setup();
    expect(await go(['scan', '--line'], scanning(sick))).toBe(EXIT_OK);
    expect(out).toBe('Some tests are failing. But I feel fine overall!\n');
  });
  it('exits 2 with usage on a bad argument', async () => {
    setup();
    expect(await go(['dance'])).toBe(EXIT_USAGE);
    expect(err).toContain('Usage:');
    expect(out).toBe('');
  });
  it('exits 1 when the folder is not a project', async () => {
    setup(false);
    expect(await go(['status'])).toBe(EXIT_FAILED);
    expect(err).toContain('no package.json');
  });
  it('exits 1 with the config message when the scan cannot start', async () => {
    setup();
    const code = await go(['scan'], async () => ({
      ok: false,
      error: 'repoghoul.config.json: not valid JSON',
    }));
    expect(code).toBe(EXIT_FAILED);
    expect(err).toContain('repoghoul.config.json: not valid JSON');
  });
  it('scan prints text, saves state, and exits 0 even though the pet is sick', async () => {
    setup();
    expect(await go(['scan'], scanning(sick))).toBe(EXIT_OK);
    expect(out).toContain('Mood:');
    expect(out).toContain('Heart (tests): 25/100');
    expect(JSON.parse(readFileSync(stateFile(), 'utf8')).kind).toBe('checked');
  });
  it('--json prints the pet state only', async () => {
    setup();
    await go(['status', '--json'], scanning(sick));
    const pet = JSON.parse(out);
    expect(pet.kind).toBe('checked');
    expect(pet.at).toBe(NOW.toISOString());
    expect(err).toBe('');
  });
  it('--no-scan prints the saved state without scanning', async () => {
    setup();
    await go(['scan', '--json'], scanning(sick));
    const saved = out;
    out = '';
    const code = await go(['status', '--no-scan', '--json'], async () => {
      throw new Error('must not scan');
    });
    expect(code).toBe(EXIT_OK);
    expect(out).toBe(saved);
  });
  it('--no-scan with no saved state exits 1 and says what to do', async () => {
    setup();
    expect(await go(['status', '--no-scan'])).toBe(EXIT_FAILED);
    expect(err).toContain('repoghoul scan');
  });
  it('uses the saved state as the prior scan (XP for fixed issues)', async () => {
    setup();
    await go(['scan'], scanning(sick));
    out = '';
    await go(['scan', '--json'], scanning({ ...sick, tests: ok({ passed: 4, failed: 0 }) }));
    expect(JSON.parse(out).xp).toBe(3);
  });
  it('shows the unchecked state and does not overwrite the saved state', async () => {
    setup();
    await go(['scan'], scanning(sick));
    const before = readFileSync(stateFile(), 'utf8');
    out = '';
    expect(await go(['scan'], scanning(nothing('tool missing')))).toBe(EXIT_OK);
    expect(out).toContain('unchecked');
    expect(out).toContain('tool missing');
    expect(readFileSync(stateFile(), 'utf8')).toBe(before);
  });
  it('does not create state when the first scan is unchecked', async () => {
    setup();
    await go(['scan'], scanning(nothing('x')));
    expect(existsSync(stateFile())).toBe(false);
  });
  it('ignores a corrupt state file and rescans', async () => {
    setup();
    mkdirSync(join(dir, '.repoghoul'));
    writeFileSync(stateFile(), '{oops');
    expect(await go(['scan'], scanning(sick))).toBe(EXIT_OK);
    expect(JSON.parse(readFileSync(stateFile(), 'utf8')).kind).toBe('checked');
  });
});
