import { describe, expect, it } from 'vitest';
import { parseArgs } from './args.js';
describe('parseArgs', () => {
  it.each([
    [['scan'], { command: 'scan', json: false, noScan: false }],
    [['status'], { command: 'status', json: false, noScan: false }],
    [['status', '--json'], { command: 'status', json: true, noScan: false }],
    [['status', '--no-scan'], { command: 'status', json: false, noScan: true }],
    [['--json', 'scan'], { command: 'scan', json: true, noScan: false }],
    [['status', '--json', '--no-scan'], { command: 'status', json: true, noScan: true }],
  ])('accepts %j', (argv, args) => {
    expect(parseArgs(argv)).toEqual({ ok: true, args });
  });
  it.each([
    [[], 'missing command'],
    [['feed'], 'unknown command "feed"'],
    [['scan', 'extra'], 'unexpected argument "extra"'],
    [['scan', '--no-scan'], '--no-scan only works with status'],
    [['status', '--bogus'], 'bogus'],
  ])('rejects %j with a clear message', (argv, text) => {
    const r = parseArgs(argv);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain(text);
  });
});
