import type { Severity, SignalName, Signals, Symptom } from '../types.js';
import { SIGNAL_NAMES } from '../types.js';
import { SYMPTOM_TEXT } from './symptom-text.js';

const SYMPTOM_BELOW = 75;

function severityFor(stat: number): Severity {
  if (stat < 40) return 'bad';
  if (stat < 60) return 'warn';
  return 'info';
}

/** One symptom per checked signal scoring below 75, lowest stat first (ties keep signal order). */
export function buildSymptoms(
  signals: Signals,
  stats: Partial<Record<SignalName, number>>,
): Symptom[] {
  const out: Symptom[] = [];
  for (const name of SIGNAL_NAMES) {
    const stat = stats[name];
    if (stat === undefined || stat >= SYMPTOM_BELOW) continue;
    const text = textFor(name, signals);
    if (text) out.push({ signal: name, severity: severityFor(stat), ...text });
  }
  return out
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (stats[a.s.signal] ?? 0) - (stats[b.s.signal] ?? 0) || a.i - b.i)
    .map(({ s }) => s);
}

function textFor(name: SignalName, signals: Signals) {
  switch (name) {
    case 'tests':
      return signals.tests.status === 'ok' ? SYMPTOM_TEXT.tests(signals.tests.value) : null;
    case 'deps':
      return signals.deps.status === 'ok' ? SYMPTOM_TEXT.deps(signals.deps.value) : null;
    case 'lint':
      return signals.lint.status === 'ok' ? SYMPTOM_TEXT.lint(signals.lint.value) : null;
    case 'todos':
      return signals.todos.status === 'ok' ? SYMPTOM_TEXT.todos(signals.todos.value) : null;
    case 'recency':
      return signals.recency.status === 'ok' ? SYMPTOM_TEXT.recency(signals.recency.value) : null;
    case 'a11y':
      return signals.a11y.status === 'ok' ? SYMPTOM_TEXT.a11y(signals.a11y.value) : null;
  }
}
