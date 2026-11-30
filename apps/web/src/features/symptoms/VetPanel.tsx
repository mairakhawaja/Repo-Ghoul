import type { CommitInfo, Symptom } from '@repo-ghoul/core';
import { useState } from 'react';
import { buildVetPrompt, copyText } from './vet-prompt.js';

type CopyState = 'idle' | 'copied' | 'failed';

/** "Fix with the Vet": the prompt as selectable text, plus a copy button. */
export function VetPanel({
  symptoms,
  commit,
}: {
  symptoms: readonly Symptom[];
  commit?: CommitInfo;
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
    <section className="card" aria-labelledby="vet-heading">
      <h2 id="vet-heading">Fix with the Vet</h2>
      <p>
        The Vet is a Kiro agent. Paste this prompt into Kiro and it will fix the code. This page
        never runs your code.
      </p>
      <pre className="prompt" tabIndex={0} aria-label="Prompt for the Vet">
        {prompt}
      </pre>
      <button type="button" className="btn" onClick={onCopy}>
        Copy prompt
      </button>
      <p role="status" className="next-step">
        {copy === 'copied' && 'Copied.'}
        {copy === 'failed' && 'Could not copy. Select the text above and copy it by hand.'}
      </p>
    </section>
  );
}
