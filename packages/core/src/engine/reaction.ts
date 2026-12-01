import type { CheckedPet, Mood, PetState, SignalName } from '../types.js';
/** What is wrong, one plain sentence per signal. No numbers, so it never goes stale. */
const CAUSE: Record<SignalName, string> = {
  tests: 'Some tests are failing.',
  deps: 'My packages are out of date.',
  lint: 'The linter found problems.',
  todos: 'Too many TODO notes are piling up.',
  recency: 'Nobody has committed in a while.',
  a11y: 'The page has accessibility problems.',
};
/** How Mulch feels about it, one short sentence per mood (see pet-personality.md). */
const FEELING: Record<Mood, string> = {
  happy: 'But I feel fine overall!',
  hungry: 'Snack?',
  sick: 'I feel funny.',
  ghoul: 'I am fading...',
  revived: "I'm back, but still a bit wobbly.",
};
function cause(pet: CheckedPet): string {
  const top = pet.symptoms[0];
  if (!top) return `My health is ${pet.health} out of 100.`;
  if (top.signal === 'tests' && pet.issues.tests === 0) return 'There are no tests yet.';
  return CAUSE[top.signal];
}
/**
 * One line in Mulch's voice: the real cause first, then the feeling. At most 2 sentences and
 * one emoji. Pure: the same pet always gives the same line. Never blames the user.
 */
export function reactionLine(pet: PetState): string {
  if (pet.kind === 'unchecked')
    return "I couldn't check anything this time. I'm waiting for a clean scan.";
  if (pet.symptoms.length === 0) {
    if (pet.mood === 'happy') return 'Tests pass and nothing hurts. I could dance! 🍄';
    if (pet.mood === 'revived') return "I'm back! Thank you, Vet. ✨";
  }
  return `${cause(pet)} ${FEELING[pet.mood]}`;
}
