import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { SignalResult } from '@repo-ghoul/core';
import { run } from '../exec.js';
import type { Runner } from './lint.js';

export type DepsValue = { outdated: number; moderate: number; high: number; critical: number };

/** Outdated packages (`npm outdated`) and known vulnerabilities (`npm audit`). */
export async function collectDeps(
  cwd: string,
  runner: Runner = run,
): Promise<SignalResult<DepsValue>> {
  if (!existsSync(join(cwd, 'package.json'))) {
    return { status: 'unknown', reason: 'no package.json found' };
  }

  // `npm outdated` exits 1 when anything is outdated, with the details on stdout as JSON.
  const out = await runner('npm', ['outdated', '--json'], { cwd, timeoutMs: 60_000 });
  if (out.timedOut) return { status: 'unknown', reason: 'npm outdated timed out' };
  if (out.spawnError) return { status: 'unknown', reason: `could not run npm: ${out.spawnError}` };
  let outdated: number;
  try {
    const text = out.stdout.trim();
    const parsed: unknown = text === '' ? {} : JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || 'error' in parsed) {
      return { status: 'unknown', reason: 'npm outdated failed (offline or registry error)' };
    }
    outdated = Object.keys(parsed).length;
  } catch {
    return { status: 'unknown', reason: 'could not read npm outdated output' };
  }

  // `npm audit` exits 1 when vulnerabilities exist; JSON `error` means the audit itself failed.
  const audit = await runner('npm', ['audit', '--json'], { cwd, timeoutMs: 60_000 });
  if (audit.timedOut) return { status: 'unknown', reason: 'npm audit timed out' };
  if (audit.spawnError)
    return { status: 'unknown', reason: `could not run npm audit: ${audit.spawnError}` };
  try {
    const parsed = JSON.parse(audit.stdout) as {
      error?: unknown;
      metadata?: { vulnerabilities?: Record<string, number> };
    };
    const v = parsed.metadata?.vulnerabilities;
    if (parsed.error || !v) {
      return { status: 'unknown', reason: 'npm audit failed (offline, or no lockfile)' };
    }
    return {
      status: 'ok',
      value: { outdated, moderate: v.moderate ?? 0, high: v.high ?? 0, critical: v.critical ?? 0 },
    };
  } catch {
    return { status: 'unknown', reason: 'could not read npm audit output' };
  }
}
