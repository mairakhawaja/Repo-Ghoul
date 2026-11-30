import type { CheckedPet, Mood } from '@repo-ghoul/core';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const stageLabel = (pet: CheckedPet): string => cap(pet.stage);

const ENDINGS: Record<Exclude<Mood, 'happy' | 'revived'>, string> = {
  hungry: 'Snack?',
  sick: 'I feel funny.',
  ghoul: 'I have gone full ghoul, but I can come back.',
};

/**
 * One or two short sentences in Mulch's voice: the real cause first (the worst symptom,
 * already sorted by the engine), then the feeling. Never blames the user.
 */
export function mulchLine(pet: CheckedPet): string {
  if (pet.mood === 'revived') return "I'm back! Thank you, Vet.";
  const worst = pet.symptoms[0];
  if (pet.mood === 'happy') {
    return worst
      ? `${worst.reason} Still, I could dance.`
      : 'Everything looks good. I could dance.';
  }
  const feeling = ENDINGS[pet.mood];
  return worst ? `${worst.reason} ${feeling}` : feeling;
}

/** Sentence for the screen reader live region when the mood changes. */
export const moodAnnouncement = (pet: CheckedPet): string =>
  `Mulch is ${pet.mood}. Health ${pet.health} out of 100.`;
