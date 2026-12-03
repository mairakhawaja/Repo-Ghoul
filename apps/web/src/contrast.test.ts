import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast.js';
const here = dirname(fileURLToPath(import.meta.url));
/** The colour rules live in styles.css and motion.css; both are checked. */
const css = ['styles.css', 'motion.css']
  .map((file) => readFileSync(join(here, file), 'utf8'))
  .join('\n');
const collect = (prefix: string) =>
  Object.fromEntries(
    [...css.matchAll(new RegExp(`--${prefix}-([a-z]+):\\s*(#[0-9a-f]{6});`, 'gi'))].map((m) => [
      m[1],
      m[2],
    ]),
  ) as Record<string, string>;
const tokens = collect('color');
const worlds = collect('world');
const glows = collect('glow');
/** The page lays a glow of this strength over the mood background (see `.world` in styles.css). */
const GLOW_ALPHA = 0.22;
const mix = (glow: string, bg: string): string => {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) =>
    Math.round(ch(glow, i) * GLOW_ALPHA + ch(bg, i) * (1 - GLOW_ALPHA))
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${out.join('')}`;
};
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
    for (const name of [
      'plum',
      'dusk',
      'pumpkin',
      'brown',
      'candle',
      'cream',
      'coral',
      'ghoul',
      'lilac',
      'ember',
    ]) {
      expect(tokens[name], name).toBeDefined();
    }
  });
  it('uses the agreed palette', () => {
    expect(tokens).toMatchObject({
      plum: '#2e1a3a',
      dusk: '#4a2b4f',
      pumpkin: '#e8762b',
      brown: '#6b4226',
      candle: '#ffd166',
      cream: '#f4e9d8',
      coral: '#ff6b6b',
      ghoul: '#b6ff4d',
    });
  });
  // [text token, background token]: normal text needs 4.5:1.
  const textPairs: [string, string][] = [
    // On the LCD, the header strips and the Vet panel (dark surfaces).
    ['cream', 'plum'],
    ['cream', 'dusk'],
    ['lilac', 'plum'],
    ['lilac', 'dusk'],
    ['candle', 'plum'],
    ['candle', 'dusk'],
    ['ghoul', 'plum'],
    ['ghoul', 'dusk'],
    // On the cream paper and the cream device body.
    ['plum', 'cream'],
    ['brown', 'cream'],
    ['ember', 'cream'],
    // Key labels, tags and buttons.
    ['plum', 'pumpkin'],
    ['plum', 'candle'],
    ['cream', 'brown'],
    ['cream', 'ember'],
    ['plum', 'ghoul'],
  ];
  it.each(textPairs)('%s text on %s is at least 4.5:1', (fg, bg) => {
    expect(contrastRatio(tokens[fg] as string, tokens[bg] as string)).toBeGreaterThanOrEqual(4.5);
  });
  // Non-text parts that carry meaning (stat bars, keys, focus ring) need 3:1.
  it.each([
    ['ember', 'cream'],
    ['plum', 'cream'],
    ['candle', 'plum'],
    ['candle', 'dusk'],
  ])('focus ring and bar colour %s on %s is at least 3:1', (fg, bg) => {
    expect(contrastRatio(tokens[fg] as string, tokens[bg] as string)).toBeGreaterThanOrEqual(3);
  });
});
describe('mood backgrounds', () => {
  const moods = ['quiet', 'happy', 'hungry', 'sick', 'ghoul', 'revived'];
  it('declares a background for every mood', () => {
    for (const mood of moods) expect(worlds[mood], mood).toBeDefined();
  });
  // The intro text is cream on the page background, at its brightest point under the glow.
  it.each(['happy', 'hungry', 'sick', 'ghoul', 'revived'])(
    'cream and candle text on the %s background, with its glow, is at least 4.5:1',
    (mood) => {
      const bg = mix(glows[mood] as string, worlds[mood] as string);
      expect(contrastRatio(tokens.cream as string, bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(tokens.candle as string, bg)).toBeGreaterThanOrEqual(4.5);
    },
  );
  it('cream and candle text on the quiet background is at least 4.5:1', () => {
    expect(contrastRatio(tokens.cream as string, worlds.quiet as string)).toBeGreaterThanOrEqual(
      4.5,
    );
    expect(contrastRatio(tokens.candle as string, worlds.quiet as string)).toBeGreaterThanOrEqual(
      4.5,
    );
  });
});
describe('ghoul green is reserved for sickness', () => {
  // Only the ghoul sprite uses this animation, so it is removed before the check.
  const bare = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@keyframes sprite-glow\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/, '');
  const ALLOWED = /data-mood='(sick|ghoul)'|^:root$|\.sprite--ghoul/;
  const rules = bare.match(/[^{}]+\{[^{}]*\}/g) ?? [];
  const green = /var\(--color-ghoul\)|var\(--glow-ghoul\)|#b6ff4d|182 255 77/i;
  it('is only used under the sick and ghoul moods, the ghoul sprite and the token list', () => {
    const offenders = rules
      .filter((rule) => green.test(rule))
      .map((rule) => (rule.split('{')[0] ?? '').replace(/\s+/g, ' ').trim())
      .filter((selector) => !ALLOWED.test(selector));
    expect(offenders).toEqual([]);
  });
  it('is still used somewhere, so the check is not vacuous', () => {
    expect(rules.some((rule) => green.test(rule) && /data-mood='ghoul'/.test(rule))).toBe(true);
  });
});
