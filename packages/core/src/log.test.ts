import { describe, expect, it } from 'vitest';
import { createLogger } from './log.js';

describe('createLogger', () => {
  it('writes one JSON line with ts, level, scope, msg and fields', () => {
    const lines: string[] = [];
    const log = createLogger(
      'scanner',
      (l) => lines.push(l),
      () => new Date('2026-11-29T12:00:00Z'),
    );
    log.warn('collector failed', { signal: 'lint' });
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0]!)).toEqual({
      ts: '2026-11-29T12:00:00.000Z',
      level: 'warn',
      scope: 'scanner',
      msg: 'collector failed',
      signal: 'lint',
    });
  });
});
