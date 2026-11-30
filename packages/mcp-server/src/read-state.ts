import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import type { PetState } from '@repo-ghoul/core';
import { z } from 'zod';

export const STATE_PATH_PARTS = ['.repoghoul', 'state.json'] as const;

export type ReadResult =
  | { kind: 'found'; pet: PetState; path: string }
  | { kind: 'none'; path: string }
  | { kind: 'unreadable'; path: string; reason: string };

// Checks only what the tools read, so a hand-edited file fails here and not inside a handler.
const signalMap = z.record(z.string(), z.unknown());
const symptom = z.object({
  signal: z.string(),
  severity: z.enum(['info', 'warn', 'bad']),
  reason: z.string(),
  nextStep: z.string(),
});
const stateSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('unchecked'),
    reasons: z.record(z.string(), z.string()),
    at: z.string(),
  }),
  z.object({
    kind: z.literal('checked'),
    health: z.number(),
    stats: z.record(z.string(), z.number()),
    mood: z.string(),
    stage: z.string(),
    xp: z.number(),
    issues: signalMap,
    isGhoul: z.boolean(),
    symptoms: z.array(symptom),
    unknownSignals: z.record(z.string(), z.string()),
    at: z.string(),
  }),
]);

/** The project root the server reads: `REPOGHOUL_ROOT`, else the current directory. */
export function resolveRoot(env: NodeJS.ProcessEnv, cwd: string): string {
  const root = env['REPOGHOUL_ROOT'];
  return resolve(cwd, root !== undefined && root !== '' ? root : '.');
}

/** Read `<root>/.repoghoul/state.json`. Never throws. */
export async function readState(root: string): Promise<ReadResult> {
  const path = join(root, ...STATE_PATH_PARTS);
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { kind: 'none', path };
    return { kind: 'unreadable', path, reason: (e as Error).message };
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { kind: 'unreadable', path, reason: 'not valid JSON' };
  }
  const parsed = stateSchema.safeParse(data);
  if (!parsed.success) {
    return { kind: 'unreadable', path, reason: 'not a Repo Ghoul pet state' };
  }
  return { kind: 'found', pet: data as PetState, path };
}
