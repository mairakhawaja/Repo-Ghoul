import type { SignalName, Signals } from '../types.js';

export interface SymptomText {
  reason: string;
  nextStep: string;
}

type Ok<K extends SignalName> = Extract<Signals[K], { status: 'ok' }>['value'];

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** Plain-language symptom wording, kept as data-like lookup so it is easy to edit. */
export const SYMPTOM_TEXT: { [K in SignalName]: (v: Ok<K>) => SymptomText } = {
  tests: ({ passed, failed }) =>
    passed + failed === 0
      ? {
          reason: 'There are no tests, so nobody can tell if anything works.',
          nextStep: 'Add a few tests for the main features.',
        }
      : {
          reason: `${plural(failed, 'test is', 'tests are')} failing out of ${passed + failed}.`,
          nextStep: 'Run the tests, read the first failure and fix it.',
        },
  deps: ({ outdated, moderate, high, critical }) => ({
    reason: `${plural(outdated, 'package is', 'packages are')} out of date and ${plural(
      moderate + high + critical,
      'has a known vulnerability',
      'have known vulnerabilities',
    )}.`,
    nextStep: 'Run npm audit, then update the vulnerable and outdated packages one at a time.',
  }),
  lint: ({ errors, warnings }) => ({
    reason: `The linter reports ${plural(errors, 'error', 'errors')} and ${plural(warnings, 'warning', 'warnings')}.`,
    nextStep: 'Run the linter and fix the errors first.',
  }),
  todos: ({ count }) => ({
    reason: `${plural(count, 'TODO/FIXME/HACK note is', 'TODO/FIXME/HACK notes are')} piling up.`,
    nextStep: 'Finish or delete the oldest ones.',
  }),
  recency: ({ daysSinceLastCommit }) => ({
    reason: `Nobody has committed for ${plural(daysSinceLastCommit, 'day', 'days')}.`,
    nextStep: 'Make one small commit, even a docs fix.',
  }),
  a11y: ({ critical, serious, moderate, minor }) => ({
    reason: `${plural(critical + serious + moderate + minor, 'accessibility problem', 'accessibility problems')} found, ${critical} critical.`,
    nextStep: 'Give every image a short text description (alt=""  if decorative), then rescan.',
  }),
};
