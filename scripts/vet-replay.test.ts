import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ScenarioFile } from '@repo-ghoul/core';
import { describe, expect, it } from 'vitest';
import {
  addedAlts,
  buildReplay,
  changedLine,
  removedConsts,
  versionBumps,
} from './build-vet-replay.ts';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = <T>(path: string): T => JSON.parse(readFileSync(join(root, path), 'utf8')) as T;
const MONEY = `diff --git a/src/money.js b/src/money.js
--- a/src/money.js
+++ b/src/money.js
@@ -1,6 +1,6 @@
 /** Convert a dollar amount such as 4.5 to whole cents (450). */
 export function toCents(dollars) {
-  return Math.round(dollars);
+  return Math.round(dollars * 100);
 }`;
const LEGACY = `--- a/src/legacy.js
+++ b/src/legacy.js
 // Legacy helpers.
-const oldValue1 = 1;
-const oldValue2 = 2;
 // TODO: keep me`;
const HTML = `--- a/index.html
+++ b/index.html
-        <img src="/img/fern.svg" />
+        <img src="/img/fern.svg" alt="A fern" />
+        <img src="/img/jar.svg" alt="" />`;
const PKG = `--- a/package.json
+++ b/package.json
-    "eslint": "8.57.1",
-    "lodash": "4.17.15",
+    "eslint": "10.16.0",
+    "lodash": "4.18.1",`;
describe('diff readers', () => {
  it('finds the changed line and the function it is in', () => {
    expect(changedLine(MONEY)).toEqual({
      fn: 'toCents',
      before: 'return Math.round(dollars);',
      after: 'return Math.round(dollars * 100);',
    });
  });
  it('lists removed constants, added alt texts (empty alt included) and version bumps', () => {
    expect(removedConsts(LEGACY)).toEqual(['oldValue1', 'oldValue2']);
    expect(addedAlts(HTML)).toEqual([
      { file: 'fern.svg', alt: 'A fern' },
      { file: 'jar.svg', alt: '' },
    ]);
    expect(versionBumps(PKG)).toEqual([
      { name: 'eslint', from: '8.57.1', to: '10.16.0' },
      { name: 'lodash', from: '4.17.15', to: '4.18.1' },
    ]);
  });
});
describe('buildReplay refuses data that does not match the records', () => {
  const session = read<Parameters<typeof buildReplay>[0]>('fixtures/vet-session/session.json');
  const broken = read<ScenarioFile>('fixtures/scenarios/broken.json');
  const consts = Array.from({ length: 24 }, (_, i) => `-const oldValue${i + 1} = ${i + 1};`).join(
    '\n',
  );
  const imgs = Array.from(
    { length: 6 },
    (_, i) => `+<img src="/img/${i}.svg" alt="pic ${i}" />`,
  ).join('\n');
  const pkgs = Array.from(
    { length: 10 },
    (_, i) => `-  "p${i}": "1.0.0",\n+  "p${i}": "1.0.1",`,
  ).join('\n');
  const diffs: Record<string, string> = {
    'src/money.js': MONEY,
    'src/legacy.js': consts,
    'index.html': imgs,
    'package.json': pkgs,
  };
  const diffOf = (file: string) => diffs[file] ?? '';
  it('builds from matching data', () => {
    const out = buildReplay(session, broken, diffOf);
    expect(out.checkpoints.map((c) => c.health)).toEqual([16, 46, 61, 74, 90]);
    expect(out.steps.at(-1)?.title).toBe('After the visit: health 16 → 90 in four /vet prompts.');
    expect(out.steps.at(-1)?.link?.url).toBe(
      'https://github.com/mairakhawaja/repo-ghoul-demo/compare/5b63ee9f85ff65e8e7d52f58b97db64f73607053...vet-session',
    );
  });
  it('stops when a recorded health disagrees with the engine', () => {
    const bad = structuredClone(session);
    const run = bad.runs[0];
    if (!run) throw new Error('no run');
    run.after.health = 50;
    expect(() => buildReplay(bad, broken, diffOf)).toThrow(/engine health 46/);
  });
  it('stops when the diff does not match the journal count', () => {
    const fewer = (file: string) =>
      file === 'index.html' ? imgs.split('\n').slice(1).join('\n') : diffOf(file);
    expect(() => buildReplay(session, broken, fewer)).toThrow(/adds 5 alt texts/);
  });
  it('stops when XP does not rise by the issues fixed', () => {
    const bad = structuredClone(session);
    const run = bad.runs[1];
    if (!run) throw new Error('no run');
    run.after.xp = 31;
    expect(() => buildReplay(bad, broken, diffOf)).toThrow();
  });
});
