import type { CheckedPet } from '@repo-ghoul/core';
import { moodAnnouncement, mulchLine } from './mulch-line.js';
import { Sprite } from './Sprite.js';
const SEGMENTS = 10;
/**
 * The LCD screen: health read-out, the scene with Mulch in it, and Mulch's line.
 * With no pet (loading, or nothing to show) the scene is an empty meadow and `message` is shown.
 * The live region announces mood changes to screen readers (R4.5).
 */
export function PetStage({ pet, message }: { pet: CheckedPet | null; message?: string }) {
  const filled = pet ? Math.round((pet.health / 100) * SEGMENTS) : 0;
  return (
    <div className="lcd">
      <div className="lcd-hud">
        <p className="health">
          <span className="health-label">Health</span>
          {pet ? (
            <>
              <strong className="health-number">{pet.health}</strong>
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
      <div className="lcd-scene">{pet && <Sprite mood={pet.mood} />}</div>
      {pet ? (
        <p className="lcd-line">{mulchLine(pet)}</p>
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
    </div>
  );
}
