import type { CheckedPet, Mood, SignalName, Stage, Symptom } from '@repo-ghoul/core';
import data from './vet-session.json';
/*
 * The replay of the real Vet session that took the demo from health 16 to 90. The data is built by
 * scripts/build-vet-replay.ts from the journal, the scan of the broken commit and the demo repo's
 * git diff, and checked against the pet engine there and in replay.test.ts. Nothing is made up here.
 */
export interface ReplayCheckpoint {
  health: number;
  mood: Mood;
  isGhoul: boolean;
  stage: Stage;
  xp: number;
  stats: Record<SignalName, number>;
  open: SignalName[];
  scannedAt?: string;
}
export interface ReplayStep {
  id: string;
  run: number;
  title: string;
  details: string[];
  code?: { file: string; before: string; after: string };
  list?: { label: string; value: string; tag?: string }[];
  health?: { from: number; to: number };
  link?: { label: string; url: string };
  checkpoint: number;
  sources: string[];
}
export interface VetSession {
  label: string;
  dates: string;
  startAt: string;
  agent: string;
  target: {
    repo: string;
    branch: string;
    startCommit: string;
    sessionCommit: string;
    commitUrl: string;
    diffUrl: string;
    note: string;
  };
  runs: { n: number; prompt: string }[];
  symptoms: Symptom[];
  checkpoints: ReplayCheckpoint[];
  steps: ReplayStep[];
}
/** The JSON is generated and checked (see replay.test.ts), so a cast is enough here. */
export const SESSION = data as unknown as VetSession;
/** What the device shows at a checkpoint: the real pet state after that run, open symptoms only. */
export function replayPet(session: VetSession, index: number): CheckedPet | null {
  const cp = session.checkpoints[index];
  if (!cp) return null;
  return {
    kind: 'checked',
    health: cp.health,
    stats: cp.stats,
    mood: cp.mood,
    stage: cp.stage,
    xp: cp.xp,
    issues: {},
    isGhoul: cp.isGhoul,
    symptoms: session.symptoms.filter((s) => cp.open.includes(s.signal)),
    unknownSignals: {},
    at: cp.scannedAt ?? session.startAt,
  };
}
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
/** How long a step stays up when playing: long enough to read, never under 3.5s or over 9s. */
export function stepHold(step: ReplayStep): number {
  const text = [
    step.title,
    ...step.details,
    ...(step.list ?? []).map((i) => `${i.label} ${i.value}`),
    step.code ? `${step.code.before} ${step.code.after}` : '',
  ].join(' ');
  return Math.min(9000, Math.max(3500, 2600 + words(text) * 60));
}
/** The /vet prompt a step belongs to, if any. */
export const promptOf = (session: VetSession, step: ReplayStep): string | undefined =>
  session.runs.find((r) => r.n === step.run)?.prompt;
