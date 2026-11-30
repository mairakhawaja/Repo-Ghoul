import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ExecResult } from '../exec.js';
import type { Runner } from './lint.js';
import { collectTests } from './tests.js';
const res = (over: Partial<ExecResult>): ExecResult => ({
  code: 0,
  stdout: '',
  stderr: '',
  timedOut: false,
  ...over,
});
let dir: string | undefined;
let reportFile: string | undefined; // content a fake run writes to the --outputFile path
let lastCall: { cmd: string; args: string[]; timeoutMs?: number | undefined } | undefined;
const fake =
  (r: ExecResult): Runner =>
  async (cmd, args, opts) => {
    lastCall = { cmd, args, timeoutMs: opts.timeoutMs };
    const flag = args.find((a) => a.startsWith('--outputFile='));
    if (flag && reportFile !== undefined)
      writeFileSync(flag.slice('--outputFile='.length), reportFile);
    return r;
  };
function project(pkg: object | string | undefined): string {
  dir = mkdtempSync(join(tmpdir(), 'ghoul-t-'));
  if (pkg !== undefined) {
    writeFileSync(join(dir, 'package.json'), typeof pkg === 'string' ? pkg : JSON.stringify(pkg));
  }
  return dir;
}
const vitestPkg = { scripts: { test: 'vitest run' }, devDependencies: { vitest: '^4.0.0' } };
afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = undefined;
  lastCall = undefined;
  reportFile = undefined;
});
describe('collectTests', () => {
  it('is unknown without package.json', async () => {
    expect((await collectTests(project(undefined), fake(res({})))).status).toBe('unknown');
  });
  it('is unknown when package.json is not valid JSON', async () => {
    expect((await collectTests(project('{nope'), fake(res({})))).status).toBe('unknown');
  });
  it('gives 0/0 when there is no test script, without running anything', async () => {
    const r = await collectTests(project({ scripts: {} }), fake(res({})));
    expect(r).toEqual({ status: 'ok', value: { passed: 0, failed: 0 } });
    expect(lastCall).toBeUndefined();
  });
  it('is unknown for a test runner other than Vitest or Jest', async () => {
    const r = await collectTests(project({ scripts: { test: 'mocha' } }), fake(res({})));
    expect(r.status).toBe('unknown');
  });
  it('counts passed and failed from Vitest JSON (exit 1 is normal) with a 120s timeout', async () => {
    const out = JSON.stringify({ numPassedTests: 7, numFailedTests: 2, numFailedTestSuites: 1 });
    const r = await collectTests(project(vitestPkg), fake(res({ code: 1, stdout: out })));
    expect(r).toEqual({ status: 'ok', value: { passed: 7, failed: 2 } });
    expect(lastCall?.args.slice(0, 4)).toEqual(['test', '--silent', '--', '--reporter=json']);
    expect(lastCall?.timeoutMs).toBe(120_000);
  });
  it('reads the report file when the runner writes one instead of printing JSON', async () => {
    reportFile = JSON.stringify({ numPassedTests: 5, numFailedTests: 1 });
    const r = await collectTests(
      project(vitestPkg),
      fake(res({ code: 1, stdout: 'JSON report written to x' })),
    );
    expect(r).toEqual({ status: 'ok', value: { passed: 5, failed: 1 } });
    expect(lastCall?.args.at(-1)).toMatch(/^--outputFile=.+report\.json$/);
  });
  it('uses --json for Jest', async () => {
    const pkg = { scripts: { test: 'jest' }, devDependencies: { jest: '^30.0.0' } };
    const out = JSON.stringify({ numPassedTests: 3, numFailedTests: 0 });
    const r = await collectTests(project(pkg), fake(res({ stdout: out })));
    expect(r).toEqual({ status: 'ok', value: { passed: 3, failed: 0 } });
    expect(lastCall?.args).toContain('--json');
  });
  it('finds the JSON when other output surrounds it', async () => {
    const out = `noise\n${JSON.stringify({ numPassedTests: 1, numFailedTests: 0 })}\nmore`;
    const r = await collectTests(project(vitestPkg), fake(res({ stdout: out })));
    expect(r).toEqual({ status: 'ok', value: { passed: 1, failed: 0 } });
  });
  it('counts failed suites when no individual test failed (for example an import error)', async () => {
    const out = JSON.stringify({ numPassedTests: 0, numFailedTests: 0, numFailedTestSuites: 2 });
    const r = await collectTests(project(vitestPkg), fake(res({ code: 1, stdout: out })));
    expect(r).toEqual({ status: 'ok', value: { passed: 0, failed: 2 } });
  });
  it('is unknown on timeout, spawn error and unreadable output', async () => {
    const p = project(vitestPkg);
    expect((await collectTests(p, fake(res({ code: null, timedOut: true })))).status).toBe(
      'unknown',
    );
    expect((await collectTests(p, fake(res({ code: null, spawnError: 'ENOENT' })))).status).toBe(
      'unknown',
    );
    expect((await collectTests(p, fake(res({ code: 1, stdout: 'garbage' })))).status).toBe(
      'unknown',
    );
  });
});
