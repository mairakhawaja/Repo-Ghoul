import type { CommitInfo, Symptom } from '@repo-ghoul/core';
import { sortWorstFirst } from './SymptomList.js';

const WORD = { bad: 'Serious', warn: 'Warning', info: 'Minor' } as const;

/** The prompt a visitor pastes into Kiro to hand the symptoms to the Vet agent. Plain text. */
export function buildVetPrompt(symptoms: readonly Symptom[], commit?: CommitInfo): string {
  const lines = [
    'Vet, please diagnose and fix this project. Fix the source code, worst problem first, and rescan after each fix.',
  ];
  if (commit) lines.push(`Project state: commit ${commit.sha.slice(0, 7)} (${commit.url}).`);
  lines.push('', 'Symptoms:');
  sortWorstFirst(symptoms).forEach((s, i) => {
    lines.push(`${i + 1}. [${WORD[s.severity]}] ${s.reason} Next step: ${s.nextStep}`);
  });
  return lines.join('\n');
}

export interface ClipboardLike {
  writeText(text: string): Promise<void>;
}

/** Copy text. Returns false when the clipboard is missing or refuses, so the page can explain. */
export async function copyText(text: string, clipboard?: ClipboardLike): Promise<boolean> {
  if (!clipboard) return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
