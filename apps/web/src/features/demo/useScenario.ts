import type { ScenarioName } from '@repo-ghoul/core';
import { useCallback, useEffect, useReducer, useState } from 'react';
import { fetchScenario, INITIAL_STATE, scenarioReducer } from './scenario-state.js';

/** Holds the selected demo scenario and its load status. Reset is `select('healthy')`. */
export function useScenario() {
  const [state, dispatch] = useReducer(scenarioReducer, INITIAL_STATE);
  const [attempt, setAttempt] = useState(0);
  const { selected } = state;

  useEffect(() => {
    let current = true;
    fetchScenario(selected)
      .then((file) => current && dispatch({ type: 'loaded', file }))
      .catch(() => current && dispatch({ type: 'failed', scenario: selected }));
    return () => {
      current = false;
    };
  }, [selected, attempt]);

  const select = useCallback(
    (scenario: ScenarioName) => dispatch({ type: 'select', scenario }),
    [],
  );
  const retry = useCallback(() => {
    dispatch({ type: 'select', scenario: selected });
    setAttempt((n) => n + 1);
  }, [selected]);
  return { ...state, select, retry };
}
