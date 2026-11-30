import type { ScenarioFile, ScenarioName } from '@repo-ghoul/core';

export type ScenarioStatus = 'loading' | 'ready' | 'error';

export interface ScenarioState {
  selected: ScenarioName;
  status: ScenarioStatus;
  /** The last scenario that loaded successfully. Kept when a later load fails. */
  data: ScenarioFile | null;
}

export type ScenarioAction =
  | { type: 'select'; scenario: ScenarioName }
  | { type: 'loaded'; file: ScenarioFile }
  | { type: 'failed'; scenario: ScenarioName };

export const INITIAL_STATE: ScenarioState = { selected: 'healthy', status: 'loading', data: null };

/** Responses for a scenario that is no longer selected are ignored (a slow, stale fetch). */
export function scenarioReducer(state: ScenarioState, action: ScenarioAction): ScenarioState {
  switch (action.type) {
    case 'select':
      return { ...state, selected: action.scenario, status: 'loading' };
    case 'loaded':
      if (action.file.scenario !== state.selected) return state;
      return { ...state, status: 'ready', data: action.file };
    case 'failed':
      if (action.scenario !== state.selected) return state;
      return { ...state, status: 'error' };
  }
}

/** Fetch one scenario from the REST API. Throws on any failure so the caller can show a retry. */
export async function fetchScenario(
  name: ScenarioName,
  fetchFn: typeof fetch = fetch,
): Promise<ScenarioFile> {
  const res = await fetchFn(`/api/pet?scenario=${encodeURIComponent(name)}`);
  if (!res.ok) throw new Error(`API returned ${res.status}`);
  const body = (await res.json()) as Partial<ScenarioFile>;
  if (body.scenario !== name || !body.pet || !body.commit) {
    throw new Error('API returned an unexpected shape');
  }
  return body as ScenarioFile;
}
