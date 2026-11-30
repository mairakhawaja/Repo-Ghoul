# Tasks: 01 MVP pet core

Order is build order. Each task ends with its tests passing. Requirement numbers in brackets. Day budgets are about 5 hours.

## Sun Nov 29 (today): engine first
- [x] 1. Scaffold the monorepo
  - npm workspaces (`packages/core`, `packages/scanner`, `packages/cli`, `apps/web` later), TypeScript strict ESM, Vitest, ESLint, Prettier, `.nvmrc` = 24, `engines`.
  - Add `LICENSE` (MIT), `.gitignore` that does NOT ignore `.kiro/`, minimal `README.md`.
  - Done when: `npm test` runs (empty) and `git check-ignore .kiro` prints nothing. Install Node 24 first (machine has 22).
- [x] 2. Core types and log helper [R2]
  - `Signals`, `SignalResult`, `PetState`, `Symptom`, `Mood`, `Stage`; `log()` JSON-lines helper.
- [x] 3. Stat formulas [R2.1, R2.3]
  - One function per signal (tests, deps, lint, todos, recency, a11y) per `health-rules.md`. Clamp and round.
  - Example tests with fixed numbers, including the broken-scenario example (health 16).
- [x] 4. Weighted health with renormalization [R2.1, R2.8]
  - Absent or unknown signals are excluded and reported with reasons.
- [x] 5. Unchecked branch [R2.9]
  - All six unknown returns `{ kind: 'unchecked' }`; tests for the reasons and for no mood/score fields.
- [x] 6. Mood, ghoul latch, revived [R2.5]
  - Thresholds 75/50/25, enter ghoul below 25, leave at 60+ with `revived`. Table-driven tests.
- [x] 7. Stages and symptoms [R2.6, R2.7]
  - Minimal XP: +1 per issue fixed between scans (per signal, only if present in both scans). Stages at 0/10/30/80. No caps, no bonuses.
  - Symptom text from a lookup table in `symptom-text.ts`.
- [x] 8. Property tests with fast-check [R2.2, R2.3, R2.4]
  - Health and stats always integers 0-100; improving one signal never lowers health; same inputs give identical output; ghoul only exits at 60+; all-unknown always `unchecked`.
- [ ] 9. Hook check
  - No manual docs work. Confirm `docs-on-task-complete` updated `project-status.md`, `changelog.md` and the journal after tasks 1-8, and that `test-related-on-save` fired on a save. If a hook did not fire, note it in the journal and fix the hook.

## Mon Nov 30: deploy early, scanner, CLI, demo repo, scenarios
- [x] 10. Deploy "hello, Mulch" first [R6.1]
  - Minimal Vite + React page and `api/hello.ts` returning `{ ok: true }`. Create the Vercel project from the GitHub repo with Node 24. Confirm the public URL and the API route work logged out.
  - Done when: URL loads in a private window. Record any deploy issues in the journal.
- [x] 11. Collectors: recency and todos [R1.1, R1.2]
  - Tests use tiny temp git repos.
- [x] 12. Collector: thin accessibility check [R1.1, R1.2]
  - Static scan of `.html`, `.jsx`, `.tsx` from `git ls-files` for `<img` without `alt` (`alt=""` is fine; handle multi-line tags and `{...props}` spreads by counting only tags with no `alt` attribute and no spread). Tests for each case.
- [x] 13. Collectors: lint and deps [R1.1, R1.2, R1.3]
  - `eslint -f json`; `npm outdated --json` and `npm audit --json` (exit code 1 is normal). Missing tool becomes `unknown` with a reason.
- [x] 13b. Ignore list in config [R1.4]
  - `repoghoul.config.json` with `ignore` globs, `loadConfig`, honoured by the TODO and image-alt collectors via `listTrackedFiles`. Repo Ghoul's own config ignores only `todos.test.ts`. README documents it.
- [x] 14. Collector: tests [R1.1, R1.2]
  - Run the project's `npm test` with `--reporter=json --outputFile=<temp file outside the repo>` for Vitest (newer Vitest writes the JSON to a file, not stdout) and the equivalent for Jest; no script gives 0/0. Timeout 120s.
- [x] 15. Scanner orchestrator [R1.2, R1.4, R1.5]
  - Load `repoghoul.config.json` first; a config error stops the scan with a clear message.
  - Run collectors in parallel with timeouts; a failure becomes `unknown`; log timings.
- [x] 16. CLI `scan` and `status` [R3]
  - `parseArgs`, `--json`, `--no-scan`, state file, plain-text output with words for every state, exit codes. Tests spawn the CLI.
- [x] 17. Demo repo `repo-ghoul-demo` [R5.5]
  - Small shop site with real tests, one gallery of 6 images, a pinned old vulnerable package (verify it shows in `npm audit`).
  - Add a README note: "This repo is intentionally unhealthy at some commits. It exists to demo Repo Ghoul."
  - Commits: healthy, broken (all tests fail, 10 outdated incl. 2 high-severity vulnerable, 20+ lint errors, 25+ TODOs, 6 images without alt), healed. Record SHAs in `fixtures/scenarios.config.json`.
- [x] 18. Scenario build script [R5.5, R5.6, R5.9]
  - `scripts/build-scenarios.ts` per design. Writes the three JSON files with commit URL, dates and tool versions. Test for bounds: healthy >= 75, broken <= 20, healed >= 60.
  - Done when: broken is a ghoul and healed is `revived`.
- [x] 19. Hook check
  - Confirm the docs hook covered tasks 10-18. Add the end-of-day "what surprised me" line to the journal by hand only if the hook missed it.

## Tue Dec 1: API, web page, polish, deploy
- [x] 20. API endpoint [R5.8]
  - `GET /api/pet` with zod validation, 400 for unknown values, cache header. Tests.
- [ ] 21. Design tokens and base layout [R4.8]
  - CSS variables with contrast checked at 4.5:1, mobile-first single column from 360px.
- [ ] 22. Mulch sprites [R4.1, R4.4]
  - 24x24 grids for happy, hungry, sick, ghoul, revived; SVG rendering; `steps()` animation; reduced motion fallback; text alternatives.
- [ ] 23. Pet display [R4.1, R4.5]
  - `PetStage`, `HealthBar`, `StatList`, live region for mood changes, line in Mulch's voice.
- [ ] 24. Symptoms and unchecked panel [R4.2, R2.9]
  - Sorted worst first, plain language, next step.
- [ ] 25. Demo controls and provenance [R5.1-5.4, R5.6, R5.7]
  - Break it, Heal it, Reset as buttons with `aria-pressed`; commit link; demo-mode note; error and retry state.
- [ ] 26. Vet panel [R4.6]
  - Copyable prompt built from symptoms. (The Vet agent itself is spec 02.)
- [ ] 27. Playwright tests [R4.7, R4.8, R5]
  - Limited to: Break → ghoul, Heal → revived, Reset, axe on all three scenarios, and 360px (no horizontal overflow, 44px targets). No other end-to-end tests.
- [ ] 28. Deploy and verify [R6]
  - Production deploy, check logged out in a private window and at 360px, check `.kiro/` visible on GitHub.
- [ ] 29. Hook check and architecture doc
  - Confirm the docs hook covered tasks 20-28. Write `docs/architecture.md` (one page: diagram from design, package map, data flow). This is the only manual docs task.

## Cut order if time runs short
Cut in this order, to keep Dec 2 free for spec 02:
1. XP beyond the minimal rule (already trimmed in task 7); stage sprites for Cap and Elder (reuse Sprout art).
2. Playwright tests beyond the five in task 27 (already trimmed).
3. Vet panel copy button polish, error retry state.
4. Reduced-motion variants (keep a static fallback only).
5. Elaborate symptom wording (use short generic text).

Never cut: engine properties, scenarios from real commits, Break/Heal/Reset, 360px layout, own axe check, deploy.
