import { describe, expect, it } from 'vitest';
import {
  a11yStat,
  depsStat,
  lintStat,
  recencyStat,
  testsStat,
  todosStat,
  toStat,
} from './stats.js';

describe('toStat', () => {
  it('clamps, rounds and handles non-finite numbers', () => {
    expect(toStat(-5)).toBe(0);
    expect(toStat(140)).toBe(100);
    expect(toStat(49.5)).toBe(50);
    expect(toStat(Number.NaN)).toBe(0);
  });
});

describe('testsStat', () => {
  it('scores all passing as 100', () => expect(testsStat({ passed: 10, failed: 0 })).toBe(100));
  it('scores all failing as 0', () => expect(testsStat({ passed: 0, failed: 7 })).toBe(0));
  it('scores partial failures by share', () =>
    expect(testsStat({ passed: 3, failed: 1 })).toBe(75));
  it('scores no tests as 40', () => expect(testsStat({ passed: 0, failed: 0 })).toBe(40));
});

describe('depsStat', () => {
  it('starts at 100', () =>
    expect(depsStat({ outdated: 0, moderate: 0, high: 0, critical: 0 })).toBe(100));
  it('subtracts per outdated and severity', () =>
    expect(depsStat({ outdated: 2, moderate: 1, high: 1, critical: 0 })).toBe(62));
  it('floors at 0', () =>
    expect(depsStat({ outdated: 30, moderate: 0, high: 0, critical: 3 })).toBe(0));
});

describe('lintStat', () => {
  it('subtracts 5 per error and 1 per warning', () =>
    expect(lintStat({ errors: 3, warnings: 4 })).toBe(81));
  it('floors at 0', () => expect(lintStat({ errors: 25, warnings: 0 })).toBe(0));
});

describe('todosStat', () => {
  it('subtracts 4 per item', () => expect(todosStat({ count: 5 })).toBe(80));
  it('floors at 0', () => expect(todosStat({ count: 40 })).toBe(0));
});

describe('recencyStat', () => {
  it('is 100 up to 3 days', () => {
    expect(recencyStat({ daysSinceLastCommit: 0 })).toBe(100);
    expect(recencyStat({ daysSinceLastCommit: 3 })).toBe(100);
  });
  it('falls linearly to 0 at 60 days', () => {
    expect(recencyStat({ daysSinceLastCommit: 31 })).toBe(51); // 100 - 28*100/57
    expect(recencyStat({ daysSinceLastCommit: 60 })).toBe(0);
    expect(recencyStat({ daysSinceLastCommit: 400 })).toBe(0);
  });
});

describe('a11yStat', () => {
  it('subtracts by severity', () =>
    expect(a11yStat({ critical: 1, serious: 1, moderate: 1, minor: 1 })).toBe(68));
  it('scores 6 images without alt (critical) as 10', () =>
    expect(a11yStat({ critical: 6, serious: 0, moderate: 0, minor: 0 })).toBe(10));
});
