import type { Mood } from '../types.js';

export const GHOUL_BELOW = 25;
export const REVIVE_AT = 60;

export interface MoodResult {
  mood: Mood;
  isGhoul: boolean;
}

/**
 * Mood from health, with a ghoul latch: a ghoul stays a ghoul until health reaches
 * REVIVE_AT, at which point it is "revived". Anything else uses plain thresholds.
 */
export function decideMood(health: number, wasGhoul: boolean): MoodResult {
  if (health < GHOUL_BELOW) return { mood: 'ghoul', isGhoul: true };
  if (wasGhoul) {
    return health >= REVIVE_AT
      ? { mood: 'revived', isGhoul: false }
      : { mood: 'ghoul', isGhoul: true };
  }
  if (health >= 75) return { mood: 'happy', isGhoul: false };
  if (health >= 50) return { mood: 'hungry', isGhoul: false };
  return { mood: 'sick', isGhoul: false };
}
