import type { Mood } from '@repo-ghoul/core';

/** Pixel character to colour. Characters missing here (".") are transparent. */
export type Palette = Record<string, string>;

const BASE: Palette = {
  K: '#10171f',
  C: '#ff6b6b',
  S: '#f4efe6',
  B: '#f4efe6',
  E: '#10171f',
  L: '#4f7f2f',
  M: '#10171f',
  P: '#ffb3b3',
  Y: '#ffd166',
};

export const PALETTES: Record<Mood, Palette> = {
  happy: BASE,
  hungry: { ...BASE, C: '#f2a8a8', P: '#f4efe6' },
  sick: { ...BASE, C: '#9aa86a', S: '#d6e29a', B: '#c4e6c8', P: '#9fd6a8' },
  ghoul: { ...BASE, C: '#6e5a63', S: '#b6ff4d', B: '#a9bfae', P: '#a9bfae', L: '#4f7f2f' },
  revived: BASE,
};
