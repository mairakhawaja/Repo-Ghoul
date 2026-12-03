import type { CheckedPet } from '@repo-ghoul/core';
import { stageLabel } from './mulch-line.js';
/** Pet info labelled like a virtual pet: life stage, mood and XP. */
export function PatientCard({ pet }: { pet: CheckedPet }) {
  return (
    <div className="patient">
      <p className="field">
        <span className="field-label">Patient</span>
        <span className="field-value">Mulch</span>
      </p>
      <p className="field">
        <span className="field-label">Life stage</span>
        <span className="field-value">
          {stageLabel(pet)} · {pet.xp} XP
        </span>
      </p>
      <p className="field pet-mood">
        <span className="field-label">Mood</span>
        <span className="field-value">
          <strong>{pet.mood}</strong>
          {pet.isGhoul && pet.mood !== 'ghoul' ? ' (ghoul)' : ''}
        </span>
      </p>
    </div>
  );
}
