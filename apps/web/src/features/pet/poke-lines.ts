import type { CheckedPet, Mood } from '@repo-ghoul/core';
/**
 * What Mulch says when poked. Voice rules from pet-personality.md: short, first person, playful,
 * food-obsessed, at most 2 sentences and one emoji, the real cause first when there is one,
 * never blames the user. `{reason}` is replaced by the worst real symptom, one sentence.
 */
export const POKE_LINES: Record<Mood, readonly string[]> = {
  happy: [
    'Hee! That tickles, got any snacks?',
    'Boop! I could dance all day.',
    'Mushroom fact: I think best after a snack.',
    'All good in here. Boop me again later! 🍄',
  ],
  hungry: [
    'Boop, my tummy is rumbling. Snack?',
    'Hee, careful. I am running on crumbs.',
    '{reason} Boop, got a snack?',
  ],
  sick: [
    '{reason} Boop, gently please.',
    'Ow, wobbly! Could I have some soup?',
    '{reason} A snack might help.',
  ],
  ghoul: [
    'Boop? I am still in here.',
    '{reason} Boop, I am still in here.',
    'Brr. Any snack would help.',
  ],
  revived: [
    "Boop! I'm back and I feel sparkly. ✨",
    'Thank you, Vet! Snacks are on me.',
    'Hee! Do that again, I am alive!',
  ],
};
/**
 * One random line for the pet's mood. `rand` returns a number in [0, 1) and is injected, so the
 * engine stays pure and tests are deterministic. A line that needs a cause is skipped when the
 * pet has none, and the line just said is not repeated.
 */
export function pokeLine(pet: CheckedPet, rand: () => number, last?: string): string {
  const reason = pet.symptoms[0]?.reason;
  const pool = POKE_LINES[pet.mood]
    .filter((line) => reason !== undefined || !line.includes('{reason}'))
    .map((line) => (reason === undefined ? line : line.replace('{reason}', reason)));
  const fresh = pool.filter((line) => line !== last);
  const options = fresh.length > 0 ? fresh : pool;
  const index = Math.min(options.length - 1, Math.floor(rand() * options.length));
  return options[index] ?? '';
}
/** True when a poke at `now` is too soon after the previous one at `last` (both in ms). */
export const isCoolingDown = (now: number, last: number | null, cooldown: number): boolean =>
  last !== null && now - last < cooldown;
