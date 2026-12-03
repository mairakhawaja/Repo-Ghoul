import type { Mood } from '@repo-ghoul/core';
import { GRIDS } from './grids.js';
import { PALETTES, type Palette } from './palettes.js';

export const SPRITE_SIZE = 24;

/** Text alternatives, one per mood (R4.5: the mood is available as text). */
export const SPRITE_ALT: Record<Mood, string> = {
  happy: 'Mulch the mushroom pet is happy, with a bright coral cap and a big smile.',
  hungry: 'Mulch the mushroom pet is hungry, with a pale cap and an open mouth.',
  sick: 'Mulch the mushroom pet is sick, with a green tint and a drooping cap.',
  ghoul:
    'Mulch the mushroom pet is a ghoul, with a wilted cap, glowing green spots and moss over one eye.',
  revived: 'Mulch the mushroom pet is revived, with a bright cap and sparkles.',
};

export interface Rect {
  x: number;
  y: number;
  width: number;
  fill: string;
}

/** Merge horizontal runs of the same colour so the SVG has fewer rects. */
export function gridToRects(grid: readonly string[], palette: Palette): Rect[] {
  const rects: Rect[] = [];
  grid.forEach((line, y) => {
    let x = 0;
    while (x < line.length) {
      const ch = line.charAt(x);
      const fill = palette[ch];
      if (fill === undefined) {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < line.length && line.charAt(end) === ch) end += 1;
      rects.push({ x, y, width: end - x, fill });
      x = end;
    }
  });
  return rects;
}

export const spriteRects = (mood: Mood): Rect[] => gridToRects(GRIDS[mood], PALETTES[mood]);
export const spriteGrid = (mood: Mood): readonly string[] => GRIDS[mood];
export const spritePalette = (mood: Mood): Palette => PALETTES[mood];

/** Moods whose eyes are two 2x2 blocks, so a blink can lower the top row of each. */
const BLINKING: readonly Mood[] = ['happy', 'hungry', 'revived'];
/**
 * The pixels that close the eyes in a blink: the top row of each eye, in the body colour. A blink
 * is drawn over the sprite, so Mulch's own pixels never change. Empty for moods that do not blink.
 */
export function blinkRects(mood: Mood): Rect[] {
  if (!BLINKING.includes(mood)) return [];
  const grid = GRIDS[mood];
  const fill = PALETTES[mood].B;
  if (fill === undefined) return [];
  const lids: Rect[] = [];
  grid.forEach((line, y) => {
    let x = 0;
    while (x < line.length) {
      if (line.charAt(x) === 'E' && grid[y - 1]?.charAt(x) !== 'E') {
        let end = x + 1;
        while (end < line.length && line.charAt(end) === 'E') end += 1;
        lids.push({ x, y, width: end - x, fill });
        x = end;
      } else {
        x += 1;
      }
    }
  });
  return lids;
}
