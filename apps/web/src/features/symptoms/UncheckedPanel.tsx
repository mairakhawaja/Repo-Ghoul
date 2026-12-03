import { SIGNAL_NAMES, STAT_LABELS, type UncheckedPet } from '@repo-ghoul/core';

/** Shown when every signal is unknown: no health, mood or stage, only the reasons. */
export function UncheckedPanel({ pet }: { pet: UncheckedPet }) {
  return (
    <section className="findings" aria-labelledby="unchecked-heading">
      <h2 id="unchecked-heading">I couldn&apos;t check this project</h2>
      <p>Mulch has no health to show yet, because nothing could be measured:</p>
      <ul className="symptoms">
        {SIGNAL_NAMES.map((name) => (
          <li key={name}>
            <strong>{STAT_LABELS[name]}:</strong> {pet.reasons[name]}
          </li>
        ))}
      </ul>
    </section>
  );
}
