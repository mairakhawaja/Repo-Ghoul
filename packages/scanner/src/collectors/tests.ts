import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { SignalResult } from '@repo-ghoul/core';
import { run } from '../exec.js';
import type { Runner } from './lint.js';
export type TestsValue = { passed: number; failed: number };
type PackageJson = {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};
/** Run the project's own `npm test` (Vitest or Jest, JSON reporter) and count results. */
export async function collectTests(
  cwd: string,
  runner: Runner = run,
): Promise<SignalResult<TestsValue>> {
  const pkgPath = join(cwd, 'package.json');
  if (!existsSync(pkgPath)) return { status: 'unknown', reason: 'no package.json found' };
  let pkg: PackageJson;
  try {
    pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as PackageJson;
  } catch {
    return { status: 'unknown', reason: 'could not read package.json' };
  }
  if (!pkg.scripts?.test) return { status: 'ok', value: { passed: 0, failed: 0 } };
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const flag = 'vitest' in deps ? '--reporter=json' : 'jest' in deps ? '--json' : undefined;
  if (!flag) {
    return {
      status: 'unknown',
      reason: 'test runner is not Vitest or Jest, so results cannot be read',
    };
  }
  // Newer Vitest writes the JSON report to a file instead of stdout, so ask for a known file.
  const outDir = mkdtempSync(join(tmpdir(), 'ghoul-tests-'));
  const outFile = join(outDir, 'report.json');
  let r;
  let fileText = '';
  try {
    r = await runner('npm', ['test', '--silent', '--', flag, `--outputFile=${outFile}`], {
      cwd,
      timeoutMs: 120_000,
    });
    if (existsSync(outFile)) fileText = readFileSync(outFile, 'utf8');
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
  if (r.timedOut) return { status: 'unknown', reason: 'tests timed out after 120 seconds' };
  if (r.spawnError) return { status: 'unknown', reason: `could not run npm: ${r.spawnError}` };
  const report = parseReport(fileText) ?? parseReport(r.stdout);
  if (!report) {
    return { status: 'unknown', reason: `could not read test output (exit ${r.code})` };
  }
  const failed =
    report.numFailedTests === 0 && report.numFailedTestSuites > 0
      ? report.numFailedTestSuites
      : report.numFailedTests;
  return { status: 'ok', value: { passed: report.numPassedTests, failed } };
}
interface Report {
  numPassedTests: number;
  numFailedTests: number;
  numFailedTestSuites: number;
}
/** The JSON may be surrounded by other output, so fall back to the outermost braces. */
function parseReport(stdout: string): Report | undefined {
  const start = stdout.indexOf('{');
  const end = stdout.lastIndexOf('}');
  if (start < 0 || end <= start) return undefined;
  try {
    const j = JSON.parse(stdout.slice(start, end + 1)) as Partial<Report>;
    if (typeof j.numPassedTests !== 'number' || typeof j.numFailedTests !== 'number') {
      return undefined;
    }
    return {
      numPassedTests: j.numPassedTests,
      numFailedTests: j.numFailedTests,
      numFailedTestSuites: j.numFailedTestSuites ?? 0,
    };
  } catch {
    return undefined;
  }
}
