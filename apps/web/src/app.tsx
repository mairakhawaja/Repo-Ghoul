import { DemoControls } from './features/demo/DemoControls.js';
import { ProvenanceNote } from './features/demo/ProvenanceNote.js';
import { useScenario } from './features/demo/useScenario.js';
import { PetStage } from './features/pet/PetStage.js';
import { StatList } from './features/pet/StatList.js';
import { SymptomList } from './features/symptoms/SymptomList.js';
import { VetPanel } from './features/symptoms/VetPanel.js';
import { UncheckedPanel } from './features/symptoms/UncheckedPanel.js';

export function App() {
  const { selected, status, data, select, retry } = useScenario();
  const showing = data && (status !== 'loading' || data.scenario === selected) ? data : null;
  return (
    <div className="page">
      <header>
        <h1>Repo Ghoul</h1>
        <p>A pet that lives in your repo and shows its real health.</p>
      </header>
      <main className="stack">
        <DemoControls selected={selected} onSelect={select} />
        {status === 'loading' && !showing && <p role="status">Loading Mulch...</p>}
        {status === 'error' && (
          <div role="alert" className="notice">
            <p>
              Could not load the {selected} scenario.
              {showing ? ` Still showing the ${showing.scenario} scenario.` : ''}
            </p>
            <button type="button" className="btn" onClick={retry}>
              Try again
            </button>
          </div>
        )}
        {showing && (
          <>
            <ProvenanceNote file={showing} />
            {showing.pet.kind === 'checked' ? (
              <div className="layout">
                <PetStage pet={showing.pet} />
                <div className="stack">
                  <StatList pet={showing.pet} />
                  <SymptomList symptoms={showing.pet.symptoms} />
                  <VetPanel symptoms={showing.pet.symptoms} commit={showing.commit} />
                </div>
              </div>
            ) : (
              <UncheckedPanel pet={showing.pet} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
