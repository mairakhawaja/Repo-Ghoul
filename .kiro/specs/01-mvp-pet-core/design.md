# Design: 01 MVP pet core

## Overview
A shared scanner collects signals from a project. A pure engine turns signals plus prior state into pet state. Three front ends show it: CLI, web page, and (later) badge and MCP. The hosted site never scans. It serves three saved scenario files that were produced by the CLI on real commits of a public demo repo.

```
project ──scanner──▶ Signals ──engine(prior, now)──▶ PetState ──▶ CLI | /api/pet | web page
repo-ghoul-demo @ 3 commits ──scripts/build-scenarios (uses CLI)──▶ fixtures/scenarios/*.json
```

## Decisions
| Decision | Choice | Why | Rejected |
|---|---|---|---|
| Scenario source | Real CLI scan of `repo-ghoul-demo` at 3 pinned SHAs | Verifiable (R5.5-5.6) | Hand-written JSON: not credible |
| Hosted data | JSON bundled in the repo, served by one function | No storage, no cold DB | Database: not needed |
| Time | `now` and commit date passed in, stored in scenario | Determinism (R2.2) | `Date.now()` in engine |
| State file | `.repoghoul/state.json` | Simple, diffable | SQLite |
| API | REST, one endpoint | 3 scenarios only | GraphQL |
| Scenario switching | Client fetches `/api/pet?scenario=` | Matches R5.8, shows REST | Bundling all in client |

## Types (`packages/core`)
```ts
type SignalName = 'tests' | 'deps' | 'lint' | 'todos' | 'recency' | 'a11y';
type SignalResult<T> =
  | { status: 'ok'; value: T }
  | { status: 'unknown'; reason: string };

interface Signals {
  tests: SignalResult<{ passed: number; failed: number }>;   // total 0 means "no tests"
  deps: SignalResult<{ outdated: number; moderate: number; high: number; critical: number }>;
  lint: SignalResult<{ errors: number; warnings: number }>;
  todos: SignalResult<{ count: number }>;
  recency: SignalResult<{ daysSinceLastCommit: number }>;
  a11y: SignalResult<{ critical: number; serious: number; moderate: number; minor: number }>;
}

interface Symptom { signal: SignalName; severity: 'info'|'warn'|'bad'; reason: string; nextStep: string; }

type Mood = 'happy' | 'hungry' | 'sick' | 'ghoul' | 'revived';
type Stage = 'spore' | 'sprout' | 'cap' | 'elder';

type PetState =
  | { kind: 'unchecked'; reasons: Record<SignalName, string>; at: string }
  | { kind: 'checked'; health: number; stats: Partial<Record<SignalName, number>>;
      mood: Mood; stage: Stage; xp: number; issues: Partial<Record<SignalName, number>>;
      isGhoul: boolean; symptoms: Symptom[];
      unknownSignals: Partial<Record<SignalName, string>>; at: string };
```
`a11y` is `unknown` ("not scanned") until spec 03, except the thin image-alt check (see Accessibility).

## Engine (`packages/core/src/engine`)
`evaluate(signals, prior: PetState | null, now: string): PetState`

1. If every signal is `unknown`, return `{ kind: 'unchecked', reasons, at: now }`. No score, no mood change, prior state not overwritten on disk (R2.9).
2. Convert each `ok` signal to a stat with the formulas in `health-rules.md`; round, clamp to 0-100.
3. Health = round(weighted average of present stats, weights renormalized).
4. Mood: ghoul latch. If prior was a ghoul and health < 60, stay ghoul. If health < 25, ghoul. If prior was a ghoul and health >= 60, `revived`. Else by thresholds 75/50/25.
5. XP (minimal): each signal has an issue count (failing tests, outdated + vulnerable packages, lint errors, TODOs, images without alt). XP += sum over signals present in both the prior and current scan of max(0, prior count - current count). Stage from XP 0/10/30/80. Prior `unchecked` counts as no prior. The state stores `issues` per signal so the next scan can compare.
6. Symptoms: one per signal that is below 75, ordered by lowest stat. Text comes from a lookup table keyed by signal and band (data, not code).

No I/O, no clock, no randomness. Prior state's ghoul status is read from `prior.kind === 'checked' && prior.isGhoul`.

## Scanner (`packages/scanner`)
One collector per signal, each `(cwd) => Promise<SignalResult<...>>`, run in parallel with a per-collector timeout of 40s (tests get 120s). A thrown error becomes `unknown` with the message (R1.2).

| Collector | Method |
|---|---|
| tests | Run `npm test --silent` via `child_process` with a reporter flag when Vitest/Jest is detected (`--reporter=json`); parse counts. No `test` script: `{passed:0, failed:0}`. |
| deps | `npm outdated --json` (exit code 1 is normal) and `npm audit --json`; count by severity. |
| lint | `eslint . -f json` if ESLint config exists, else `unknown: no ESLint config`. |
| todos | Walk tracked files from `git ls-files`, skip binaries and files over 1 MB, count `TODO|FIXME|HACK` in comments. |
| recency | `git log -1 --format=%cI`; days = floor((now - commit)/86400000). |
| a11y | MVP thin check: static scan of `.html`, `.jsx`, `.tsx` from `git ls-files` for `<img` tags with no `alt` attribute; each is one `critical`. No such files: `unknown: no web files`. Replaced by axe in spec 03. |

`repoghoul.config.json` (project root, optional) holds `{ "ignore": [globs] }`. `loadConfig(cwd)` validates it by hand (no schema library) and the orchestrator passes `ignore` to the file-based collectors (`todos`, `a11y` image check) through `listTrackedFiles`, which filters with `picomatch`. Patterns are relative to the project root and the default is empty. Invalid config is a reported error, not a silent default.

The scanner stays offline except for what `npm outdated` and `npm audit` do (R1.3).

## CLI (`packages/cli`)
- `repoghoul scan [--json]`: collect, evaluate with prior from `.repoghoul/state.json`, write state (unless `unchecked`).
- `repoghoul status [--json] [--no-scan]`: scans by default; `--no-scan` prints the saved state.
- Output: plain text with words for every state ("Mood: sick") plus an ASCII face; no meaning by colour alone. Exit 0 unless the working directory is not a project or an argument is invalid (R3.4).
- Built with `node:util.parseArgs`. No CLI framework.
- Logs to stderr as JSON lines; stdout holds only the result.

## Scenario pipeline
`repo-ghoul-demo` is a small public Vite site with a few real tests, dependencies, and one image.

| Scenario | Commit content | Target |
|---|---|---|
| healthy | Tests pass, deps current, no lint errors, 0 TODOs, image has alt | health >= 75 |
| broken | All tests fail, 10 outdated deps incl. 2 high-severity vulnerabilities, 20+ lint errors, 25+ TODOs, 6 images without alt | health <= 16 (margin of 9 under the ghoul line) |
| healed | Back to healthy-like state | health >= 60 (revived after broken) |

Why this is feasible: all six signals now count (weights sum to 1.0). Energy stays at 100 because the commits are fresh, which adds 10 points. Example broken scan: tests 0, deps 20, lint 0, todos 0, recency 100, a11y 10 (6 images without alt, 100 - 6x15 = 10). Health = 0 + 4 + 0 + 0 + 10 + 1.5 = 15.5, which rounds to 16. This leaves 9 points of margin, so the ghoul no longer depends on all of the other signals being at zero. The `scenarios` test requires broken health <= 20 to keep that margin.

`scripts/build-scenarios.ts`:
1. Clone `repo-ghoul-demo` into a temp dir. For each pinned SHA in `fixtures/scenarios.config.json`: check out, `npm ci`, run the CLI scan, evaluate in order healthy → broken → healed so `revived` arises naturally from the ghoul latch.
2. Write `fixtures/scenarios/{healthy,broken,healed}.json`: `{ scenario, pet, signals, commit: { sha, url, date, message }, scannedAt, tools: { node, npm, repoghoul } }`.
3. A test (R5.9) loads the files and asserts the health bounds and that each has a commit URL.

The alt-text issue is surfaced by the thin accessibility check, a static scan of HTML/JSX/TSX for `<img` without `alt`, counted as `critical` (maps to `image-alt`). It is part of the MVP and ships on Nov 30. Spec 03 replaces it with axe. Because `a11y` is `ok` in all three scenarios, the Sight stat shows on the page.

## API (`apps/web/api`)
`GET /api/pet?scenario=healthy|broken|healed` → 200 with the scenario JSON. Validation with zod; anything else returns `400 { error: "unknown scenario", allowed: [...] }`. Responses carry `Cache-Control: public, max-age=300`. Missing file returns 500 with a logged error, no stack trace to the client.

## Web (`apps/web`)
Vite + React + TS, plain CSS with custom properties, mobile first.

```
src/
  features/pet/      PetStage.tsx (sprite + mood text), HealthBar.tsx, StatList.tsx, sprites/
  features/symptoms/ SymptomList.tsx, VetPanel.tsx
  features/demo/     DemoControls.tsx (Break it, Heal it, Reset), ProvenanceNote.tsx, useScenario.ts
  app.tsx, main.tsx, styles.css
```
- State: `useScenario()` holds the selected scenario and fetch status (`loading | ready | error`). Reset sets `healthy`. No state library.
- Controls: three real `<button>`s in a group labelled "Demo controls". Active scenario shown with text plus `aria-pressed`. Reset is always enabled.
- Provenance: each scenario shows "Scanned commit `abc1234`" as a link to the commit URL, plus a note "Demo mode: saved scans of real commits".
- Sprites: 24x24 grids stored as strings, rendered to SVG rects; one per mood and stage; CSS `steps()` animation, disabled under `prefers-reduced-motion`. A live region (`role="status"`) announces mood changes.
- Unchecked state: shows a distinct "I couldn't check this project" panel listing reasons.
- Vet panel: shows the copyable prompt built from the symptoms, with a copy button and a plain-text fallback.
- Errors: failed fetch shows a retry button and keeps the last good scenario.

### Mobile (R4.8)
- Single column below 640px, two columns above. Base width 360px; no fixed widths; `min-width: 0` on flex children; long SHAs and paths wrap.
- Touch targets at least 44x44 CSS px. Body text at least 16px. Layout honors zoom and does not disable it.
- Verified by a Playwright test at 360x640 that checks no horizontal overflow (`scrollWidth <= clientWidth`) and that each control's bounding box is at least 44x44.

## Accessibility of the app (R4.5, R4.7)
Semantic landmarks, one `h1`, labelled controls, visible focus ring, colour contrast of at least 4.5:1 (palette checked in design tokens), text alternatives for sprites. A Playwright + axe test runs on all three scenarios in CI-like local runs and fails on critical or serious issues.

## Testing
| Layer | Tool | What |
|---|---|---|
| Engine | Vitest + fast-check | R2.3 range, R2.4 monotonic, R2.2 deterministic, ghoul latch, all-unknown returns `unchecked` |
| Engine | Vitest examples | Each formula with fixed numbers from `health-rules.md` |
| Scanner | Vitest with tiny fixture projects | Each collector, failure becomes `unknown` |
| CLI | Vitest on spawned process | Exit codes, `--json` output is valid JSON only |
| Scenarios | Vitest | R5.9 bounds and commit links |
| API | Vitest | 200 for 3 values, 400 otherwise |
| Web | Playwright | Break → ghoul, Heal → revived, Reset from each state, 360px layout, axe |

## Logging and errors
JSON lines on stderr: `{ts, level, scope, msg, ...}`. A small `log()` helper in `core`'s sibling `packages/core/src/log.ts`, with no dependency. Scanner failures log at `warn`; unexpected exceptions at `error`.

## Requirement coverage
| Req | Where |
|---|---|
| R1 | Scanner, CLI scan |
| R2 | Engine, types, `unchecked` branch |
| R3 | CLI |
| R4 | Web, Mobile, Accessibility of the app |
| R5 | Scenario pipeline, API, DemoControls, ProvenanceNote |
| R6 | Deploy task: Vercel project, MIT license, `.kiro` check |

## Risks
- **Demo repo scan flakiness** (network for `npm audit`/`outdated`): the script records results once and commits the JSON, so the live site never depends on it.
- **Vulnerable package choice**: pick a pinned old package with a known advisory; verify it appears in `npm audit` before the broken commit is pinned.
- **Time**: scenario pipeline and the demo repo are the largest MVP items. Build them on Nov 30, not Dec 1.
