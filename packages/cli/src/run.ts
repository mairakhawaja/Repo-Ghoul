import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createLogger, evaluate, reactionLine, type Logger, type PetState } from '@repo-ghoul/core';
import { scan as realScan, type ScanResult } from '@repo-ghoul/scanner';
import { parseArgs, USAGE } from './args.js';
import { formatPet } from './format.js';
import { loadState, saveState } from './state.js';
export const EXIT_OK = 0;
/** Not a project, config error, or no saved state to show. */
export const EXIT_FAILED = 1;
export const EXIT_USAGE = 2;
export interface RunDeps {
  cwd: string;
  now: Date;
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  scan?: (cwd: string, opts: { now: Date; logger: Logger }) => Promise<ScanResult>;
  logger?: Logger;
}
/** Run the CLI and return the exit code. A sick pet is still exit 0. */
export async function runCli(argv: string[], deps: RunDeps): Promise<number> {
  const parsed = parseArgs(argv);
  if (!parsed.ok) {
    deps.stderr(`repoghoul: ${parsed.error}\n\n${USAGE}\n`);
    return EXIT_USAGE;
  }
  const { args } = parsed;
  const { cwd } = deps;
  const log = deps.logger ?? createLogger('cli');
  const print = (pet: PetState) =>
    deps.stdout(
      args.line
        ? `${reactionLine(pet)}\n`
        : args.json
          ? `${JSON.stringify(pet, null, 2)}\n`
          : `${formatPet(pet)}\n`,
    );
  if (!existsSync(join(cwd, 'package.json'))) {
    deps.stderr(`repoghoul: no package.json in ${cwd}. Run it from the root of a JS/TS project.\n`);
    return EXIT_FAILED;
  }
  const saved = await loadState(cwd);
  if (saved.kind === 'unreadable') {
    log.warn('ignoring unreadable saved state', { reason: saved.reason });
  }
  if (args.noScan) {
    if (saved.kind !== 'found') {
      deps.stderr('repoghoul: no saved state yet. Run `repoghoul scan` first.\n');
      return EXIT_FAILED;
    }
    print(saved.pet);
    return EXIT_OK;
  }
  const result = await (deps.scan ?? realScan)(cwd, { now: deps.now, logger: log });
  if (!result.ok) {
    deps.stderr(`repoghoul: ${result.error}\n`);
    return EXIT_FAILED;
  }
  const prior = saved.kind === 'found' ? saved.pet : null;
  const pet = evaluate(result.signals, prior, deps.now.toISOString());
  // An unchecked result must not overwrite the last good state.
  if (pet.kind === 'checked') {
    try {
      await saveState(cwd, pet);
    } catch (e) {
      deps.stderr(`repoghoul: could not save state: ${(e as Error).message}\n`);
      return EXIT_FAILED;
    }
  }
  print(pet);
  return EXIT_OK;
}
