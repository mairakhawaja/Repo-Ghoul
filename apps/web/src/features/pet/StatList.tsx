import { SIGNAL_NAMES, STAT_LABELS, type CheckedPet } from '@repo-ghoul/core';
import { StatIcon } from './stat-icons.js';
import { LOW_STAT, worstStat } from './worst-stat.js';
/**
 * Care stats as compact rows: a pixel icon, the name, the number and a thin bar.
 * The worst stat carries a "Worst" tag, so colour is never the only signal.
 */
export function StatList({ pet }: { pet: CheckedPet }) {
  const worst = worstStat(pet);
  return (
    <section className="stats-block" aria-labelledby="stats-heading">
      <h2 id="stats-heading">Care stats</h2>
      <ul className="stats">
        {SIGNAL_NAMES.map((name) => {
          const value = pet.stats[name];
          const low = value !== undefined && value < LOW_STAT;
          return (
            <li
              key={name}
              className="stat-row"
              data-worst={name === worst ? 'true' : undefined}
              data-low={low ? 'true' : undefined}
            >
              <StatIcon name={name} />
              <span className="stat-name">{STAT_LABELS[name]}</span>
              {value === undefined ? (
                <span className="stat-value stat-value--unknown">
                  not checked: {pet.unknownSignals[name] ?? 'no data'}
                </span>
              ) : (
                <>
                  <span className="stat-value">
                    {name === worst && <span className="worst-tag">Worst</span>} {value}/100
                  </span>
                  <span className="mini-bar" aria-hidden="true">
                    <span className="mini-fill" style={{ transform: `scaleX(${value / 100})` }} />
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
