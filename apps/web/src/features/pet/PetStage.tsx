import type { CheckedPet } from '@repo-ghoul/core';
import { useEffect, useState } from 'react';
import { SPARKLING, type Step } from '../motion/choreography.js';
import { useVetFlight } from '../motion/VetFlight.js';
import { T } from '../motion/timings.js';
import { MulchStage } from './MulchStage.js';
import { Fireflies, SceneLayers, Sparkles, Spore } from './SceneFx.js';
import { RollingNumber } from './RollingNumber.js';
import { moodAnnouncement, mulchLine } from './mulch-line.js';
const SEGMENTS = 10;
/** What the screen needs to know about the animation in progress. */
export interface StageFx {
  hatching: boolean;
  step: Step;
  reduced: boolean;
}
const NO_FX: StageFx = { hatching: false, step: 'idle', reduced: false };
/**
 * The LCD screen: health read-out, the scene with Mulch in it, and Mulch's line.
 * With no pet (loading, or nothing to show) the scene is an empty meadow and `message` is shown.
 * The live region announces mood changes to screen readers (R4.5).
 */
export function PetStage({
  pet,
  message,
  fx = NO_FX,
  badge,
}: {
  pet: CheckedPet | null;
  message?: string;
  fx?: StageFx;
  /** A short label in the screen's corner, e.g. "Replay" while the Vet's visit plays. */
  badge?: string;
}) {
  const flight = useVetFlight();
  const filled = pet ? Math.round((pet.health / 100) * SEGMENTS) : 0;
  // What Mulch said when poked replaces his usual line for a few seconds.
  const [said, setSaid] = useState<string | null>(null);
  useEffect(() => {
    if (said === null) return;
    const id = window.setTimeout(() => setSaid(null), T.pokeLine);
    return () => window.clearTimeout(id);
  }, [said]);
  const mood = pet?.mood;
  useEffect(() => setSaid(null), [mood]);
  return (
    <div className="lcd">
      {badge && <p className="lcd-badge">{badge}</p>}
      <div className="lcd-hud">
        <p className="health">
          <span className="health-label">Health</span>
          {pet ? (
            <>
              <RollingNumber value={pet.health} className="health-number" />
              <span className="health-max">/100</span>
            </>
          ) : (
            <span className="health-max">--</span>
          )}
        </p>
        <div className="seg-bar" aria-hidden="true">
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <span key={i} className="seg" data-on={i < filled ? 'true' : undefined} />
          ))}
        </div>
      </div>
      <div className="lcd-scene" ref={flight?.sceneRef}>
        <SceneLayers />
        <Fireflies />
        {fx.hatching && <Spore />}
        {pet && (
          <MulchStage
            pet={pet}
            hatching={fx.hatching}
            step={fx.step}
            reduced={fx.reduced}
            onSay={setSaid}
          />
        )}
        {!fx.reduced && SPARKLING.includes(fx.step) && <Sparkles />}
      </div>
      {pet ? (
        <p className="lcd-line" data-said={said ? 'true' : undefined}>
          {said ?? mulchLine(pet)}
        </p>
      ) : (
        <p className="lcd-line" role="status">
          {message ?? 'No signal.'}
        </p>
      )}
      {pet && (
        <p role="status" className="visually-hidden">
          {moodAnnouncement(pet)}
        </p>
      )}
      <p role="status" className="visually-hidden">
        {said ?? ''}
      </p>
    </div>
  );
}
