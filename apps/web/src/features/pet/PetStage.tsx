import type { CheckedPet } from '@repo-ghoul/core';
import { moodAnnouncement, mulchLine, stageLabel } from './mulch-line.js';
import { HealthBar } from './HealthBar.js';
import { Sprite } from './Sprite.js';

/**
 * The pet: sprite, mood and stage as text, health bar and a line in Mulch's voice.
 * The live region announces mood changes to screen readers (R4.5).
 */
export function PetStage({ pet }: { pet: CheckedPet }) {
  return (
    <section className="card pet-stage" aria-labelledby="pet-heading">
      <h2 id="pet-heading">Mulch the {stageLabel(pet)}</h2>
      <Sprite mood={pet.mood} />
      <p className="pet-mood">
        Mood: <strong>{pet.mood}</strong>
        {pet.isGhoul && pet.mood !== 'ghoul' ? ' (ghoul)' : ''} · Stage: {stageLabel(pet)} ·{' '}
        {pet.xp} XP
      </p>
      <HealthBar health={pet.health} />
      <p className="pet-line">{mulchLine(pet)}</p>
      <p role="status" className="visually-hidden">
        {moodAnnouncement(pet)}
      </p>
    </section>
  );
}
