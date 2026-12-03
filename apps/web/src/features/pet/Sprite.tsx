import type { Mood } from '@repo-ghoul/core';
import { SPRITE_ALT, SPRITE_SIZE, spriteRects } from './sprites/sprites.js';
/**
 * Mulch as an SVG pixel sprite. The idle animation is CSS only and is off under reduced motion.
 * A `decorative` sprite (the one fading out during a change) is hidden from assistive tech.
 */
export function Sprite({ mood, decorative = false }: { mood: Mood; decorative?: boolean }) {
  return (
    <svg
      className={`sprite sprite--${mood}`}
      viewBox={`0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}`}
      shapeRendering="crispEdges"
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': SPRITE_ALT[mood] })}
    >
      {spriteRects(mood).map((r) => (
        <rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.width} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}
