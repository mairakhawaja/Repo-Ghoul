import type { ScenarioName } from '@repo-ghoul/core';
export type TransitionKind = 'none' | 'break' | 'heal' | 'reset';
/** What the page does when the shown scenario changes from `prev` to `next`. */
export function transitionKind(prev: ScenarioName | null, next: ScenarioName): TransitionKind {
  if (prev === null || prev === next) return 'none';
  if (next === 'broken') return 'break';
  if (next === 'healed') return 'heal';
  return 'reset';
}
/** Where the page is in a transition. `idle` means everything has settled. */
export type Step =
  'idle' | 'break' | 'reset' | 'fade' | 'heal-out' | 'heal-cross' | 'heal-revive' | 'heal-back';
/** Steps in which the sparkles around Mulch are on. */
export const SPARKLING: readonly Step[] = ['heal-cross', 'heal-revive'];
