import type { ScenarioFile } from '@repo-ghoul/core';
import { ProvenanceNote } from '../demo/ProvenanceNote.js';
import { PatientCard } from '../pet/PatientCard.js';
import { StatList } from '../pet/StatList.js';
import { SymptomList } from '../symptoms/SymptomList.js';
import { UncheckedPanel } from '../symptoms/UncheckedPanel.js';
import { VetPanel } from '../symptoms/VetPanel.js';
/** The vet's clipboard: cream paper on a brown board, laid out like a medical chart. */
export function Clipboard({ file }: { file: ScenarioFile | null }) {
  const pet = file?.pet;
  const critical = pet?.kind === 'checked' && pet.mood === 'ghoul';
  const alarmed = pet?.kind === 'checked' && (pet.mood === 'ghoul' || pet.mood === 'sick');
  return (
    <section className="clipboard" aria-labelledby="chart-heading">
      <div className="clip" aria-hidden="true" />
      <div className="paper">
        <header className="chart-head">
          <h2 id="chart-heading">Vet&apos;s chart</h2>
          {critical && <p className="stamp">Critical</p>}
          {pet?.kind === 'checked' && <PatientCard pet={pet} />}
        </header>
        {pet?.kind === 'checked' && (
          <>
            <div className="chart-grid">
              <div className="chart-left">
                <StatList pet={pet} />
                <VetPanel
                  symptoms={pet.symptoms}
                  {...(file ? { commit: file.commit } : {})}
                  alert={alarmed}
                />
              </div>
              <div className="chart-right">
                <SymptomList symptoms={pet.symptoms} />
                {file && <ProvenanceNote file={file} />}
              </div>
            </div>
          </>
        )}
        {pet?.kind === 'unchecked' && (
          <>
            <UncheckedPanel pet={pet} />
            {file && <ProvenanceNote file={file} />}
          </>
        )}
        {!file && <p className="waiting">Waiting for the first scan.</p>}
      </div>
    </section>
  );
}
