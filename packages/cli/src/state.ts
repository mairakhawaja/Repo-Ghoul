import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PetState } from '@repo-ghoul/core';
export const STATE_DIR = '.repoghoul';
export const STATE_FILE = 'state.json';
export type LoadedState =
  { kind: 'none' } | { kind: 'found'; pet: PetState } | { kind: 'unreadable'; reason: string };
/** Read the saved pet state from `<cwd>/.repoghoul/state.json`. */
export async function loadState(cwd: string): Promise<LoadedState> {
  let text: string;
  try {
    text = await readFile(join(cwd, STATE_DIR, STATE_FILE), 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { kind: 'none' };
    return { kind: 'unreadable', reason: (e as Error).message };
  }
  try {
    const data = JSON.parse(text) as { kind?: unknown };
    if (data?.kind === 'checked' || data?.kind === 'unchecked') {
      return { kind: 'found', pet: data as PetState };
    }
    return { kind: 'unreadable', reason: 'unexpected contents' };
  } catch {
    return { kind: 'unreadable', reason: 'not valid JSON' };
  }
}
export async function saveState(cwd: string, pet: PetState): Promise<void> {
  const dir = join(cwd, STATE_DIR);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, STATE_FILE), `${JSON.stringify(pet, null, 2)}\n`);
}
