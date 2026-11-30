import { SIGNAL_NAMES, STAT_LABELS, type CheckedPet } from '@repo-ghoul/core';

/** Every stat with its number, or the reason it was not checked. */
export function StatList({ pet }: { pet: CheckedPet }) {
  return (
    <section className="card" aria-labelledby="stats-heading">
      <h2 id="stats-heading">Stats</h2>
      <ul className="stats">
        {SIGNAL_NAMES.map((name) => {
          const value = pet.stats[name];
          return (
            <li key={name}>
              <span className="stat-name">{STAT_LABELS[name]}</span>{' '}
              {value === undefined ? (
                <span className="stat-value">
                  not checked: {pet.unknownSignals[name] ?? 'no data'}
                </span>
              ) : (
                <>
                  <span className="stat-value">{value}/100</span>
                  <span className="bar" aria-hidden="true">
                    <span className="bar-fill" style={{ width: `${value}%` }} />
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
