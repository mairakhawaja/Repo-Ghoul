import type { SignalName } from '@repo-ghoul/core';
/** 8x8 pixel icons, one per care stat. "X" is a filled pixel. They are decorative. */
const ICONS: Record<SignalName, readonly string[]> = {
  tests: [
    '.XX..XX.',
    'XXXXXXXX',
    'XXXXXXXX',
    'XXXXXXXX',
    '.XXXXXX.',
    '..XXXX..',
    '...XX...',
    '........',
  ],
  deps: [
    '....XX..',
    '....X...',
    '.XXXXXX.',
    'XXXXXXXX',
    'XXXXXXXX',
    'XXXXXXXX',
    '.XXXXXX.',
    '..X..X..',
  ],
  lint: [
    '...XX...',
    '...XX...',
    '.XXXXXX.',
    'XXXXXXXX',
    '.XXXXXX.',
    '...XX...',
    '...XX...',
    '........',
  ],
  todos: [
    '..XXXX..',
    '.X....X.',
    '.X....X.',
    'XXXXXXXX',
    'XXXXXXXX',
    'XXXXXXXX',
    'XXXXXXXX',
    '.XXXXXX.',
  ],
  recency: [
    '.....XX.',
    '....XX..',
    '...XX...',
    '..XXXXX.',
    '....XX..',
    '...XX...',
    '..XX....',
    '..X.....',
  ],
  a11y: [
    '........',
    '..XXXX..',
    '.XX..XX.',
    'XX.XX.XX',
    'XX.XX.XX',
    '.XX..XX.',
    '..XXXX..',
    '........',
  ],
};
export function StatIcon({ name }: { name: SignalName }) {
  return (
    <svg
      className="stat-icon"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name].flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === 'X' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null,
        ),
      )}
    </svg>
  );
}
