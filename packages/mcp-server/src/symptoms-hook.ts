#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readState, resolveRoot, type ReadResult } from './read-state.js';
import { listSymptoms } from './tools.js';

/**
 * Text for the `inject-symptoms-on-prompt` hook. Always a harmless string: a missing or
 * unreadable state becomes a one-line note, never an error.
 */
export function symptomsHookText(read: ReadResult): string {
  if (read.kind === 'none') {
    return 'Repo Ghoul: no saved pet state yet. Run `repoghoul scan` to check the project.';
  }
  if (read.kind === 'unreadable') {
    return `Repo Ghoul: saved pet state could not be read (${read.reason}). Run \`repoghoul scan\` again.`;
  }
  const result = listSymptoms(read);
  return `Repo Ghoul symptoms (saved scan):\n${result.content.map((c) => c.text).join('\n')}`;
}

async function main(): Promise<void> {
  const root = resolveRoot(process.env, process.cwd());
  process.stdout.write(`${symptomsHookText(await readState(root))}\n`);
}

const isMain =
  process.argv[1] !== undefined &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  // A hook must never block the prompt, so every failure still exits 0.
  main().catch((e: unknown) => {
    process.stdout.write(
      `Repo Ghoul: symptoms unavailable (${e instanceof Error ? e.message : String(e)}).\n`,
    );
  });
}
