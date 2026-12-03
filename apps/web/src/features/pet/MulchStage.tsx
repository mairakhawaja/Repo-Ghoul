import type { CheckedPet, Mood } from '@repo-ghoul/core';
import { useEffect, useRef, useState } from 'react';
import type { Step } from '../motion/choreography.js';
import { EASE_OUT, T } from '../motion/timings.js';
import { Sprite } from './Sprite.js';
import { isCoolingDown, pokeLine } from './poke-lines.js';
import { SPRITE_SIZE, blinkRects } from './sprites/sprites.js';
interface Props {
  pet: CheckedPet;
  hatching: boolean;
  step: Step;
  reduced: boolean;
  /** Called with what Mulch says when poked. */
  onSay: (line: string) => void;
}
/** How the old sprite hands over to the new one, by what is happening on the page. */
const morphFor = (step: Step, mood: Mood): 'wilt' | 'revive' | 'fade' => {
  if (step === 'break' && (mood === 'ghoul' || mood === 'sick')) return 'wilt';
  if (step === 'heal-revive') return 'revive';
  return 'fade';
};
const MORPH_MS = { wilt: T.wilt, revive: T.revive, fade: T.fade } as const;
/**
 * Mulch on the scene: idle bob and blink, the wilt or the happy bounce when the mood changes,
 * and a poke button (keyboard accessible) that squishes him and makes him talk.
 */
export function MulchStage({ pet, hatching, step, reduced, onSay }: Props) {
  const mulchRef = useRef<HTMLDivElement>(null);
  const lastPoke = useRef<number | null>(null);
  const lastLine = useRef<string | undefined>(undefined);
  // The sprite we are leaving stays for the length of the hand-over, then goes.
  const [seen, setSeen] = useState(pet.mood);
  const [ghost, setGhost] = useState<{ mood: Mood; id: number } | null>(null);
  if (seen !== pet.mood) {
    setSeen(pet.mood);
    setGhost({ mood: seen, id: (ghost?.id ?? 0) + 1 });
  }
  const morph = ghost ? morphFor(step, pet.mood) : undefined;
  useEffect(() => {
    if (!ghost) return;
    const id = window.setTimeout(() => setGhost(null), MORPH_MS[morph ?? 'fade'] + 80);
    return () => window.clearTimeout(id);
  }, [ghost, morph]);
  const lids = blinkRects(pet.mood);
  const poke = () => {
    const now = performance.now();
    if (isCoolingDown(now, lastPoke.current, T.pokeCooldown)) return;
    lastPoke.current = now;
    const line = pokeLine(pet, Math.random, lastLine.current);
    lastLine.current = line;
    onSay(line);
    if (!reduced) {
      mulchRef.current?.animate(
        [
          { transform: 'scale(1, 1)' },
          { transform: 'scale(1.12, 0.84)', offset: 0.3 },
          { transform: 'scale(0.97, 1.05)', offset: 0.65 },
          { transform: 'scale(1, 1)' },
        ],
        { duration: T.squish, easing: EASE_OUT },
      );
    }
  };
  return (
    <>
      <div
        ref={mulchRef}
        className="mulch"
        data-mood={pet.mood}
        {...(morph ? { 'data-morph': morph } : {})}
        {...(hatching ? { 'data-hatching': 'true' } : {})}
      >
        <span className="mulch-glow" aria-hidden="true" />
        {ghost && (
          <div key={`ghost-${ghost.id}`} className="sprite-layer sprite-layer--ghost">
            <Sprite mood={ghost.mood} decorative />
          </div>
        )}
        <div key={`live-${pet.mood}`} className="sprite-layer sprite-layer--live">
          <div className="sprite-body" data-mood={pet.mood}>
            <Sprite mood={pet.mood} />
            {lids.length > 0 && (
              <svg
                className="blink"
                viewBox={`0 0 ${SPRITE_SIZE} ${SPRITE_SIZE}`}
                shapeRendering="crispEdges"
                aria-hidden="true"
                focusable="false"
              >
                {lids.map((r) => (
                  <rect
                    key={`${r.x}-${r.y}`}
                    x={r.x}
                    y={r.y}
                    width={r.width}
                    height={1}
                    fill={r.fill}
                  />
                ))}
              </svg>
            )}
          </div>
        </div>
      </div>
      {!hatching && (
        <button type="button" className="poke" aria-label="Poke Mulch" onClick={poke} />
      )}
    </>
  );
}
