import { MOODS } from '@repo-ghoul/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Sprite } from '../Sprite.js';
import {
  blinkRects,
  gridToRects,
  SPRITE_ALT,
  spriteGrid,
  spritePalette,
  SPRITE_SIZE,
  spriteRects,
} from './sprites.js';

describe('sprite grids', () => {
  it.each(MOODS)('%s is 24x24 and uses only palette colours', (mood) => {
    const grid = spriteGrid(mood);
    expect(grid).toHaveLength(SPRITE_SIZE);
    const palette = spritePalette(mood);
    for (const line of grid) {
      expect(line).toHaveLength(SPRITE_SIZE);
      for (const ch of line) expect(ch === '.' || palette[ch] !== undefined, `"${ch}"`).toBe(true);
    }
  });
  it('gives every mood a different picture', () => {
    const pictures = MOODS.map((m) => JSON.stringify([spriteGrid(m), spritePalette(m)]));
    expect(new Set(pictures).size).toBe(MOODS.length);
  });
  it('has a text alternative that names the mood for every mood', () => {
    for (const mood of MOODS) expect(SPRITE_ALT[mood].toLowerCase()).toContain(mood);
  });
});

describe('gridToRects', () => {
  it('merges runs of one colour and skips empty pixels', () => {
    expect(gridToRects(['.AA.B', 'C....'], { A: '#111111', B: '#222222', C: '#333333' })).toEqual([
      { x: 1, y: 0, width: 2, fill: '#111111' },
      { x: 4, y: 0, width: 1, fill: '#222222' },
      { x: 0, y: 1, width: 1, fill: '#333333' },
    ]);
  });
  it('covers exactly the non-empty pixels of each sprite', () => {
    for (const mood of MOODS) {
      const filled = spriteGrid(mood).join('').replaceAll('.', '').length;
      expect(spriteRects(mood).reduce((n, r) => n + r.width, 0)).toBe(filled);
    }
  });
});

describe('Sprite', () => {
  it.each(MOODS)('renders an accessible SVG for %s', (mood) => {
    const html = renderToStaticMarkup(createElement(Sprite, { mood }));
    expect(html).toContain('role="img"');
    expect(html).toContain(`aria-label="${SPRITE_ALT[mood]}"`);
    expect(html).toContain(`sprite--${mood}`);
    expect(html).toContain('shape-rendering="crispEdges"');
    expect(html).toContain('viewBox="0 0 24 24"');
  });
});
describe('blinkRects', () => {
  it('lowers the top row of both eyes for the moods that blink', () => {
    for (const mood of ['happy', 'hungry', 'revived'] as const) {
      const lids = blinkRects(mood);
      expect(lids).toHaveLength(2);
      for (const lid of lids) {
        expect(lid.width).toBe(2);
        expect(lid.fill).toBe('#f4efe6');
      }
    }
  });
  it('does not blink when sick or a ghoul, whose eyes are drawn differently', () => {
    expect(blinkRects('sick')).toEqual([]);
    expect(blinkRects('ghoul')).toEqual([]);
  });
  it('covers only pixels that are an eye in the sprite, on its top row', () => {
    const grid = spriteGrid('happy');
    for (const lid of blinkRects('happy')) {
      expect(grid[lid.y]?.slice(lid.x, lid.x + lid.width)).toBe('EE');
      expect(grid[lid.y - 1]?.charAt(lid.x)).not.toBe('E');
    }
  });
});
