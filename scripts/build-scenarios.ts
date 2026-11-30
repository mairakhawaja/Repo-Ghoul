/**
 * Regenerates fixtures/scenarios/{healthy,broken,healed}.json from real commits of the demo repo.
 * Usage: `npx tsc -b && node scripts/build-scenarios.ts` (Node 24, needs network for git and npm).
 * Scenarios run in order healthy, broken, healed so the ghoul latch makes "healed" revived.
 * The commit date is used as "now", so the recency signal does not depend on today's date.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createLogger, evaluate, type PetState, type Signals } from '@repo-ghoul/core';
import { scan } from '@repo-ghoul/scanner';

export const SCENARIO_NAMES = ['healthy', 'broken', 'healed'] as const;
export type ScenarioName = (typeof SCENARIO_NAMES)[number];

export interface ScenarioConfig {
  repo: string;
  scenarios: { name: ScenarioName; sha: string; message?: string }[];
}

export interface CommitInfo {
  sha: string;
  url: string;
  /** Commit date, ISO 8601. */
  date: string;
  message: string;
}

export interface ScenarioFile {
  scenario: ScenarioName;
  pet: PetState;
  signals: Signals;
  commit: CommitInfo;
  scannedAt: string;
  tools: { node: string; npm: string; repoghoul: string };
}

const SHA = /^[0-9a-f]{40}$/;

/** Validate fixtures/scenarios.config.json. Throws with a message naming the problem. */
export function parseScenarioConfig(text: string): ScenarioConfig {
  const data = JSON.parse(text) as Partial<ScenarioConfig>;
  if (typeof data.repo !== 'string' || !/^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(data.repo)) {
    throw new Error(
      'scenarios.config.json: "repo" must be a https://github.com/<owner>/<name> URL',
    );
  }
  const names = (data.scenarios ?? []).map((s) => s.name);
  if (names.join() !== SCENARIO_NAMES.join()) {
    throw new Error(
      `scenarios.config.json: scenarios must be ${SCENARIO_NAMES.join(', ')} in order`,
    );
  }
  for (const s of data.scenarios ?? []) {
    if (!SHA.test(s.sha))
      throw new Error(`scenarios.config.json: "${s.name}" needs a full 40-character sha`);
  }
  return data as ScenarioConfig;
}

export const commitUrl = (repo: string, sha: string): string => `${repo}/commit/${sha}`;

const run = (cmd: string, args: string[], cwd: string): string =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

export interface BuildOptions {
  repoRoot: string;
  /** Wall-clock time recorded as scannedAt. */
  scannedAt?: Date;
}

/** Clone, check out each pinned commit, install, scan and evaluate in order. */
export async function buildScenarios(opts: BuildOptions): Promise<ScenarioFile[]> {
  const config = parseScenarioConfig(
    readFileSync(join(opts.repoRoot, 'fixtures', 'scenarios.config.json'), 'utf8'),
  );
  const log = createLogger('build-scenarios');
  const work = mkdtempSync(join(tmpdir(), 'ghoul-scenarios-'));
  try {
    run('git', ['clone', '--quiet', config.repo, work], tmpdir());
    const tools = {
      node: process.version,
      npm: run('npm', ['--version'], work),
      repoghoul: (
        JSON.parse(readFileSync(join(opts.repoRoot, 'package.json'), 'utf8')) as { version: string }
      ).version,
    };
    const out: ScenarioFile[] = [];
    let prior: PetState | null = null;
    for (const s of config.scenarios) {
      log.info('checking out', { scenario: s.name, sha: s.sha });
      run('git', ['checkout', '--quiet', '--detach', s.sha], work);
      run('git', ['clean', '-fdxq'], work);
      run('npm', ['ci', '--no-audit', '--no-fund', '--loglevel=error'], work);
      const [sha = '', date = '', ...rest] = run(
        'git',
        ['log', '-1', '--format=%H%n%cI%n%s'],
        work,
      ).split('\n');
      if (sha !== s.sha) throw new Error(`checked out ${sha}, expected ${s.sha}`);
      const result = await scan(work, { now: new Date(date), logger: log });
      if (!result.ok) throw new Error(`${s.name}: scan failed: ${result.error}`);
      const pet = evaluate(result.signals, prior, date);
      prior = pet;
      out.push({
        scenario: s.name,
        pet,
        signals: result.signals,
        commit: { sha, url: commitUrl(config.repo, sha), date, message: rest.join('\n') },
        scannedAt: (opts.scannedAt ?? new Date()).toISOString(),
        tools,
      });
    }
    return out;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  const repoRoot = resolve(fileURLToPath(import.meta.url), '..', '..');
  const files = await buildScenarios({ repoRoot });
  const dir = join(repoRoot, 'fixtures', 'scenarios');
  mkdirSync(dir, { recursive: true });
  for (const f of files) {
    writeFileSync(join(dir, `${f.scenario}.json`), `${JSON.stringify(f, null, 2)}\n`);
    const health = f.pet.kind === 'checked' ? `${f.pet.health} (${f.pet.mood})` : 'unchecked';
    process.stdout.write(`${f.scenario}: health ${health}\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => {
    process.stderr.write(`build-scenarios: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 1;
  });
}
