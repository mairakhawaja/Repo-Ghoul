import type { CommitInfo, Symptom } from '@repo-ghoul/core';
import { useState } from 'react';
import vetBee from '../../assets/scene/vet.webp';
import { buildVetPrompt, copyText } from './vet-prompt.js';

type CopyState = 'idle' | 'copied' | 'failed';

/** "Fix with the Vet": the prompt as selectable text, plus a copy button. */
export function VetPanel({
  symptoms,
  commit,
  alert = false,
}: {
  symptoms: readonly Symptom[];
  commit?: CommitInfo;
  /** Sick or ghoul: the panel is the loudest thing on the chart. */
  alert?: boolean;
}) {
  const [copy, setCopy] = useState<CopyState>('idle');
  if (symptoms.length === 0) return null;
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
      {alert && <img className="vet-bee" src={vetBee} alt="" width="96" height="96" />}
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
      </div>
      <p role="status" className="next-step">
        {copy === 'copied' && 'Copied.'}
        {copy === 'failed' && 'Could not copy. Select the text above and copy it by hand.'}
      </p>
    </section>
  );
}
