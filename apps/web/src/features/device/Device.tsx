import type { CheckedPet, ScenarioName } from '@repo-ghoul/core';
import { useEffect, useRef } from 'react';
import { DemoControls } from '../demo/DemoControls.js';
import { EASE_OUT, T } from '../motion/timings.js';
import { PetStage, type StageFx } from '../pet/PetStage.js';
import { stageLabel } from '../pet/mulch-line.js';
interface Props {
  pet: CheckedPet | null;
  message?: string;
  selected: ScenarioName;
  onSelect: (scenario: ScenarioName) => void;
  /** Goes up by one each time Break it is pressed. Drives the shake and the screen flicker. */
  breakSignal?: number;
  fx?: StageFx;
  /** Shown on the screen while the Vet's visit replays. */
  badge?: string;
}
/**
 * The page's hero: an original keychain virtual-pet device shaped like a chunky mushroom.
 * A keychain loop, a spotted cap, a recessed LCD with Mulch on it, and exactly three buttons.
 * Everything that is not the screen or the buttons is decoration and hidden from assistive tech.
 */
export function Device({ pet, message, selected, onSelect, breakSignal = 0, fx, badge }: Props) {
  const deviceRef = useRef<HTMLElement>(null);
  const flickerRef = useRef<HTMLSpanElement>(null);
  // Feedback for Break it: the device shakes and the screen flickers. Both are WAAPI on
  // transform and opacity, so pressing again restarts them cleanly. Skipped under reduced motion.
  useEffect(() => {
    if (breakSignal === 0 || fx?.reduced) return;
    deviceRef.current?.animate(
      [
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(-5px) rotate(-0.8deg)', offset: 0.18 },
        { transform: 'translateX(4px) rotate(0.7deg)', offset: 0.4 },
        { transform: 'translateX(-3px) rotate(-0.4deg)', offset: 0.62 },
        { transform: 'translateX(2px) rotate(0.2deg)', offset: 0.82 },
        { transform: 'translateX(0) rotate(0deg)' },
      ],
      { duration: T.shake, easing: EASE_OUT },
    );
    // A soft, low-contrast flicker: two dips of at most 30%, well under the flash thresholds.
    flickerRef.current?.animate(
      [
        { opacity: 0 },
        { opacity: 0.3, offset: 0.2 },
        { opacity: 0, offset: 0.4 },
        { opacity: 0.22, offset: 0.65 },
        { opacity: 0 },
      ],
      { duration: T.flicker, easing: 'linear' },
    );
  }, [breakSignal, fx?.reduced]);
  return (
    <section ref={deviceRef} className="device" aria-labelledby="pet-heading">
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
          <PetStage
            pet={pet}
            {...(message === undefined ? {} : { message })}
            {...(fx ? { fx } : {})}
            {...(badge ? { badge } : {})}
          />
          <span ref={flickerRef} className="lcd-flicker" aria-hidden="true" />
        </div>
        <DemoControls selected={selected} onSelect={onSelect} />
      </div>
    </section>
  );
}
