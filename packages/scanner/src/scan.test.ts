import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLogger } from '@repo-ghoul/core';
import { afterEach, describe, expect, it } from 'vitest';
import { scan, type Collectors } from './scan.js';
const ok = <T>(value: T) => ({ status: 'ok' as const, value });
const good: Collectors = {
  tests: async () => ok({ passed: 3, failed: 0 }),
  deps: async () => ok({ outdated: 1, moderate: 0, high: 0, critical: 0 }),
  lint: async () => ok({ errors: 0, warnings: 2 }),
  todos: async () => ok({ count: 4 }),
  recency: async () => ok({ daysSinceLastCommit: 2 }),
  a11y: async () => ok({ critical: 0, serious: 0, moderate: 0, minor: 0 }),
};
let dir: string | undefined;
function project(config?: string): string {
  dir = mkdtempSync(join(tmpdir(), 'ghoul-scan-'));
  if (config !== undefined) writeFileSync(join(dir, 'repoghoul.config.json'), config);
  return dir;
}
const lines: string[] = [];
const logger = createLogger(
  'test',
  (l) => lines.push(l),
  () => new Date('2026-11-30T00:00:00Z'),
);
afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = undefined;
  lines.length = 0;
});
describe('scan', () => {
  it('returns all six signals and a timing for each', async () => {
    const r = await scan(project(), { collectors: good, logger });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(Object.keys(r.signals).sort()).toEqual([
      'a11y',
      'deps',
      'lint',
      'recency',
      'tests',
      'todos',
    ]);
    expect(Object.keys(r.timingsMs)).toHaveLength(6);
    expect(lines.filter((l) => JSON.parse(l).msg === 'collector finished')).toHaveLength(6);
  });
  it('stops with a clear message on a config error and runs no collector', async () => {
    let ran = false;
    const collectors: Collectors = {
      ...good,
      tests: async () => ((ran = true), ok({ passed: 0, failed: 0 })),
    };
    const r = await scan(project('{ not json'), { collectors, logger });
    expect(r).toEqual({ ok: false, error: 'repoghoul.config.json: not valid JSON' });
    expect(ran).toBe(false);
  });
  it('turns a thrown error into unknown and keeps the other signals', async () => {
    const collectors: Collectors = {
      ...good,
      lint: async () => {
        throw new Error('boom');
      },
    };
    const r = await scan(project(), { collectors, logger });
    if (!r.ok) throw new Error('expected ok');
    expect(r.signals.lint).toEqual({ status: 'unknown', reason: 'lint check failed: boom' });
    expect(r.signals.todos.status).toBe('ok');
  });
  it('turns a collector that never answers into unknown after its own timeout', async () => {
    const collectors: Collectors = { ...good, deps: () => new Promise(() => {}) };
    const r = await scan(project(), { collectors, logger, timeoutMs: { deps: 20 } });
    if (!r.ok) throw new Error('expected ok');
    expect(r.signals.deps.status).toBe('unknown');
    expect(r.signals.tests.status).toBe('ok');
  });
  it('runs collectors in parallel', async () => {
    const slow = async <T>(v: T) => {
      await new Promise((res) => setTimeout(res, 60));
      return ok(v);
    };
    const collectors: Collectors = {
      ...good,
      tests: () => slow({ passed: 1, failed: 0 }),
      deps: () => slow({ outdated: 0, moderate: 0, high: 0, critical: 0 }),
      lint: () => slow({ errors: 0, warnings: 0 }),
    };
    const t0 = Date.now();
    await scan(project(), { collectors, logger });
    expect(Date.now() - t0).toBeLessThan(150);
  });
  it('passes the config ignore list and the clock to collectors', async () => {
    let seen: unknown;
    const now = new Date('2026-11-30T00:00:00Z');
    const collectors: Collectors = {
      ...good,
      todos: async (_cwd, ctx) => ((seen = [ctx.config.ignore, ctx.now]), ok({ count: 0 })),
    };
    await scan(project('{"ignore":["a/**"]}'), { collectors, logger, now });
    expect(seen).toEqual([['a/**'], now]);
  });
});
