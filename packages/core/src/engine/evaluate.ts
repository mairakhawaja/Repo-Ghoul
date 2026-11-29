import type { PetState, SignalName, Signals, UncheckedPet } from '../types.js';
import { SIGNAL_NAMES } from '../types.js';
import { computeHealth, computeStats } from './health.js';
import { decideMood } from './mood.js';
import { issuesOf, stageForXp, xpGained } from './progress.js';
import { buildSymptoms } from './symptoms.js';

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

/**
 * Pure: the same signals, prior state and timestamp always give the same result.
 * `prior` is the saved state from the last scan (null on the first scan).
 */
export function evaluate(signals: Signals, prior: PetState | null, now: string): PetState {
  const unchecked = uncheckedIfAllUnknown(signals, now);
  if (unchecked) return unchecked;

  const { stats, unknown } = computeStats(signals);
  const health = computeHealth(stats);
  if (health === null) throw new Error('unreachable: a checked signal always yields a stat');

  const before = prior?.kind === 'checked' ? prior : null;
  const { mood, isGhoul } = decideMood(health, before?.isGhoul ?? false);
  const issues = issuesOf(signals);
  const xp = (before?.xp ?? 0) + (before ? xpGained(before.issues, issues) : 0);

  return {
    kind: 'checked',
    health,
    stats,
    mood,
    stage: stageForXp(xp),
    xp,
    issues,
    isGhoul,
    symptoms: buildSymptoms(signals, stats),
    unknownSignals: unknown,
    at: now,
  };
}
