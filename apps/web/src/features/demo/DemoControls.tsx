import type { ScenarioName } from '@repo-ghoul/core';
interface Props {
  selected: ScenarioName;
  onSelect: (scenario: ScenarioName) => void;
}
/** Break it, Heal it and Reset: the device's three keys. Reset works from every scenario. */
export function DemoControls({ selected, onSelect }: Props) {
  return (
    <div role="group" aria-label="Demo controls" className="keys">
      <button
        type="button"
        className="key key--break"
        aria-pressed={selected === 'broken'}
        onClick={() => onSelect('broken')}
      >
        Break it
      </button>
      <button
        type="button"
        className="key key--heal"
        aria-pressed={selected === 'healed'}
        onClick={() => onSelect('healed')}
      >
        Heal it
      </button>
      <button type="button" className="key key--reset" onClick={() => onSelect('healthy')}>
        Reset
      </button>
      <p className="visually-hidden">Showing the {selected} scenario.</p>
    </div>
  );
}
