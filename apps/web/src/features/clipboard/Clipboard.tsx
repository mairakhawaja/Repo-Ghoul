import type { ScenarioFile } from '@repo-ghoul/core';
import { ProvenanceNote } from '../demo/ProvenanceNote.js';
import { PatientCard } from '../pet/PatientCard.js';
import { StatList } from '../pet/StatList.js';
import { SymptomList } from '../symptoms/SymptomList.js';
import { UncheckedPanel } from '../symptoms/UncheckedPanel.js';
import { VetPanel } from '../symptoms/VetPanel.js';
interface Props {
  file: ScenarioFile | null;
  /** The Vet is treating Mulch: symptoms are crossed off one by one. */
  crossing?: boolean;
  /** The Vet is out of its card. */
  away?: boolean;
}
/**
 * The vet's clipboard: cream paper on a brown board, laid out like a medical chart. The paper is a
 * grid (see `.paper` in styles.css) so the Vet card always sits at the bottom of the board.
 */
export function Clipboard({ file, crossing = false, away = false }: Props) {
  const pet = file?.pet;
  const critical = pet?.kind === 'checked' && pet.mood === 'ghoul';
  const alarmed = pet?.kind === 'checked' && (pet.mood === 'ghoul' || pet.mood === 'sick');
  return (
    <section className="clipboard" aria-labelledby="chart-heading">
      <div className="clip" aria-hidden="true" />
      <div className="paper" data-kind={pet?.kind ?? 'waiting'}>
        <header className="chart-head">
          <h2 id="chart-heading">Vet&apos;s chart</h2>
          {critical && <p className="stamp">Critical</p>}
          {pet?.kind === 'checked' && <PatientCard pet={pet} />}
        </header>
        {pet?.kind === 'checked' && (
          <>
            <StatList pet={pet} />
            <SymptomList key={file?.scenario} symptoms={pet.symptoms} crossing={crossing} />
            <VetPanel
              symptoms={pet.symptoms}
              {...(file ? { commit: file.commit } : {})}
              alert={alarmed}
              away={away}
            />
          </>
        )}
        {pet?.kind === 'unchecked' && <UncheckedPanel pet={pet} />}
        {!file && <p className="waiting">Waiting for the first scan.</p>}
        {file && <ProvenanceNote file={file} />}
      </div>
    </section>
  );
}
