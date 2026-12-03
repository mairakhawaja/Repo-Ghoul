import type { ScenarioFile, ScenarioName } from '@repo-ghoul/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { transitionKind, type Step } from './choreography.js';
import { healTimeline, T } from './timings.js';
export interface Stage {
  /** What the page shows. It can lag the loaded data while the Vet is still treating Mulch. */
  shown: ScenarioFile | null;
  step: Step;
  /** The symptoms are being crossed off. */
  crossing: boolean;
  /** The Vet is out of its card. */
  vetAway: boolean;
  /** Mulch is hatching (first load only). */
  hatching: boolean;
  /** `idle` once nothing is animating. Tests and the page chrome wait on this. */
  motion: 'idle' | 'playing';
}
/**
 * Decides what the page shows and when, so Break, Heal and Reset play their sequences.
 * Choosing another scenario interrupts whatever is playing: timers are cancelled and the page
 * jumps to the newest data. With reduced motion every change is immediate.
 */
export function useStage({
  selected,
  data,
  reduced,
}: {
  selected: ScenarioName;
  data: ScenarioFile | null;
  reduced: boolean;
}): Stage {
  const [shown, setShown] = useState<ScenarioFile | null>(null);
  const shownRef = useRef<ScenarioFile | null>(null);
  const [step, setStep] = useState<Step>('idle');
  const [crossing, setCrossing] = useState(false);
  const [vetAway, setVetAway] = useState(false);
  const [hatching, setHatching] = useState(!reduced);
  const timers = useRef<number[]>([]);
  const firstSelection = useRef(true);
  const clear = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);
  const after = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  const commit = useCallback((file: ScenarioFile) => {
    shownRef.current = file;
    setShown(file);
  }, []);
  // A new choice interrupts whatever is playing, including the hatch.
  useEffect(() => {
    if (firstSelection.current) {
      firstSelection.current = false;
      return;
    }
    clear();
    setCrossing(false);
    setVetAway(false);
    setHatching(false);
    setStep('idle');
  }, [selected, clear]);
  useEffect(() => {
    if (!data || data.scenario !== selected || shownRef.current === data) return;
    clear();
    const current = shownRef.current;
    const kind = transitionKind(current?.scenario ?? null, data.scenario);
    if (kind === 'heal' && !reduced && current) {
      const treating = current.pet.kind === 'checked' ? current.pet.symptoms.length : 0;
      const t = healTimeline(treating);
      setStep('heal-out');
      setVetAway(true);
      after(t.crossStart, () => {
        setStep('heal-cross');
        setCrossing(true);
      });
      after(t.swapAt, () => {
        setCrossing(false);
        commit(data);
        setStep('heal-revive');
      });
      after(t.backStart, () => setStep('heal-back'));
      after(t.backEnd, () => {
        setVetAway(false);
        setStep('idle');
      });
      return;
    }
    commit(data);
    if (kind === 'none') {
      setStep('idle');
      return;
    }
    const next: Step = reduced
      ? 'fade'
      : kind === 'break'
        ? 'break'
        : kind === 'reset'
          ? 'reset'
          : 'fade';
    const ms = next === 'break' ? T.breakTotal : next === 'reset' ? T.reset : T.fade;
    setStep(next);
    after(ms, () => setStep('idle'));
  }, [data, selected, reduced, clear, after, commit]);
  useEffect(() => {
    if (!hatching) return;
    const id = window.setTimeout(() => setHatching(false), T.hatch);
    return () => window.clearTimeout(id);
  }, [hatching]);
  return {
    shown,
    step,
    crossing,
    vetAway,
    hatching,
    motion: step === 'idle' && !hatching ? 'idle' : 'playing',
  };
}
