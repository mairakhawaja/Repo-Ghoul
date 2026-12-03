import type { Severity, Symptom } from '@repo-ghoul/core';

const RANK: Record<Severity, number> = { bad: 0, warn: 1, info: 2 };
const WORD: Record<Severity, string> = { bad: 'Serious', warn: 'Warning', info: 'Minor' };

/** Worst first. The sort is stable, so the engine's order is kept within one severity. */
export function sortWorstFirst(symptoms: readonly Symptom[]): Symptom[] {
  return symptoms
    .map((s, i) => ({ s, i }))
    .sort((a, b) => RANK[a.s.severity] - RANK[b.s.severity] || a.i - b.i)
    .map(({ s }) => s);
}

/** Each symptom in plain language with a next step. Severity is written as a word. */
export function SymptomList({ symptoms }: { symptoms: readonly Symptom[] }) {
  return (
    <section className="findings" aria-labelledby="symptoms-heading">
      <h2 id="symptoms-heading">Symptoms</h2>
      {symptoms.length === 0 ? (
        <p>No symptoms. Mulch feels fine.</p>
      ) : (
        <ul className="symptoms">
          {sortWorstFirst(symptoms).map((s) => (
            <li key={s.signal}>
              <p>
                <strong>{WORD[s.severity]}:</strong> {s.reason}
              </p>
              <p className="next-step">Next step: {s.nextStep}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
