import { Clipboard } from './features/clipboard/Clipboard.js';
import { Device } from './features/device/Device.js';
import { useScenario } from './features/demo/useScenario.js';
export function App() {
  const { selected, status, data, select, retry } = useScenario();
  const showing = data && (status !== 'loading' || data.scenario === selected) ? data : null;
  const pet = showing?.pet.kind === 'checked' ? showing.pet : null;
  const message = !showing
    ? status === 'loading'
      ? 'Loading Mulch...'
      : 'No signal.'
    : 'Mulch could not check this project.';
  return (
    <div className="world" data-mood={pet ? pet.mood : 'quiet'}>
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
          <Device pet={pet} {...(pet ? {} : { message })} selected={selected} onSelect={select} />
          <Clipboard file={showing} />
        </main>
      </div>
    </div>
  );
}
