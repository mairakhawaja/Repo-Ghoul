import { useCallback, useState } from 'react';
import { Clipboard } from './features/clipboard/Clipboard.js';
import { Device } from './features/device/Device.js';
import { useScenario } from './features/demo/useScenario.js';
import { VetFlightProvider, VetFlyer } from './features/motion/VetFlight.js';
import { useReducedMotion } from './features/motion/useReducedMotion.js';
import { useStage } from './features/motion/useStage.js';
export function App() {
  const reduced = useReducedMotion();
  const { selected, status, data, select, retry } = useScenario();
  const stage = useStage({ selected, data, reduced });
  const [breakSignal, setBreakSignal] = useState(0);
  const onSelect = useCallback(
    (scenario: Parameters<typeof select>[0]) => {
      if (scenario === 'broken' && selected !== 'broken') setBreakSignal((n) => n + 1);
      select(scenario);
    },
    [select, selected],
  );
  const showing = stage.shown;
  const pet = showing?.pet.kind === 'checked' ? showing.pet : null;
  const message = !showing
    ? status === 'loading'
      ? 'Loading Mulch...'
      : 'No signal.'
    : 'Mulch could not check this project.';
  return (
    <VetFlightProvider>
      <div
        className="world"
        data-mood={pet ? pet.mood : 'quiet'}
        data-step={stage.step}
        data-motion={stage.motion}
      >
        <div className="page">
          <header className="intro">
            <div className="intro-title">
              <h1>Repo Ghoul</h1>
              <p className="tagline">The 90s keychain pet, resurrected for your codebase.</p>
            </div>
            <div className="intro-copy">
              <p className="pitch">
                95.9% of top websites have accessibility errors, and most code quietly rots. Mulch
                makes neglect impossible to ignore.
              </p>
              <p className="hint">Try it: press Break, then Heal.</p>
            </div>
          </header>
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
          <main className="stage">
            <Device
              pet={pet}
              {...(pet ? {} : { message })}
              selected={selected}
              onSelect={onSelect}
              breakSignal={breakSignal}
              fx={{ hatching: stage.hatching, step: stage.step, reduced }}
            />
            <Clipboard file={showing} crossing={stage.crossing} away={stage.vetAway} />
          </main>
        </div>
      </div>
      <VetFlyer step={stage.step} reduced={reduced} />
    </VetFlightProvider>
  );
}
