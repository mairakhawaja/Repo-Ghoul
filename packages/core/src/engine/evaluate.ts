import type { SignalName, Signals, UncheckedPet } from '../types.js';
import { SIGNAL_NAMES } from '../types.js';

/**
 * When every signal is unknown, nothing can be said about the project's health.
 * Returns the "couldn't check" state with a reason per signal, or null if any signal is ok.
 */
export function uncheckedIfAllUnknown(signals: Signals, now: string): UncheckedPet | null {
  const reasons = {} as Record<SignalName, string>;
  for (const name of SIGNAL_NAMES) {
    const s = signals[name];
    if (s.status === 'ok') return null;
    reasons[name] = s.reason;
  }
  return { kind: 'unchecked', reasons, at: now };
}
