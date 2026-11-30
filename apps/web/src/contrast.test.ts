import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast.js';

const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'styles.css'), 'utf8');
const tokens = Object.fromEntries(
  [...css.matchAll(/--color-([a-z]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1], m[2]]),
) as Record<string, string>;

describe('contrastRatio', () => {
  it('matches known WCAG values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
    expect(contrastRatio('#ffffff', '#ffffff')).toBe(1);
  });
  it('rejects colours that are not #rrggbb', () => {
    expect(() => contrastRatio('red', '#fff')).toThrow();
  });
});

describe('design tokens', () => {
  it('declares every colour used below', () => {
    for (const name of ['night', 'raised', 'bone', 'muted', 'mint', 'coral', 'ghoul', 'focus']) {
      expect(tokens[name], name).toBeDefined();
    }
  });
  // [text token, background token]: normal text needs 4.5:1.
  const textPairs: [string, string][] = [
    ['bone', 'night'],
    ['bone', 'raised'],
    ['muted', 'night'],
    ['muted', 'raised'],
    ['mint', 'night'],
    ['mint', 'raised'],
    ['coral', 'night'],
    ['coral', 'raised'],
    ['ghoul', 'night'],
    ['ghoul', 'raised'],
    ['night', 'mint'],
  ];
  it.each(textPairs)('%s text on %s is at least 4.5:1', (fg, bg) => {
    expect(contrastRatio(tokens[fg] as string, tokens[bg] as string)).toBeGreaterThanOrEqual(4.5);
  });
  it.each(['night', 'raised'])('focus ring on %s is at least 3:1', (bg) => {
    expect(contrastRatio(tokens.focus as string, tokens[bg] as string)).toBeGreaterThanOrEqual(3);
  });
});
