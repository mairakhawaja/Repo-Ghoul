import { STAT_LABELS } from '@repo-ghoul/core';
import type { SignalName } from '@repo-ghoul/core';
import type { ReadResult } from './read-state.js';

/** What a tool returns. Matches the SDK's CallToolResult fields we use. */
export interface ToolResult {
  [key: string]: unknown;
  content: { type: 'text'; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

function text(lines: string[], structuredContent?: Record<string, unknown>): ToolResult {
  return {
    content: [{ type: 'text', text: lines.join('\n') }],
    ...(structuredContent ? { structuredContent } : {}),
  };
}

function failure(read: Exclude<ReadResult, { kind: 'found' }>): ToolResult {
  const lines = [`No pet state at ${read.path}. Run \`repoghoul scan\` in that project first.`];
  if (read.kind === 'unreadable') lines.push(`Problem: ${read.reason}.`);
  return { content: [{ type: 'text', text: lines.join('\n') }], isError: true };
}

const label = (signal: string): string => STAT_LABELS[signal as SignalName] ?? signal;

/** Mood, stage, health and per-stat scores, or the reasons nothing could be checked. */
export function getPetStatus(read: ReadResult): ToolResult {
  if (read.kind !== 'found') return failure(read);
  const pet = read.pet;
  if (pet.kind === 'unchecked') {
    const reasons = Object.entries(pet.reasons);
    return text(
      [
        'Could not check this project:',
        ...reasons.map(([signal, reason]) => `${signal}: ${reason}`),
        `Scanned: ${pet.at}`,
      ],
      { checked: false, reasons: pet.reasons, scannedAt: pet.at },
    );
  }
  const lines = [
    `Mood: ${pet.mood}. Stage: ${pet.stage} (${pet.xp} XP). Health: ${pet.health}/100.`,
    ...Object.entries(pet.stats).map(([signal, score]) => `${label(signal)}: ${score}/100`),
    ...Object.entries(pet.unknownSignals).map(
      ([signal, reason]) => `Unknown: ${signal}: ${reason}`,
    ),
    `Scanned: ${pet.at}`,
  ];
  return text(lines, {
    checked: true,
    mood: pet.mood,
    stage: pet.stage,
    xp: pet.xp,
    health: pet.health,
    isGhoul: pet.isGhoul,
    stats: pet.stats,
    unknownSignals: pet.unknownSignals,
    scannedAt: pet.at,
  });
}

/** Symptoms in the saved order (worst first), each with a next step. */
export function listSymptoms(read: ReadResult): ToolResult {
  if (read.kind !== 'found') return failure(read);
  const pet = read.pet;
  if (pet.kind === 'unchecked') {
    return text(
      [
        'Could not check this project, so there are no symptoms to list.',
        ...Object.entries(pet.reasons).map(([s, r]) => `${s}: ${r}`),
      ],
      { checked: false, symptoms: [], reasons: pet.reasons, scannedAt: pet.at },
    );
  }
  const structured = { checked: true, symptoms: pet.symptoms, scannedAt: pet.at };
  if (pet.symptoms.length === 0) return text(['No symptoms. The pet is healthy.'], structured);
  return text(
    pet.symptoms.map(
      (s, i) => `${i + 1}. [${s.severity}] ${s.signal}: ${s.reason} Next: ${s.nextStep}`,
    ),
    structured,
  );
}
