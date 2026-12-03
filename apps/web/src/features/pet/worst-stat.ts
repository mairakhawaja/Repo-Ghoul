import { SIGNAL_NAMES, type CheckedPet, type SignalName } from '@repo-ghoul/core';
import { sortWorstFirst } from '../symptoms/SymptomList.js';
/** A stat below this is "low": in the sick and ghoul moods it glows. */
export const LOW_STAT = 50;
/**
 * The one stat to highlight: the lowest checked stat, if it is below 100. When several tie,
 * the one the symptom list names first wins, so the chart and the list agree.
 */
export function worstStat(pet: CheckedPet): SignalName | null {
  const known = SIGNAL_NAMES.filter((name) => pet.stats[name] !== undefined);
  if (known.length === 0) return null;
  const min = Math.min(...known.map((name) => pet.stats[name] ?? 100));
  if (min >= 100) return null;
  const tied = known.filter((name) => pet.stats[name] === min);
  const named = sortWorstFirst(pet.symptoms)
    .map((s) => s.signal)
    .find((signal) => tied.includes(signal));
  return named ?? tied[0] ?? null;
}
