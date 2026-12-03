import type { ScenarioFile } from '@repo-ghoul/core';
import { ProvenanceNote } from '../demo/ProvenanceNote.js';
import { PatientCard } from '../pet/PatientCard.js';
import { StatList } from '../pet/StatList.js';
import { SymptomList } from '../symptoms/SymptomList.js';
import { UncheckedPanel } from '../symptoms/UncheckedPanel.js';
import { VetPanel } from '../symptoms/VetPanel.js';
import { ReplayPanel } from '../replay/ReplayPanel.js';
import type { VetSession } from '../replay/session.js';
export interface ClipboardReplay {
  session: VetSession;
  open: boolean;
  index: number;
  playing: boolean;
  justClosed: boolean;
  onOpen: () => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggle: () => void;
}
interface Props {
  file: ScenarioFile | null;
  /** The replay of the real Vet session. While it is open it takes over the paper. */
  replay?: ClipboardReplay;
  /** The Vet is treating Mulch: symptoms are crossed off one by one. */
  crossing?: boolean;
  /** The Vet is out of its card. */
  away?: boolean;
}
/**
 * The vet's clipboard: cream paper on a brown board, laid out like a medical chart. The paper is a
 * grid (see `.paper` in styles.css) so the Vet card always sits at the bottom of the board.
 */
export function Clipboard({ file, crossing = false, away = false, replay }: Props) {
  const pet = file?.pet;
  const critical = pet?.kind === 'checked' && pet.mood === 'ghoul';
  const alarmed = pet?.kind === 'checked' && (pet.mood === 'ghoul' || pet.mood === 'sick');
  if (replay?.open) {
    return (
      <section className="clipboard" aria-label="Vet's chart">
        <div className="clip" aria-hidden="true" />
        <div className="paper" data-kind="replay">
          <ReplayPanel
            session={replay.session}
            index={replay.index}
            playing={replay.playing}
            onPrev={replay.onPrev}
            onNext={replay.onNext}
            onToggle={replay.onToggle}
            onClose={replay.onClose}
          />
        </div>
      </section>
    );
  }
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
              {...(replay ? { onWatch: replay.onOpen, focusWatch: replay.justClosed } : {})}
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
