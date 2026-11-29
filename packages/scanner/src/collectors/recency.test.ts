import { afterEach, describe, expect, it } from 'vitest';
import { makeEmptyDir, makeRepo, type TempRepo } from '../test-utils.js';
import { collectRecency } from './recency.js';

let repo: TempRepo | undefined;
afterEach(() => repo?.cleanup());

describe('collectRecency', () => {
  it('counts whole days since the last commit', async () => {
    repo = makeRepo({ 'a.txt': 'x' }, '2026-11-01T12:00:00Z');
    const r = await collectRecency(repo.dir, new Date('2026-11-11T13:00:00Z'));
    expect(r).toEqual({ status: 'ok', value: { daysSinceLastCommit: 10 } });
  });

  it('never returns a negative number of days', async () => {
    repo = makeRepo({ 'a.txt': 'x' }, '2026-11-20T12:00:00Z');
    const r = await collectRecency(repo.dir, new Date('2026-11-01T00:00:00Z'));
    expect(r).toEqual({ status: 'ok', value: { daysSinceLastCommit: 0 } });
  });

  it('is unknown outside a git repository', async () => {
    repo = makeEmptyDir();
    const r = await collectRecency(repo.dir, new Date());
    expect(r.status).toBe('unknown');
  });
});
