import type { Mood, PetState, SignalName } from '@repo-ghoul/core';
const FACES: Record<Mood, string> = {
  happy: '(^_^)',
  hungry: '(o_o)',
  sick: '(>_<)',
  ghoul: '(X_X)',
  revived: '(*^_^*)',
};
const STAT_NAMES: Record<SignalName, string> = {
  tests: 'Heart (tests)',
  deps: 'Diet (dependencies)',
  lint: 'Hygiene (lint)',
  todos: 'Weight (TODOs)',
  recency: 'Energy (recent commits)',
  a11y: 'Sight (accessibility)',
};
const ORDER: SignalName[] = ['tests', 'deps', 'lint', 'todos', 'recency', 'a11y'];
const SEVERITY_WORD = { bad: 'BAD', warn: 'WARN', info: 'INFO' } as const;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Plain text for the terminal. Every state is written as a word, never colour alone. */
export function formatPet(pet: PetState): string {
  const out: string[] = [];
  if (pet.kind === 'unchecked') {
    out.push('(?_?)  Mulch could not check this project.', '', 'Status: unchecked', 'Reasons:');
    for (const name of ORDER) out.push(`  - ${STAT_NAMES[name]}: ${pet.reasons[name]}`);
    return out.join('\n');
  }
  out.push(
    `${FACES[pet.mood]}  Mulch`,
    '',
    `Mood: ${pet.mood}${pet.isGhoul ? ' (ghoul)' : ''}`,
    `Stage: ${cap(pet.stage)} (${pet.xp} XP)`,
    `Health: ${pet.health}/100`,
    '',
    'Stats:',
  );
  for (const name of ORDER) {
    const v = pet.stats[name];
    out.push(`  ${STAT_NAMES[name]}: ${v === undefined ? 'not checked' : `${v}/100`}`);
  }
  const unknown = ORDER.filter((n) => pet.unknownSignals[n] !== undefined);
  if (unknown.length > 0) {
    out.push('', 'Not checked:');
    for (const n of unknown) out.push(`  - ${STAT_NAMES[n]}: ${pet.unknownSignals[n]}`);
  }
  out.push('', 'Symptoms:');
  if (pet.symptoms.length === 0) out.push('  none');
  for (const s of pet.symptoms) {
    out.push(`  - [${SEVERITY_WORD[s.severity]}] ${s.reason}`, `    Next step: ${s.nextStep}`);
  }
  return out.join('\n');
}
