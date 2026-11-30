# Kiro journal

Running log of how each Kiro feature was used, what surprised me, and what went wrong. Source for the write-up.

## 2026-11-29
- **Steering:** wrote 6 focused files (product, tech, structure, pet-personality, health-rules, accessibility). Health rules double as the contract for property tests.
- **Specs:** started `01-mvp-pet-core` with requirements.
- **Surprises:** none yet.
- **Problems:** workspace root was initially the parent folder of the repo. Reopened with the repo as root. Local Node is 22, project targets 24.

## Hooks created (2026-11-29)
- **Hook `docs-on-task-complete`** (trigger PostTaskExec, agent action): after each spec task, updates `project-status.md` and `changelog.md` and appends a line to this journal. Replaces the manual journal/status tasks (9, 19, 29). Why: manual docs steps were the first thing I would skip under time pressure.
- **Hook `test-related-on-save`** (trigger PostFileSave, matcher `packages/**` and `apps/**` `.ts/.tsx`, agent action): runs `vitest related` for the saved file and reports regressions. I used an agent action instead of a command because stdout of command hooks is not forwarded on file save, so failures would have been invisible.
- **To verify:** hooks only become active on the next session start, so neither fired in the session where I created them. I do not yet know the hook stdin fields or whether saves made by the agent itself trigger PostFileSave. Check at the start of the next session and record the result here.
- **Spec change:** merged the Vet agent, MCP server and remaining hooks into one spec (`02-vet-agent-and-mcp`) to fit the Dec 2 budget. Accessibility organ is now spec 03, badge 04, Action/Power 05.

## Task 1 (2026-11-29)
- [task 1] Scaffolded the monorepo; installed Node 24 with nvm (machine had 22). Kiro features: steering (tech.md) guided the stack, spec tasks drove the order. The docs hook was created in this session so it did not run; I updated docs by hand this once. No surprises.
- **Hook location bug:** the hook tool wrote `.kiro/hooks/*` to the parent folder (`/Users/stemingup/Repo Ghoul`) instead of the repo root, because my session's workspace root was the parent. Caught it before the first commit and moved the files into the repo. Lesson: after creating config with a tool, check the file landed inside the repo.
- **Hook change:** `docs-on-task-complete` now also makes one local commit per task (`task N: summary`). It never pushes. Pushes are done by hand at the end of a session, because Kiro has no session-end trigger (`Stop` fires after every agent turn).
- [task 2] Core types and JSON logger written from the design doc. Kiro feature: spec design.md was the contract, so no design decisions during coding. Problem: `process` needed `types: ["node"]` in tsconfig; fixed. (Docs hook not active yet, edited by hand.)
- [task 3] Six stat formulas with example tests. Kiro feature: steering `health-rules.md` as the source of numbers. Found a contradiction: the rules table said "unknown = 50" for tests while the approved design excludes unknown signals; fixed the steering doc to follow the design.
- [task 4] computeStats and computeHealth. Kiro feature: design.md example. Mistake caught by the test: my broken example deps input gave 80, not 20; changed the demo plan to 10 outdated + 2 high-severity packages.
- [task 5] uncheckedIfAllUnknown returns reasons and no score. Kiro feature: requirement R2.9 turned into an acceptance test. No surprises.
- [task 6] decideMood with hysteresis (enter below 25, leave at 60+). Kiro feature: health-rules.md table became a table-driven test. No surprises.
- [task 7] evaluate() assembled from stats, mood, XP, stage, symptoms. Kiro feature: tasks.md kept this small after trimming XP. My test arithmetic was wrong once (76 XP is a cap, not an elder); the code was right.
- [task 8] Six property tests. Surprise: with generators of numbers up to 100000 the properties passed even with a deliberately injected non-monotonic lint bug, because random inputs almost never crossed the bug's boundary. Biasing generators toward small numbers made the properties catch it. Lesson for the write-up: mutation-check your property tests.
- [task 10, code] Built the hello page and `/api/hello` early (Sunday night) so deploy problems show up before the scanner work. Problems: the first `npm install react` was lost when a second install ran right after; re-ran it. User-level permissions file was created by the user because Kiro denies agent writes to `~/.kiro/settings/` (a guard I chose not to bypass).
- [task 11] Collectors tested on throwaway git repos with fixed commit dates (no clock in tests). Kiro feature: design.md collector table. No surprises.
- [task 12] Tag scanner tracks quotes and brace depth so '>' inside JSX expressions does not end a tag early; 15 table cases incl. spreads, data-alt, title containing 'alt'. Passed first run.
- [task 13] Collectors use a fake runner in tests and ran correctly against this repo (lint 0/0, 1 outdated, 0 vulns). Surprise: scanning Repo Ghoul itself reports 10 TODOs, all strings inside its own test fixtures; the TODO collector cannot tell test data from real notes. Partial npm failure (audit down) makes deps unknown rather than hiding vulnerabilities.

## Deploy issue: Vercel build failed with `sh: tsc: command not found` (2026-11-29)
- **What happened:** First Vercel deploy of `apps/web` failed in the build step. Vercel's Root Directory was `apps/web`, so it installed only that folder's dependencies. `typescript` was installed once at the monorepo root and never listed in `apps/web/package.json`, so `tsc` was missing. It worked locally only because root `node_modules/.bin` was on the path.
- **Fix:** (1) listed `typescript` and `@types/node` in `apps/web` devDependencies (it already listed `vite`); (2) added `apps/web/vercel.json` with `installCommand: "cd ../.. && npm ci"`, `buildCommand: "cd ../.. && npm run build -w apps/web"`, `outputDirectory: "dist"`. The output directory is relative to the Root Directory, so it is `dist`, not `apps/web/dist`. `npm ci` keeps installs identical to the lockfile.
- **Check:** cloned the repo to a temp folder, ran the install and build commands from `apps/web`, and got `dist/index.html`. I could not run Vercel itself, so the real confirmation is the next deploy.
- **Lesson:** a workspace must declare every tool its own scripts call. Hoisting hides missing dependencies on a dev machine. `apps/web` imports no workspace packages yet; when it imports `@repo-ghoul/core`, add it as a dependency.
- [task 10] Deployed. After fixing deploy protection (Vercel Authentication was on, so logged-out visitors were redirected to Vercel login), /api/hello returns JSON with no login. Second deploy issue of the day, both settings/config, not code. Page text not machine-verified because it renders client-side; user to eyeball in a private window.
- [task 13b] Added an ignore list instead of skipping *.test.ts by default (user decision). Self-scan went from 11 note markers to 0 by ignoring only todos.test.ts, but the collector's own source also matched itself (a comment and a regex containing the markers), so I rebuilt the regex from string parts rather than widen the ignore list. Lesson: a scanner that looks for words must not contain them.
