# Requirements: 01 MVP pet core

## Introduction
Repo Ghoul turns the real health of a JS/TS project into a virtual pet (Mulch). This spec covers the scanner, pet engine, CLI `status`, the web page, and a hosted demo mode that judges can use without setup.

Users: student developers and solo builders. Rules for scores and moods are in `health-rules.md`.

## Requirements

### R1. Collect health signals locally
**User story:** As a developer, I want the tool to read my project's real health, so the pet is honest.

Acceptance criteria:
1. WHEN `repoghoul scan` runs in a JS/TS project, THE scanner SHALL collect: test result, outdated and vulnerable dependencies, lint errors and warnings, TODO/FIXME/HACK count, days since last commit, and the number of `<img>` tags without an `alt` attribute in HTML/JSX/TSX files.
2. WHEN a collector fails or its tool is missing, THE scanner SHALL mark that signal `unknown` with a reason and SHALL still return the other signals.
3. THE scanner SHALL NOT make network calls except to the npm registry through `npm outdated` and `npm audit`.
4. WHEN `repoghoul.config.json` lists glob patterns under `ignore`, THE file-based collectors (TODOs, image alt check) SHALL skip matching files. THE default SHALL be an empty list, and an invalid config SHALL produce a clear error naming the file.
5. THE scanner SHALL finish within 60 seconds on a project of 500 files, excluding the project's own test run time.

### R2. Compute pet state
**User story:** As a developer, I want the pet's state to follow clear rules, so I can trust and predict it.

Acceptance criteria:
1. THE engine SHALL convert signals to stats and overall health as defined in `health-rules.md`.
2. THE engine SHALL be pure: same signals, prior state and timestamp SHALL give identical output.
3. THE engine SHALL keep every stat and overall health an integer from 0 to 100.
4. WHEN a signal improves and the others are unchanged, THE overall health SHALL NOT decrease.
5. WHEN overall health drops below 25, THE pet SHALL become a ghoul. WHEN a ghoul reaches 60 or more, THE pet SHALL become revived.
6. THE engine SHALL award XP for issues fixed between scans and set the life stage from XP.
7. THE engine SHALL return a list of symptoms, each with signal, plain-language reason, and suggested next step.
8. WHEN some signals are `unknown`, THE engine SHALL exclude them from health and say which are unknown and why.
9. WHEN every signal is `unknown`, THE engine SHALL NOT compute a health score, mood or stage change, and SHALL report that the project couldn't be checked, with the reason for each signal. THE page and CLI SHALL show this as a distinct "couldn't check" state.

### R3. Show status in the terminal
**User story:** As a developer, I want a quick command to see my pet.

Acceptance criteria:
1. WHEN `repoghoul status` runs, THE CLI SHALL print mood, stage, health, each stat, and symptoms in plain text.
2. WHEN `--json` is passed, THE CLI SHALL print the pet state as JSON only.
3. THE CLI SHALL save state to `.repoghoul/state.json` in the scanned project.
4. THE CLI SHALL exit with code 0 on success and non-zero on a failed scan setup, and SHALL NOT exit non-zero because the pet is sick.
5. THE CLI SHALL NOT use colour as the only carrier of meaning.

### R4. Show the pet on a web page
**User story:** As a developer or judge, I want to see the pet and why it feels the way it does.

Acceptance criteria:
1. THE page SHALL show Mulch's sprite for the current mood and stage, the health bar, stats, and a line in Mulch's voice.
2. THE page SHALL list each symptom with a plain-language reason and next step, worst first.
3. WHEN the pet is a ghoul, THE page SHALL show the ghoul sprite and message; WHEN revived, a revive animation once.
4. WHEN `prefers-reduced-motion` is set, THE page SHALL show static sprites.
5. THE page SHALL work with keyboard only and expose the pet mood as text to screen readers.
6. THE page SHALL have a "Fix with the Vet" panel that shows the copyable prompt for the Vet agent.
7. THE page SHALL pass its own axe check with zero critical or serious issues.
8. THE page SHALL be fully usable at viewport widths from 360px up: no horizontal scrolling, no clipped content, all controls reachable, and touch targets at least 44x44 CSS px.

### R5. Demo mode for judges
**User story:** As a judge, I want to try the product with no setup.

Acceptance criteria:
1. THE public URL SHALL load the demo project in the healthy scenario without login.
2. WHEN the visitor presses "Break it", THE page SHALL switch to the broken scenario (failing tests, outdated or vulnerable packages, an image without alt text), AND the scenario's overall health SHALL be below 25 so the pet visibly turns into a ghoul.
3. WHEN the visitor presses "Heal it", THE page SHALL switch to the healed scenario and the pet SHALL be revived.
4. THE page SHALL provide a "Reset" control, reachable in every scenario, that returns the demo to the healthy scenario.
5. THE healthy, broken and healed scenarios SHALL be produced by running `repoghoul scan` on a real, public demo repo at three real commits, and SHALL NOT be hand-written.
6. EACH scenario SHALL record the commit SHA, commit URL, scan timestamp and tool versions, AND THE page SHALL link to the commit so judges can verify the data.
7. THE page SHALL label this as demo mode and say the data comes from saved scans of real commits.
8. THE API SHALL serve scenarios via REST `GET /api/pet?scenario=healthy|broken|healed` and return 400 for any other value.
9. A repeatable script SHALL regenerate the three scenario files from the demo repo, AND a test SHALL fail if the broken scenario's health is not below 25, the healthy one is not 75 or more, or the healed one is not 60 or more.

### R6. Deploy
Acceptance criteria:
1. THE app SHALL be deployed to a public Vercel URL by Dec 1 with no setup needed.
2. THE repo SHALL be public with an MIT `LICENSE` and `.kiro/` committed and not gitignored.

## Out of scope for this spec
Vet agent, hooks, MCP server, full accessibility scan, README badge, GitHub URL scan, GitHub Action.

## Open questions
- None blocking. Because scenarios now come from real local scans, the MVP needs no GitHub Actions reading. That belongs to the stretch lite scan.
- Assumption: a separate public repo `repo-ghoul-demo` holds the three commits (healthy, broken, healed). To get the broken scenario under 25, its tests, dependencies, lint and TODOs must all be bad, because recency stays high when commits are fresh (see design).
