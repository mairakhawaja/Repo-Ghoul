import type { CheckedPet } from '@repo-ghoul/core';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Step } from '../motion/choreography.js';
import { CLOSED, replayReducer, type ReplayAction } from './replay-state.js';
import { replayPet, stepHold, type VetSession } from './session.js';
/** How long the sparkles show when a rescan raises Mulch's health. */
const BURST_MS = 1400;
/**
 * Runs the replay: which step is up, auto-advance with pause (the time left is kept across a
 * pause), and the pet the device shows. When a rescan raises health, `fxStep` is briefly
 * 'heal-revive' so the device plays the same sparkles and revive bounce as Heal it.
 */
export function useReplay(session: VetSession) {
  const count = session.steps.length;
  const [state, dispatch] = useReducer(
    (s: typeof CLOSED, a: ReplayAction) => replayReducer(s, a, count),
    CLOSED,
  );
  const [justClosed, setJustClosed] = useState(false);
  const step = state.open ? session.steps[state.index] : undefined;
  const elapsed = useRef(0);
  const startedAt = useRef(0);
  useEffect(() => {
    elapsed.current = 0;
  }, [state.index, state.open]);
  useEffect(() => {
    if (!state.open || !state.playing || !step) return;
    const remaining = Math.max(0, stepHold(step) - elapsed.current);
    startedAt.current = performance.now();
    const id = window.setTimeout(() => dispatch({ type: 'tick' }), remaining);
    return () => {
      window.clearTimeout(id);
      elapsed.current += performance.now() - startedAt.current;
    };
  }, [state.open, state.playing, step]);
  const checkpoint = step?.checkpoint ?? 0;
  const pet: CheckedPet | null = useMemo(
    () => (state.open ? replayPet(session, checkpoint) : null),
    [state.open, session, checkpoint],
  );
  const [burst, setBurst] = useState(0);
  const lastHealth = useRef<number | null>(null);
  useEffect(() => {
    if (!pet) {
      lastHealth.current = null;
      return;
    }
    if (lastHealth.current !== null && pet.health > lastHealth.current) setBurst((n) => n + 1);
    lastHealth.current = pet.health;
  }, [pet]);
  const [bursting, setBursting] = useState(false);
  useEffect(() => {
    if (burst === 0) return;
    setBursting(true);
    const id = window.setTimeout(() => setBursting(false), BURST_MS);
    return () => window.clearTimeout(id);
  }, [burst]);
  const openReplay = useCallback(() => {
    setJustClosed(false);
    dispatch({ type: 'open' });
  }, []);
  const close = useCallback((returnFocus: boolean) => {
    setJustClosed(returnFocus);
    setBursting(false);
    dispatch({ type: 'close' });
  }, []);
  const next = useCallback(() => dispatch({ type: 'next' }), []);
  const prev = useCallback(() => dispatch({ type: 'prev' }), []);
  const toggle = useCallback(() => dispatch({ type: 'toggle' }), []);
  const fxStep: Step = bursting ? 'heal-revive' : 'idle';
  return { ...state, step, count, pet, fxStep, justClosed, openReplay, close, next, prev, toggle };
}
