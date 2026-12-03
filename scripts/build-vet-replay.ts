/**
 * Builds apps/web/src/features/replay/vet-session.json: the replay of the real Vet session that
 * took the demo from health 16 to 90 (spec 02, task 7). Nothing here is made up:
 *   - fixtures/vet-session/session.json: the journal's record of each run, transcribed by hand.
 *   - fixtures/scenarios/broken.json: the scan of the commit the Vet started from.
 *   - the git diff of ../repo-ghoul-demo against that commit: the files and packages it changed.
 * Every health, mood, stage and XP value is checked against the pet engine, and the counts in
 * the transcription are checked against the diff. Any mismatch stops the build.
 * Usage: `npx tsc -b && node scripts/build-vet-replay.ts` (Node 24). Set REPLAY_DEMO_DIR to use
 * another checkout of the demo repo.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  computeHealth,
  createLogger,
  decideMood,
  SIGNAL_NAMES,
  stageForXp,
  type Mood,
  type ScenarioFile,
  type SignalName,
  type Stage,
  type Symptom,
} from '@repo-ghoul/core';
// ---------- Pure helpers: read facts out of a unified diff ----------
const added = (diff: string) =>
  diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
const removed = (diff: string) =>
  diff.split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---'));
/** The one changed line, and the function it sits in (from the context above it). */
export function changedLine(diff: string): { fn: string | null; before: string; after: string } {
  const lines = diff.split('\n');
  const at = lines.findIndex((l) => l.startsWith('-') && !l.startsWith('---'));
  const before = lines[at]?.slice(1).trim();
  const after = lines.slice(at).find((l) => l.startsWith('+') && !l.startsWith('+++'));
  if (at < 0 || before === undefined || after === undefined) throw new Error('no changed line');
  const fn = lines
    .slice(0, at)
    .reverse()
    .map((l) => /function\s+(\w+)/.exec(l)?.[1])
    .find((name) => name !== undefined);
  return { fn: fn ?? null, before, after: after.slice(1).trim() };
}
/** Names of `const` declarations the diff removed. */
export const removedConsts = (diff: string): string[] =>
  removed(diff)
    .map((l) => /^-\s*const\s+(\w+)\s*=/.exec(l)?.[1])
    .filter((name): name is string => name !== undefined);
/** `<img>` tags the diff added with an alt attribute: the file name and the alt text. */
export const addedAlts = (diff: string): { file: string; alt: string }[] =>
  added(diff).flatMap((l) => {
    const src = /src="([^"]+)"/.exec(l)?.[1];
    const alt = /alt="([^"]*)"/.exec(l)?.[1];
    return l.includes('<img') && src && alt !== undefined
      ? [{ file: src.split('/').pop() ?? src, alt }]
      : [];
  });
/** Packages whose pinned version changed in a package.json diff. */
export function versionBumps(diff: string): { name: string; from: string; to: string }[] {
  const read = (lines: string[]) =>
    new Map(
      lines.flatMap((l) => {
        const m = /^[-+]\s*"([^"]+)":\s*"([^"]+)"/.exec(l);
        return m?.[1] && m[2] ? [[m[1], m[2]] as const] : [];
      }),
    );
  const from = read(removed(diff));
  const to = read(added(diff));
  return [...from]
    .filter(([name, version]) => to.has(name) && to.get(name) !== version)
    .map(([name, version]) => ({ name, from: version, to: to.get(name) ?? '' }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
const major = (v: string) => Number(/\d+/.exec(v)?.[0] ?? NaN);
// ---------- Types ----------
type Stats = Record<SignalName, number>;
interface RunRecord {
  n: number;
  prompt: string;
  fixed: SignalName;
  picked: string;
  expect?: { removedConstants?: number; images?: number; packages?: number };
  checks: string[];
  after: {
    health: number;
    mood: Mood;
    isGhoul: boolean;
    stage: Stage;
    xp: number;
    stats: Stats;
    scannedAt: string;
  };
  fixNotes: string[];
  scanNotes: string[];
  sources: string[];
}
interface SessionRecord {
  label: string;
  agent: string;
  target: {
    repo: string;
    branch: string;
    startCommit: string;
    sessionCommit: string;
    note: string;
  };
  dates: string;
  startSources: string[];
  runs: RunRecord[];
  afterNotes: string[];
  afterSources: string[];
}
export interface ReplayCheckpoint {
  health: number;
  mood: Mood;
  isGhoul: boolean;
  stage: Stage;
  xp: number;
  stats: Stats;
  /** Signals that still have a symptom. */
  open: SignalName[];
  scannedAt?: string;
}
export interface ReplayStep {
  id: string;
  /** 0 before the visit, 1 to 4 for each /vet prompt, 5 after. */
  run: number;
  title: string;
  details: string[];
  code?: { file: string; before: string; after: string };
  list?: { label: string; value: string; tag?: string }[];
  health?: { from: number; to: number };
  /** A link to check the step for yourself (the summary links the Vet's diff on GitHub). */
  link?: { label: string; url: string };
  /** Index into `checkpoints`: what the device shows during this step. */
  checkpoint: number;
  sources: string[];
}
export interface VetSessionFile {
  label: string;
  dates: string;
  /** Timestamp of the scan of the broken commit, for the pet shown before the visit. */
  startAt: string;
  agent: string;
  target: SessionRecord['target'] & { commitUrl: string; diffUrl: string };
  runs: { n: number; prompt: string }[];
  /** The symptoms at the start, in the engine's order (from the scan of the broken commit). */
  symptoms: Symptom[];
  checkpoints: ReplayCheckpoint[];
  steps: ReplayStep[];
}
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const DIFF_SOURCE = 'git diff of repo-ghoul-demo, 5b63ee9 to fb2671e (branch vet-session)';
const FILE_FOR: Record<string, string> = {
  tests: 'src/money.js',
  lint: 'src/legacy.js',
  a11y: 'index.html',
  deps: 'package.json',
};
function check(ok: boolean, message: string): void {
  if (!ok) throw new Error(`vet replay: ${message}`);
}
const utc = (iso: string) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
/** Assemble the replay. `diffOf(file)` returns the demo repo's diff for one file. */
export function buildReplay(
  session: SessionRecord,
  broken: ScenarioFile,
  diffOf: (file: string) => string,
): VetSessionFile {
  check(broken.pet.kind === 'checked', 'the broken scan must be a checked pet');
  if (broken.pet.kind !== 'checked') throw new Error('unreachable');
  const pet = broken.pet;
  check(broken.commit.sha === session.target.startCommit, 'start commit does not match the scan');
  const startStats = Object.fromEntries(SIGNAL_NAMES.map((n) => [n, pet.stats[n] ?? 0])) as Stats;
  const checkpoints: ReplayCheckpoint[] = [
    {
      health: pet.health,
      mood: pet.mood,
      isGhoul: pet.isGhoul,
      stage: pet.stage,
      xp: pet.xp,
      stats: startStats,
      open: pet.symptoms.map((s) => s.signal),
    },
  ];
  const steps: ReplayStep[] = [
    {
      id: 'before',
      run: 0,
      title: `Before the visit: Mulch is a ${pet.mood} at health ${pet.health}.`,
      details: pet.symptoms.map((s) => s.reason),
      checkpoint: 0,
      sources: session.startSources,
    },
  ];
  session.runs.forEach((run, i) => {
    const prev = checkpoints[checkpoints.length - 1];
    if (!prev) throw new Error('unreachable');
    const a = run.after;
    // The engine must agree with the recorded scan.
    for (const name of SIGNAL_NAMES) {
      if (name !== run.fixed)
        check(
          a.stats[name] === prev.stats[name],
          `run ${run.n}: only ${run.fixed} may change, ${name} did`,
        );
    }
    check(
      computeHealth(a.stats) === a.health,
      `run ${run.n}: engine health ${computeHealth(a.stats)} is not the recorded ${a.health}`,
    );
    const mood = decideMood(a.health, prev.isGhoul);
    check(
      mood.mood === a.mood && mood.isGhoul === a.isGhoul,
      `run ${run.n}: engine mood ${mood.mood} is not the recorded ${a.mood}`,
    );
    check(stageForXp(a.xp) === a.stage, `run ${run.n}: stage for ${a.xp} XP is not ${a.stage}`);
    const fixedIssues = pet.issues[run.fixed] ?? 0;
    check(
      a.xp - prev.xp === fixedIssues,
      `run ${run.n}: XP rose by ${a.xp - prev.xp}, not the ${fixedIssues} issues fixed`,
    );
    const here = checkpoints.length - 1;
    const pickTitle =
      i === 0
        ? `Checked Mulch's symptoms and picked the worst one: ${run.picked}.`
        : run.prompt === session.runs[i - 1]?.prompt
          ? `Picked the next worst symptom: ${run.picked}.`
          : `Took the symptom named in the prompt: ${run.picked}.`;
    steps.push({
      id: `run${run.n}-pick`,
      run: run.n,
      title: pickTitle,
      details: [],
      checkpoint: here,
      sources: run.sources.slice(0, 2),
    });
    const file = FILE_FOR[run.fixed];
    if (!file) throw new Error(`no file for ${run.fixed}`);
    const diff = diffOf(file);
    const fix: ReplayStep = {
      id: `run${run.n}-fix`,
      run: run.n,
      title: '',
      details: [...run.fixNotes],
      checkpoint: here,
      sources: [run.sources[0] ?? '', DIFF_SOURCE],
    };
    if (run.fixed === 'tests') {
      const c = changedLine(diff);
      fix.title = `Fixed ${c.fn ?? 'the bug'} in ${file}: it never converted dollars to cents.`;
      fix.code = { file, before: c.before, after: c.after };
    } else if (run.fixed === 'lint') {
      const names = removedConsts(diff);
      check(
        names.length === run.expect?.removedConstants,
        `run 2: diff removes ${names.length} constants, journal says ${run.expect?.removedConstants}`,
      );
      fix.title = `Removed ${names.length} unused constants from ${file} (${names[0]} to ${names[names.length - 1]}).`;
    } else if (run.fixed === 'a11y') {
      const alts = addedAlts(diff);
      check(
        alts.length === run.expect?.images,
        `run 3: diff adds ${alts.length} alt texts, journal says ${run.expect?.images}`,
      );
      fix.title = `Added descriptions to ${alts.length} images in ${file}.`;
      fix.list = alts.map((x) => ({ label: x.file, value: x.alt }));
    } else if (run.fixed === 'deps') {
      const bumps = versionBumps(diff);
      check(
        bumps.length === run.expect?.packages,
        `run 4: diff updates ${bumps.length} packages, journal says ${run.expect?.packages}`,
      );
      const majors = bumps.filter((b) => major(b.from) !== major(b.to)).length;
      fix.title = `Updated ${bumps.length} packages in package.json and package-lock.json.`;
      fix.details.unshift(
        `${COUNT[majors] ?? majors} of the ${bumps.length} are major version bumps.`.replace(
          /^./,
          (c) => c.toUpperCase(),
        ),
      );
      fix.list = bumps.map((b) => ({
        label: b.name,
        value: `${b.from} → ${b.to}`,
        ...(major(b.from) !== major(b.to) ? { tag: 'major' } : {}),
      }));
    }
    steps.push(fix);
    checkpoints.push({
      health: a.health,
      mood: a.mood,
      isGhoul: a.isGhoul,
      stage: a.stage,
      xp: a.xp,
      stats: a.stats,
      open: prev.open.filter((s) => s !== run.fixed),
      scannedAt: a.scannedAt,
    });
    const moodLine =
      a.mood === prev.mood ? `Mood: still ${a.mood}.` : `Mood: ${prev.mood} → ${a.mood}.`;
    steps.push({
      id: `run${run.n}-scan`,
      run: run.n,
      title: `Rescanned: health ${prev.health} → ${a.health}.`,
      details: [...run.checks, moodLine, ...run.scanNotes, `Scan saved ${utc(a.scannedAt)}.`],
      health: { from: prev.health, to: a.health },
      checkpoint: checkpoints.length - 1,
      sources: [run.sources[0] ?? '', run.sources[2] ?? ''],
    });
  });
  const repoUrl = broken.commit.url.replace(/\/commit\/[0-9a-f]+$/, '');
  const diffUrl = `${repoUrl}/compare/${session.target.startCommit}...${session.target.branch}`;
  const first = checkpoints[0];
  const last = checkpoints[checkpoints.length - 1];
  if (!first || !last) throw new Error('unreachable');
  steps.push({
    id: 'after',
    run: session.runs.length + 1,
    title: `After the visit: health ${first.health} → ${last.health} in ${COUNT[session.runs.length] ?? session.runs.length} /vet prompts.`,
    details: session.afterNotes,
    health: { from: first.health, to: last.health },
    link: { label: "See the Vet's diff on GitHub", url: diffUrl },
    checkpoint: checkpoints.length - 1,
    sources: session.afterSources,
  });
  return {
    label: session.label,
    dates: session.dates,
    startAt: pet.at,
    agent: session.agent,
    target: { ...session.target, commitUrl: broken.commit.url, diffUrl },
    runs: session.runs.map((r) => ({ n: r.n, prompt: r.prompt })),
    symptoms: pet.symptoms,
    checkpoints,
    steps: steps.map((s) => ({ ...s, sources: s.sources.filter(Boolean) })),
  };
}
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const log = createLogger('build-vet-replay');
  const root = resolve(fileURLToPath(import.meta.url), '../..');
  const demo = resolve(process.env.REPLAY_DEMO_DIR ?? resolve(root, '../repo-ghoul-demo'));
  const session = JSON.parse(
    readFileSync(resolve(root, 'fixtures/vet-session/session.json'), 'utf8'),
  ) as SessionRecord;
  const broken = JSON.parse(
    readFileSync(resolve(root, 'fixtures/scenarios/broken.json'), 'utf8'),
  ) as ScenarioFile;
  // Commit to commit, so the replay is the pushed branch, not whatever is in the working tree.
  const head = execFileSync('git', ['-C', demo, 'rev-parse', session.target.sessionCommit], {
    encoding: 'utf8',
  }).trim();
  if (head !== session.target.sessionCommit)
    throw new Error('session commit not found in the demo repo');
  const diffOf = (file: string) =>
    execFileSync(
      'git',
      ['-C', demo, 'diff', session.target.startCommit, session.target.sessionCommit, '--', file],
      { encoding: 'utf8' },
    );
  const out = buildReplay(session, broken, diffOf);
  const target = resolve(root, 'apps/web/src/features/replay/vet-session.json');
  writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`);
  log.info('wrote vet replay', {
    file: target,
    steps: out.steps.length,
    checkpoints: out.checkpoints.length,
  });
}
