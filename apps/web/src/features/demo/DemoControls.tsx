import type { ScenarioName } from '@repo-ghoul/core';

interface Props {
  selected: ScenarioName;
  onSelect: (scenario: ScenarioName) => void;
}

/** Break it, Heal it and Reset. Reset works from every scenario. */
export function DemoControls({ selected, onSelect }: Props) {
  return (
    <section aria-labelledby="demo-heading" className="card">
      <h2 id="demo-heading">Demo controls</h2>
      <div role="group" aria-labelledby="demo-heading" className="controls">
        <button
          type="button"
          className="btn"
          aria-pressed={selected === 'broken'}
          onClick={() => onSelect('broken')}
        >
          Break it
        </button>
        <button
          type="button"
          className="btn"
          aria-pressed={selected === 'healed'}
          onClick={() => onSelect('healed')}
        >
          Heal it
        </button>
        <button type="button" className="btn" onClick={() => onSelect('healthy')}>
          Reset
        </button>
      </div>
      <p className="next-step">Showing the {selected} scenario.</p>
    </section>
  );
}
