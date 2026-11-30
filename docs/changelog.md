# Changelog

## Unreleased
- Added steering files, project status and Kiro journal.
- Drafted requirements, design and tasks for spec `01-mvp-pet-core`; thin image-alt check moved into the MVP; XP simplified.
- Task 1: monorepo scaffold (npm workspaces, TS strict, Vitest, ESLint, Prettier, MIT license, Node 24).
- Task 2: core types (`Signals`, `PetState`, moods, stages) and JSON-lines logger.
- Task 3: stat formulas per signal with clamping and rounding.
- Added hooks `docs-on-task-complete` and `test-related-on-save`.
- Added outline for spec `02-vet-agent-and-mcp`.
- Task 4: weighted health with renormalization.
- Task 5: unchecked state when every signal is unknown.
- Task 6: mood thresholds, ghoul latch and revived state.
- Task 7: evaluate() with stages, minimal XP and plain-language symptoms.
- Task 8: fast-check property tests for the engine (range, monotonic improvement, determinism, ghoul latch, unchecked, XP).
- Task 10 (code): minimal "Hello, Mulch" Vite + React page and `/api/hello` route in `apps/web`.
- Task 11: scanner package with recency and TODO collectors, git/exec helpers, temp-repo test utilities.
- Task 12: basic image check (images without alt in HTML/JSX/TSX) as the MVP accessibility signal.
- Task 13: lint (ESLint JSON) and dependency (npm outdated + audit) collectors with injectable runner.
- Task 10: Vercel deploy live (API route verified logged out, Node 24.22.3 on Vercel).
- Task 13b: optional `repoghoul.config.json` ignore list (globs, default empty) honoured by the TODO and image-alt collectors; documented in README.
- Task 14: tests collector (`npm test` with Vitest/Jest JSON report, 120s timeout; no script gives 0/0).
- Task 15: scanner orchestrator `scan(cwd)`: config first (error stops the scan), six collectors in parallel with timeouts, failures become `unknown`, timings logged.
- Task 17: pushed github.com/mairakhawaja/repo-ghoul-demo with three commits (healthy, broken, healed); SHAs in fixtures/scenarios.config.json.
- Task 16: `repoghoul scan` and `status` CLI (`--json`, `--no-scan`), state in `.repoghoul/state.json`, plain-text output with words for every state; exit 0 for a sick pet, 1 for setup failures, 2 for bad arguments.
- Task 18: `scripts/build-scenarios.ts` (`npm run scenarios`) clones the demo repo, scans the three pinned commits in order and writes `fixtures/scenarios/{healthy,broken,healed}.json` (health 100, 16 ghoul, 99 revived). Test checks the bounds, the revived and ghoul moods, commit URLs and the config.
- Task 19: hook check for tasks 10-18. Result: the docs hook covered none of them (all docs were written by hand); recorded in the journal. Task 9 stays open until the hooks fire.
- Task 20: `GET /api/pet?scenario=healthy|broken|healed` (zod-validated, 400 with the allowed list otherwise, `Cache-Control: public, max-age=300`). Scenario types moved to `@repo-ghoul/core`; Vercel build now compiles core first.
- Task 21: design tokens (colours, spacing, tap size, focus ring) and a mobile-first layout (one column from 360px, two from 640px) in `apps/web/src/styles.css`; a test checks every text/background pair for 4.5:1.
- Task 22: Mulch pixel sprites (24x24 grids for happy, hungry, sick, ghoul, revived), SVG `Sprite` component with a text alternative per mood, CSS `steps()` animations that stop under reduced motion.
