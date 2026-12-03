import type { CheckedPet, ScenarioName } from '@repo-ghoul/core';
import { DemoControls } from '../demo/DemoControls.js';
import { PetStage } from '../pet/PetStage.js';
import { stageLabel } from '../pet/mulch-line.js';
interface Props {
  pet: CheckedPet | null;
  message?: string;
  selected: ScenarioName;
  onSelect: (scenario: ScenarioName) => void;
}
/**
 * The page's hero: an original keychain virtual-pet device shaped like a chunky mushroom.
 * A keychain loop, a spotted cap, a recessed LCD with Mulch on it, and exactly three buttons.
 * Everything that is not the screen or the buttons is decoration and hidden from assistive tech.
 */
export function Device({ pet, message, selected, onSelect }: Props) {
  return (
    <section className="device" aria-labelledby="pet-heading">
      <h2 id="pet-heading" className="visually-hidden">
        {pet ? `Mulch the ${stageLabel(pet)}` : 'Mulch'}
      </h2>
      <div className="keychain" aria-hidden="true">
        <span className="keychain-ring" />
        <span className="keychain-link" />
        <span className="keychain-link keychain-link--turned" />
      </div>
      <div className="device-cap" aria-hidden="true" />
      <div className="device-body">
        <div className="bezel">
          <PetStage pet={pet} {...(message === undefined ? {} : { message })} />
        </div>
        <DemoControls selected={selected} onSelect={onSelect} />
      </div>
    </section>
  );
}
