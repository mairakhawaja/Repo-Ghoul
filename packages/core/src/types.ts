export const SIGNAL_NAMES = ['tests', 'deps', 'lint', 'todos', 'recency', 'a11y'] as const;
export type SignalName = (typeof SIGNAL_NAMES)[number];

/** Pet stat name plus the signal behind it, as shown in the CLI and on the page. */
export const STAT_LABELS: Record<SignalName, string> = {
  tests: 'Heart (tests)',
  deps: 'Diet (dependencies)',
  lint: 'Hygiene (lint)',
  todos: 'Weight (TODOs)',
  recency: 'Energy (recent commits)',
  a11y: 'Sight (accessibility)',
};

export type SignalResult<T> = { status: 'ok'; value: T } | { status: 'unknown'; reason: string };

export interface Signals {
  /** total of 0 passed and 0 failed means "no tests". */
  tests: SignalResult<{ passed: number; failed: number }>;
  deps: SignalResult<{ outdated: number; moderate: number; high: number; critical: number }>;
  lint: SignalResult<{ errors: number; warnings: number }>;
  todos: SignalResult<{ count: number }>;
  recency: SignalResult<{ daysSinceLastCommit: number }>;
  a11y: SignalResult<{ critical: number; serious: number; moderate: number; minor: number }>;
}

export type Severity = 'info' | 'warn' | 'bad';

export interface Symptom {
  signal: SignalName;
  severity: Severity;
  /** Plain-language reason, in the pet's voice rules (see pet-personality.md). */
  reason: string;
  nextStep: string;
}

export const MOODS = ['happy', 'hungry', 'sick', 'ghoul', 'revived'] as const;
export type Mood = (typeof MOODS)[number];

export const STAGES = ['spore', 'sprout', 'cap', 'elder'] as const;
export type Stage = (typeof STAGES)[number];

export interface UncheckedPet {
  kind: 'unchecked';
  reasons: Record<SignalName, string>;
  /** ISO 8601 timestamp passed in by the caller. */
  at: string;
}

export interface CheckedPet {
  kind: 'checked';
  /** Integer 0-100. */
  health: number;
  /** Integer 0-100 per signal that was checked. */
  stats: Partial<Record<SignalName, number>>;
  mood: Mood;
  stage: Stage;
  xp: number;
  /** Issue count per signal, used to award XP on the next scan. */
  issues: Partial<Record<SignalName, number>>;
  isGhoul: boolean;
  symptoms: Symptom[];
  unknownSignals: Partial<Record<SignalName, string>>;
  at: string;
}

export type PetState = UncheckedPet | CheckedPet;

export const SCENARIO_NAMES = ['healthy', 'broken', 'healed'] as const;
export type ScenarioName = (typeof SCENARIO_NAMES)[number];

export interface CommitInfo {
  sha: string;
  url: string;
  /** Commit date, ISO 8601. */
  date: string;
  message: string;
}

/** One saved demo scan of a real commit, as written by `scripts/build-scenarios.ts`. */
export interface ScenarioFile {
  scenario: ScenarioName;
  pet: PetState;
  signals: Signals;
  commit: CommitInfo;
  /** Wall-clock time of the scan, ISO 8601. */
  scannedAt: string;
  tools: { node: string; npm: string; repoghoul: string };
}
