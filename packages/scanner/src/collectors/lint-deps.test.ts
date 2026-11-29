import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ExecResult } from '../exec.js';
import { collectDeps } from './deps.js';
import { collectLint, type Runner } from './lint.js';

const res = (over: Partial<ExecResult>): ExecResult => ({
  code: 0,
  stdout: '',
  stderr: '',
  timedOut: false,
  ...over,
});
const fake =
  (...results: ExecResult[]): Runner =>
  async () =>
    results.shift() ?? res({});

let dir: string | undefined;
function project(files: Record<string, string>): string {
  dir = mkdtempSync(join(tmpdir(), 'ghoul-ld-'));
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(join(dir, p, '..'), { recursive: true });
    writeFileSync(join(dir, p), c);
  }
  return dir;
}
afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

describe('collectLint', () => {
  it('is unknown without an ESLint config', async () => {
    const r = await collectLint(project({ 'a.js': '' }), fake());
    expect(r).toEqual({ status: 'unknown', reason: 'no ESLint config found' });
  });

  it('is unknown when ESLint is not installed', async () => {
    const r = await collectLint(project({ 'eslint.config.js': '' }), fake());
    expect(r.status).toBe('unknown');
  });

  const ready = () => project({ 'eslint.config.js': '', 'node_modules/.bin/eslint': '' });

  it('sums errors and warnings (exit 1 is normal)', async () => {
    const out = JSON.stringify([
      { errorCount: 3, warningCount: 1 },
      { errorCount: 2, warningCount: 4 },
    ]);
    const r = await collectLint(ready(), fake(res({ code: 1, stdout: out })));
    expect(r).toEqual({ status: 'ok', value: { errors: 5, warnings: 5 } });
  });

  it('is unknown when ESLint crashes (exit 2) or prints junk', async () => {
    expect(
      (await collectLint(ready(), fake(res({ code: 2, stderr: 'bad config\n' })))).status,
    ).toBe('unknown');
    expect((await collectLint(ready(), fake(res({ code: 0, stdout: 'nope' })))).status).toBe(
      'unknown',
    );
  });

  it('is unknown on timeout', async () => {
    const r = await collectLint(ready(), fake(res({ code: null, timedOut: true })));
    expect(r).toEqual({ status: 'unknown', reason: 'ESLint timed out' });
  });
});

describe('collectDeps', () => {
  const audit = (v: Record<string, number>) => JSON.stringify({ metadata: { vulnerabilities: v } });

  it('is unknown without package.json', async () => {
    expect((await collectDeps(project({ 'a.js': '' }), fake())).status).toBe('unknown');
  });

  it('counts outdated packages and vulnerabilities by severity', async () => {
    const outdated = JSON.stringify({ a: {}, b: {}, c: {} });
    const r = await collectDeps(
      project({ 'package.json': '{}' }),
      fake(
        res({ code: 1, stdout: outdated }),
        res({ code: 1, stdout: audit({ low: 4, moderate: 2, high: 1, critical: 0 }) }),
      ),
    );
    expect(r).toEqual({ status: 'ok', value: { outdated: 3, moderate: 2, high: 1, critical: 0 } });
  });

  it('treats empty outdated output as zero outdated', async () => {
    const r = await collectDeps(
      project({ 'package.json': '{}' }),
      fake(res({ stdout: '' }), res({ stdout: audit({}) })),
    );
    expect(r).toEqual({ status: 'ok', value: { outdated: 0, moderate: 0, high: 0, critical: 0 } });
  });

  it('is unknown when npm outdated or npm audit report an error', async () => {
    const p = project({ 'package.json': '{}' });
    expect(
      (await collectDeps(p, fake(res({ code: 1, stdout: '{"error":{"code":"ENOTFOUND"}}' }))))
        .status,
    ).toBe('unknown');
    const r = await collectDeps(
      p,
      fake(res({ stdout: '{}' }), res({ code: 1, stdout: '{"error":{"code":"ENOLOCK"}}' })),
    );
    expect(r.status).toBe('unknown');
  });
});
