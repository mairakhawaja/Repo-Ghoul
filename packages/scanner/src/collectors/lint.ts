import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { SignalResult } from '@repo-ghoul/core';
import { run, type ExecResult } from '../exec.js';

export type LintValue = { errors: number; warnings: number };
export type Runner = (
  cmd: string,
  args: string[],
  opts: { cwd: string; timeoutMs?: number },
) => Promise<ExecResult>;

const CONFIGS = [
  'eslint.config.js',
  'eslint.config.mjs',
  'eslint.config.cjs',
  'eslint.config.ts',
  '.eslintrc',
  '.eslintrc.js',
  '.eslintrc.cjs',
  '.eslintrc.json',
  '.eslintrc.yml',
  '.eslintrc.yaml',
];

/** Run the project's own ESLint and count errors and warnings. */
export async function collectLint(
  cwd: string,
  runner: Runner = run,
): Promise<SignalResult<LintValue>> {
  if (!CONFIGS.some((c) => existsSync(join(cwd, c)))) {
    return { status: 'unknown', reason: 'no ESLint config found' };
  }
  const bin = join(cwd, 'node_modules', '.bin', 'eslint');
  if (!existsSync(bin)) {
    return { status: 'unknown', reason: 'ESLint is not installed (run npm install first)' };
  }
  const r = await runner(bin, ['.', '-f', 'json'], { cwd, timeoutMs: 60_000 });
  if (r.timedOut) return { status: 'unknown', reason: 'ESLint timed out' };
  if (r.spawnError) return { status: 'unknown', reason: `could not run ESLint: ${r.spawnError}` };
  // ESLint exits 0 (clean) or 1 (lint errors). Anything else is a crash or bad config.
  if (r.code !== 0 && r.code !== 1) {
    return { status: 'unknown', reason: `ESLint failed (exit ${r.code}): ${firstLine(r.stderr)}` };
  }
  try {
    const files = JSON.parse(r.stdout) as Array<{ errorCount: number; warningCount: number }>;
    return {
      status: 'ok',
      value: {
        errors: files.reduce((n, f) => n + f.errorCount, 0),
        warnings: files.reduce((n, f) => n + f.warningCount, 0),
      },
    };
  } catch {
    return { status: 'unknown', reason: 'could not read ESLint output' };
  }
}

function firstLine(s: string): string {
  return s.trim().split('\n')[0] ?? '';
}
