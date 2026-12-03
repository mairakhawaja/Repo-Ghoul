import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeHealth,
  decideMood,
  SIGNAL_NAMES,
  stageForXp,
  type ScenarioFile,
} from '@repo-ghoul/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VetPanel } from '../symptoms/VetPanel.js';
import { ReplayPanel } from './ReplayPanel.js';
import { CLOSED, replayReducer, type ReplayState } from './replay-state.js';
import { promptOf, replayPet, SESSION, stepHold } from './session.js';
const root = join(dirname(fileURLToPath(import.meta.url)), '../../../../..');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(join(root, path), 'utf8')) as T;
const broken = readJson<ScenarioFile>('fixtures/scenarios/broken.json');
const transcript = readJson<{
  label: string;
  runs: { n: number; after: Record<string, unknown> }[];
}>('fixtures/vet-session/session.json');
describe('the replay data is the real session', () => {
  const cps = SESSION.checkpoints;
  it('starts from the scan of the broken commit', () => {
    if (broken.pet.kind !== 'checked') throw new Error('broken scan must be checked');
    const [start] = cps;
    expect(SESSION.target.startCommit).toBe(broken.commit.sha);
    expect(start).toMatchObject({
      health: broken.pet.health,
      mood: broken.pet.mood,
      xp: broken.pet.xp,
      stage: broken.pet.stage,
      open: broken.pet.symptoms.map((s) => s.signal),
    });
    expect(SESSION.symptoms).toEqual(broken.pet.symptoms);
  });
  it('goes from health 16 to 90, as the journal records, and never drops', () => {
    expect(cps.map((c) => c.health)).toEqual([16, 46, 61, 74, 90]);
    for (let i = 1; i < cps.length; i += 1) {
      expect(cps[i]?.health).toBeGreaterThanOrEqual(cps[i - 1]?.health ?? 0);
    }
  });
  it('agrees with the pet engine at every checkpoint: health, mood with the ghoul latch, stage', () => {
    let wasGhoul = false;
    for (const cp of cps) {
      expect(computeHealth(cp.stats)).toBe(cp.health);
      expect(decideMood(cp.health, wasGhoul)).toEqual({ mood: cp.mood, isGhoul: cp.isGhoul });
      expect(stageForXp(cp.xp)).toBe(cp.stage);
      wasGhoul = cp.isGhoul;
    }
  });
  it('matches the hand transcription of each run (the generated file was not edited by hand)', () => {
    expect(SESSION.label).toBe(transcript.label);
    transcript.runs.forEach((run) => {
      expect(cps[run.n]).toMatchObject(run.after);
    });
  });
  it('closes one symptom per run, and only the one that was fixed', () => {
    for (let i = 1; i < cps.length; i += 1) {
      const before = cps[i - 1]?.open ?? [];
      const after = cps[i]?.open ?? [];
      expect(before.length - after.length).toBe(1);
      const fixed = before.find((s) => !after.includes(s));
      for (const name of SIGNAL_NAMES) {
        if (name !== fixed) expect(cps[i]?.stats[name]).toBe(cps[i - 1]?.stats[name]);
      }
    }
  });
  it('names a source for every step, and every step points at a real checkpoint', () => {
    let lastCp = 0;
    for (const step of SESSION.steps) {
      expect(step.sources.length, step.id).toBeGreaterThan(0);
      expect(cps[step.checkpoint], step.id).toBeDefined();
      expect(step.checkpoint).toBeGreaterThanOrEqual(lastCp);
      lastCp = step.checkpoint;
      if (step.health && step.id !== 'after') {
        expect(step.health).toEqual({
          from: cps[step.checkpoint - 1]?.health,
          to: cps[step.checkpoint]?.health,
        });
      }
    }
  });
  it('lists what the diff shows: 10 packages with 6 major bumps, 6 images, 24 constants', () => {
    const fix = (n: number) => SESSION.steps.find((s) => s.id === `run${n}-fix`);
    expect(fix(1)?.code).toEqual({
      file: 'src/money.js',
      before: 'return Math.round(dollars);',
      after: 'return Math.round(dollars * 100);',
    });
    expect(fix(2)?.title).toContain('Removed 24 unused constants from src/legacy.js');
    expect(fix(3)?.list).toHaveLength(6);
    expect(fix(4)?.list).toHaveLength(10);
    // Six major bumps: @eslint/js went 8 -> 10 together with eslint.
    expect(
      fix(4)
        ?.list?.filter((p) => p.tag === 'major')
        .map((p) => p.label),
    ).toEqual(['@eslint/js', 'chalk', 'commander', 'eslint', 'globals', 'node-fetch']);
  });
  it("links the summary to the Vet's diff on the pushed vet-session branch", () => {
    const after = SESSION.steps.at(-1);
    expect(after?.link?.url).toBe(
      'https://github.com/mairakhawaja/repo-ghoul-demo/compare/5b63ee9f85ff65e8e7d52f58b97db64f73607053...vet-session',
    );
    expect(SESSION.target.sessionCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(SESSION.steps.find((s) => s.id === 'run4-fix')?.details[0]).toBe(
      'Six of the 10 are major version bumps.',
    );
  });
  it('keeps the real prompts', () => {
    expect(SESSION.runs.map((r) => r.prompt)).toEqual([
      '/vet Fix the worst symptom',
      '/vet Fix the worst symptom',
      '/vet Fix the accessibility symptom (images without alt).',
      '/vet Fix the outdated dependencies.',
    ]);
  });
});
describe('replayPet', () => {
  it('is the real pet state at a checkpoint with only the open symptoms', () => {
    const pet = replayPet(SESSION, 2);
    expect(pet).toMatchObject({ kind: 'checked', health: 61, mood: 'revived', stage: 'cap' });
    expect(pet?.symptoms.map((s) => s.signal)).toEqual(['todos', 'a11y', 'deps']);
    expect(replayPet(SESSION, 99)).toBeNull();
  });
});
describe('replayReducer', () => {
  const run = (actions: Parameters<typeof replayReducer>[1][], count = 4): ReplayState =>
    actions.reduce((s, a) => replayReducer(s, a, count), CLOSED);
  it('opens on the first step, playing', () => {
    expect(run([{ type: 'open' }])).toEqual({ open: true, index: 0, playing: true });
  });
  it('advances on each tick and stops on the last step', () => {
    const s = run([{ type: 'open' }, { type: 'tick' }, { type: 'tick' }, { type: 'tick' }]);
    expect(s).toEqual({ open: true, index: 3, playing: true });
    expect(replayReducer(s, { type: 'tick' }, 4)).toEqual({ open: true, index: 3, playing: false });
  });
  it('does not advance while paused', () => {
    expect(run([{ type: 'open' }, { type: 'toggle' }, { type: 'tick' }])).toMatchObject({
      index: 0,
      playing: false,
    });
  });
  it('steps by hand without going past either end, and keeps the play state', () => {
    expect(run([{ type: 'open' }, { type: 'prev' }])).toMatchObject({ index: 0, playing: true });
    const s = run([{ type: 'open' }, { type: 'toggle' }, ...Array(9).fill({ type: 'next' })]);
    expect(s).toMatchObject({ index: 3, playing: false });
  });
  it('plays again from the top after the end', () => {
    const end = run([
      { type: 'open' },
      { type: 'toggle' },
      { type: 'next' },
      { type: 'next' },
      { type: 'next' },
    ]);
    expect(replayReducer(end, { type: 'toggle' }, 4)).toEqual({
      open: true,
      index: 0,
      playing: true,
    });
  });
  it('ignores everything but open while closed, and close resets', () => {
    expect(run([{ type: 'next' }, { type: 'tick' }, { type: 'toggle' }])).toEqual(CLOSED);
    expect(run([{ type: 'open' }, { type: 'next' }, { type: 'close' }])).toEqual(CLOSED);
  });
});
describe('stepHold', () => {
  it('gives every step at least 3.5s and at most 9s, and longer steps more time', () => {
    const holds = SESSION.steps.map(stepHold);
    for (const h of holds) {
      expect(h).toBeGreaterThanOrEqual(3500);
      expect(h).toBeLessThanOrEqual(9000);
    }
    const packages = SESSION.steps.find((s) => s.id === 'run4-fix');
    const pick = SESSION.steps.find((s) => s.id === 'run1-pick');
    if (!packages || !pick) throw new Error('steps missing');
    expect(stepHold(packages)).toBeGreaterThan(stepHold(pick));
  });
});
describe('ReplayPanel', () => {
  const html = (index: number, playing = true) =>
    renderToStaticMarkup(
      createElement(ReplayPanel, {
        session: SESSION,
        index,
        playing,
        onPrev: () => {},
        onNext: () => {},
        onToggle: () => {},
        onClose: () => {},
      }),
    );
  it('is labelled as a replay of a real Vet session in Kiro', () => {
    expect(html(0)).toContain('Replay of a real Vet session in Kiro.');
  });
  it('shows the step, its prompt, its source and where it is', () => {
    const h = html(2);
    const step = SESSION.steps[2];
    if (!step) throw new Error('no step');
    expect(h).toContain(`Step 3 of ${SESSION.steps.length}`);
    expect(h).toContain(promptOf(SESSION, step) ?? 'missing');
    expect(h).toContain('Source: ');
    expect(h).toContain('aria-current="step"');
  });
  it('highlights the stats that changed: one at a rescan, all four fixed ones in the summary', () => {
    const changed = (index: number) => (html(index).match(/data-changed="true"/g) ?? []).length;
    expect(changed(SESSION.steps.findIndex((s) => s.id === 'run1-scan'))).toBe(1);
    expect(changed(SESSION.steps.length - 1)).toBe(4);
    expect(changed(0)).toBe(0);
  });
  it('has Previous, Pause or Play, Next and Back to chart, with the ends marked', () => {
    const first = html(0);
    expect(first).toMatch(/aria-disabled="true"[^>]*>Previous/);
    expect(first).toContain('>Pause<');
    expect(first).toContain('Back to chart');
    const last = html(SESSION.steps.length - 1, false);
    expect(last).toMatch(/aria-disabled="true"[^>]*>Next/);
    expect(last).toContain('Replay from the start');
    expect(html(1, false)).toContain('>Play<');
  });
});
describe('VetPanel replay button', () => {
  it('appears only when the replay can be opened, in both card variants', () => {
    const sym = { signal: 'tests', severity: 'bad', reason: 'r.', nextStep: 's.' } as const;
    for (const symptoms of [[], [sym]]) {
      expect(renderToStaticMarkup(createElement(VetPanel, { symptoms }))).not.toContain(
        'Watch the Vet',
      );
      expect(
        renderToStaticMarkup(createElement(VetPanel, { symptoms, onWatch: () => {} })),
      ).toContain('Watch the Vet&#x27;s visit');
    }
  });
});
