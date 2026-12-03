import { SIGNAL_NAMES, STAT_LABELS } from '@repo-ghoul/core';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { StatIcon } from '../pet/stat-icons.js';
import { VET_SIZE, vetArt } from '../motion/VetFlight.js';
import { promptOf, stepHold, type VetSession } from './session.js';
const NAME: Record<string, string> = {
  tests: 'Heart',
  deps: 'Diet',
  lint: 'Hygiene',
  todos: 'Weight',
  recency: 'Energy',
  a11y: 'Sight',
};
interface Props {
  session: VetSession;
  index: number;
  playing: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggle: () => void;
  onClose: () => void;
}
/**
 * "The Vet's visit": the real session, one step at a time, on the clipboard. It plays by itself
 * (Pause stops it; WCAG 2.2.2) and Previous and Next step through by hand. Escape closes it.
 */
export function ReplayPanel({ session, index, playing, onPrev, onNext, onToggle, onClose }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const step = session.steps[index];
  if (!step) return null;
  const count = session.steps.length;
  const last = index >= count - 1;
  const prompt = promptOf(session, step);
  const cp = session.checkpoints[step.checkpoint];
  // Highlight what changed over the step's health change: one run for a rescan, the whole visit
  // for the summary.
  const from = step.health?.from;
  const before =
    from === undefined ? undefined : session.checkpoints.find((c) => c.health === from);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };
  const track = [
    { run: 0, label: 'Before' },
    ...session.runs.map((r) => ({ run: r.n, label: `Prompt ${r.n}` })),
    { run: session.runs.length + 1, label: 'After' },
  ];
  return (
    <section className="replay" aria-labelledby="replay-heading" onKeyDown={onKey}>
      <header className="replay-head">
        <h2 id="replay-heading" ref={heading} tabIndex={-1}>
          The Vet&apos;s visit
        </h2>
        <button type="button" className="btn btn--quiet" onClick={onClose}>
          Back to chart
        </button>
      </header>
      <p className="replay-label">{session.label}</p>
      <p className="replay-meta">
        Four <code>/vet</code> prompts on the broken demo shop, {session.dates}. Each step comes
        from the session&apos;s records.
      </p>
      <ol className="replay-track" aria-label="Where the replay is">
        {track.map((t) => (
          <li
            key={t.run}
            {...(t.run === step.run ? { 'aria-current': 'step' as const } : {})}
            data-done={t.run < step.run ? 'true' : undefined}
          >
            {t.label}
          </li>
        ))}
      </ol>
      <article key={step.id} className="replay-step">
        <img className="replay-vet" src={vetArt} width={VET_SIZE.w} height={VET_SIZE.h} alt="" />
        <div className="replay-body">
          {prompt && (
            <p className="replay-prompt">
              <code>{prompt}</code>
            </p>
          )}
          <h3 className="replay-title">{step.title}</h3>
          {step.code && (
            <figure className="replay-code">
              <pre>
                <span className="del">- {step.code.before}</span>
                {'\n'}
                <span className="ins">+ {step.code.after}</span>
              </pre>
              <figcaption>{step.code.file}</figcaption>
            </figure>
          )}
          {step.list && (
            <ul className="replay-list">
              {step.list.map((item) => (
                <li key={item.label}>
                  <code>{item.label}</code> <span>{item.value}</span>
                  {item.tag && <span className="replay-tag">{item.tag}</span>}
                </li>
              ))}
            </ul>
          )}
          {step.details.length > 0 && (
            <ul className="replay-details">
              {step.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          )}
          {step.link && (
            <p className="replay-link">
              <a className="tap-link" href={step.link.url}>
                {step.link.label}
              </a>
            </p>
          )}
          <p className="replay-source">Source: {step.sources.join('; ')}.</p>
        </div>
      </article>
      {cp && (
        <ul className="replay-stats" aria-label="Care stats at this step">
          {SIGNAL_NAMES.map((name) => (
            <li
              key={name}
              data-changed={before && before.stats[name] !== cp.stats[name] ? 'true' : undefined}
            >
              <StatIcon name={name} />
              <span className="visually-hidden">{STAT_LABELS[name]}: </span>
              <span aria-hidden="true">{NAME[name]}</span> <strong>{cp.stats[name]}</strong>
            </li>
          ))}
        </ul>
      )}
      <div className="replay-controls" role="group" aria-label="Replay controls">
        <button
          type="button"
          className="btn btn--quiet"
          aria-disabled={index === 0 ? 'true' : undefined}
          onClick={() => index > 0 && onPrev()}
        >
          Previous
        </button>
        <button type="button" className="btn" onClick={onToggle}>
          {playing ? 'Pause' : last ? 'Replay from the start' : 'Play'}
        </button>
        <button
          type="button"
          className="btn btn--quiet"
          aria-disabled={last ? 'true' : undefined}
          onClick={() => !last && onNext()}
        >
          Next
        </button>
        <p className="replay-count">
          Step {index + 1} of {count}
        </p>
      </div>
      <p className="replay-commit">
        The Vet&apos;s fixes are commit <code>{session.target.sessionCommit.slice(0, 7)}</code> on
        the branch{' '}
        <a className="tap-link" href={session.target.diffUrl}>
          <code>{session.target.branch}</code>
        </a>{' '}
        of {session.target.repo}, starting from commit{' '}
        <a className="tap-link" href={session.target.commitUrl}>
          <code>{session.target.startCommit.slice(0, 7)}</code>
        </a>
        .
      </p>
      <span className="replay-timer" aria-hidden="true">
        <span
          key={step.id}
          className="replay-timer__fill"
          data-playing={playing ? 'true' : undefined}
          style={{ animationDuration: `${stepHold(step)}ms` }}
        />
      </span>
      <p className="visually-hidden" role="status">
        Step {index + 1} of {count}: {step.title}
      </p>
    </section>
  );
}
