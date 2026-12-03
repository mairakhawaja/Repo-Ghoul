/**
 * Motion tokens, from the animate skill: a strong ease-out for entrances and feedback, a strong
 * ease-in-out for things that move across the screen. No `ease-in` anywhere.
 */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
export const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';
/** Durations in ms. Rare, signature moments (hatch, break, heal) may run past 300ms. */
export const T = {
  shake: 300,
  flicker: 300,
  breakTotal: 1400,
  reset: 250,
  fade: 250,
  hatch: 1500,
  flyOut: 850,
  crossStart: 900,
  crossStagger: 140,
  crossLine: 240,
  healMinSwap: 1700,
  hoverAfterSwap: 1250,
  flyBack: 750,
  squish: 260,
  pokeCooldown: 1200,
  pokeLine: 3200,
  wilt: 1000,
  revive: 520,
} as const;
export interface HealTimeline {
  /** The Vet has left its card and arrived over Mulch. */
  outEnd: number;
  /** Symptoms start to be crossed off. */
  crossStart: number;
  /** The last symptom is crossed off. */
  crossEnd: number;
  /** The page shows the healed data and Mulch revives. */
  swapAt: number;
  /** The Vet starts flying home. */
  backStart: number;
  /** The Vet is back in its card; everything is settled. */
  backEnd: number;
}
/** When each step of the Heal sequence happens, in ms after the healed data arrives. */
export function healTimeline(symptomCount: number): HealTimeline {
  const count = Math.max(0, Math.floor(symptomCount));
  const crossStart = T.crossStart;
  const crossEnd =
    count === 0 ? crossStart : crossStart + (count - 1) * T.crossStagger + T.crossLine;
  const swapAt = Math.max(T.healMinSwap, crossEnd + 160);
  const backStart = swapAt + T.hoverAfterSwap;
  return {
    outEnd: T.flyOut,
    crossStart,
    crossEnd,
    swapAt,
    backStart,
    backEnd: backStart + T.flyBack,
  };
}
