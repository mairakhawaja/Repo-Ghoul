import type { CommitInfo, Symptom } from '@repo-ghoul/core';
import { useEffect, useRef, useState } from 'react';
import { VET_SIZE, useVetFlight, vetArt } from '../motion/VetFlight.js';
import { buildVetPrompt, copyText } from './vet-prompt.js';
type CopyState = 'idle' | 'copied' | 'failed';
/**
 * The firefly Vet's perch. The Vet leaves it to treat Mulch and comes back, so the box keeps its
 * size while the Vet is away. The picture is decorative: the text beside it says the same.
 */
function VetPortrait({ away }: { away: boolean }) {
  const flight = useVetFlight();
  return (
    <span ref={flight?.portraitRef} className="vet-nest" {...(away ? { 'data-away': 'true' } : {})}>
      <img className="vet-portrait" src={vetArt} width={VET_SIZE.w} height={VET_SIZE.h} alt="" />
    </span>
  );
}
/**
 * The Vet card. With nothing to treat it says the Vet is on call. With symptoms it becomes
 * "Fix with the Vet": the prompt as selectable text, plus a copy button. In the sick and ghoul
 * moods (`alert`) it is the loudest thing on the chart.
 */
export function VetPanel({
  symptoms,
  commit,
  alert = false,
  away = false,
  onWatch,
  focusWatch = false,
}: {
  symptoms: readonly Symptom[];
  commit?: CommitInfo;
  /** Sick or ghoul: the panel is the loudest thing on the chart. */
  alert?: boolean;
  /** The Vet is out of its card, treating Mulch. */
  away?: boolean;
  /** Opens the replay of the real Vet session. No button without it. */
  onWatch?: () => void;
  /** Put focus back on the button (the replay was just closed). */
  focusWatch?: boolean;
}) {
  const [copy, setCopy] = useState<CopyState>('idle');
  const watchRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusWatch) watchRef.current?.focus();
  }, [focusWatch]);
  const watch = onWatch && (
    <button ref={watchRef} type="button" className="btn btn--watch" onClick={onWatch}>
      Watch the Vet&apos;s visit
    </button>
  );
  if (symptoms.length === 0) {
    return (
      <section className="vet vet--oncall" aria-labelledby="vet-heading">
        <VetPortrait away={away} />
        <h2 id="vet-heading">Vet on call</h2>
        <p>Dr. Glow is on call.</p>
        <p className="next-step">No symptoms to treat right now.</p>
        {watch && <p className="vet-watch">{watch}</p>}
      </section>
    );
  }
  const prompt = buildVetPrompt(symptoms, commit);
  const onCopy = async () => {
    const ok = await copyText(
      prompt,
      typeof navigator === 'undefined' ? undefined : navigator.clipboard,
    );
    setCopy(ok ? 'copied' : 'failed');
  };
  return (
    <section className={alert ? 'vet vet--alert' : 'vet'} aria-labelledby="vet-heading">
      <VetPortrait away={away} />
      <h2 id="vet-heading">Fix with the Vet</h2>
      <p>
        The Vet is a Kiro agent. Paste this prompt into Kiro and it will fix the code. This page
        never runs your code.
      </p>
      <div className="vet-actions">
        <pre className="prompt" tabIndex={0} aria-label="Prompt for the Vet">
          {prompt}
        </pre>
        <button type="button" className="btn" onClick={onCopy}>
          Copy prompt
        </button>
        {watch}
      </div>
      <p role="status" className="next-step">
        {copy === 'copied' && 'Copied.'}
        {copy === 'failed' && 'Could not copy. Select the text above and copy it by hand.'}
      </p>
    </section>
  );
}
