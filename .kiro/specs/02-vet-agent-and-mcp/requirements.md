# Requirements: 02 Vet agent, MCP server and hooks
## Introduction
Spec 01 made the pet. This spec lets a Kiro agent see the pet's symptoms and fix the real code. A Repo Ghoul MCP server exposes the saved pet state, a custom agent (the Vet) fixes one problem at a time, and three hooks keep the pet and the agent in sync. Goal on camera: symptoms in, code fixed, rescan, Mulch revives.
Users: the same student and solo developers as spec 01, working in Kiro. Rules for scores, moods and the Vet's no-overlay stance are in `health-rules.md`, `product.md` and `accessibility.md`.
## Requirements
### R1. MCP server exposes the saved pet
**User story:** As an agent, I want to read the pet's state through MCP, so I know what is wrong without parsing CLI text.
Acceptance criteria:
1. THE server SHALL run over stdio from `packages/mcp-server` and expose exactly two tools: `get_pet_status` and `list_symptoms`.
2. THE tools SHALL be read-only. THE server SHALL NOT scan, write files, run commands or make network calls.
3. THE server SHALL read `.repoghoul/state.json` from the directory in env `REPOGHOUL_ROOT`, or the current directory when unset.
4. WHEN the saved state is `checked`, `get_pet_status` SHALL return mood, stage, XP, health, each stat, the unknown signals with reasons, and the time of the scan.
5. WHEN the saved state is `unchecked`, both tools SHALL say the project could not be checked and give the reason for each signal. THE tools SHALL NOT return a health, mood or stage.
6. WHEN the file is missing, unreadable or not valid state, THE tools SHALL return an error result with a plain message that names the path and says to run `repoghoul scan`. THE server SHALL NOT crash or write to stdout except MCP messages.
7. `list_symptoms` SHALL return each symptom with signal, severity, reason and next step, worst first (the order saved by the engine). WHEN there are no symptoms it SHALL say so.
8. THE server SHALL log one-line JSON to stderr per `tech.md`.
### R2. MCP server is registered in Kiro
**User story:** As a developer, I want Kiro to list the Repo Ghoul tools with no manual setup beyond opening the project.
Acceptance criteria:
1. THE workspace `.kiro/settings/mcp.json` SHALL register the server with `REPOGHOUL_ROOT` set, and SHALL NOT contain secrets.
2. WHEN Kiro starts the server, BOTH tools SHALL be listed and return real data from a scanned project.
3. THE existing user-level MCP config SHALL NOT be modified.
### R3. The Vet fixes the real code
**User story:** As a developer, I want an agent that heals the project one problem at a time, so I can review each change.
Acceptance criteria:
1. THE Vet SHALL be a Kiro custom agent in `.kiro/agents/vet.json` with its prompt in a separate file.
2. THE Vet's tools SHALL be limited to: the two Repo Ghoul MCP tools, file read and write, and shell commands for `npm`, `repoghoul scan` and `git diff`.
3. THE Vet's prompt SHALL require this workflow: read status, list symptoms, pick the worst, fix the source, run the tests, rescan, report health before and after.
4. THE Vet SHALL fix one symptom per run, with a small diff.
5. THE Vet SHALL NOT delete or skip tests to make them pass, edit lockfiles by hand, add overlay or widget fixes, or commit or push.
6. WHEN the symptom is images without `alt`, THE Vet SHALL write text that says what the image shows and why it matters, use `alt=""` for decorative images, and say when it wrote the text from context because it could not see the image.
7. WHEN the state is `unchecked` or missing, THE Vet SHALL stop and report instead of guessing.
8. THE Vet SHALL be shown fixing, in order of priority: a failing test, images without alt text, an outdated package.
### R4. Hooks connect the pet and the agent
**User story:** As a developer, I want symptoms in front of the agent and Mulch's reaction after it works, without asking each time.
Acceptance criteria:
1. `inject-symptoms-on-prompt` (UserPromptSubmit, command) SHALL run `repoghoul status --no-scan --json` and put the output in the agent's context. WHEN no saved state exists it SHALL print a short note and exit 0.
2. `pet-reacts-on-agent-stop` (Stop, command) SHALL rescan and print one line from Mulch that follows `pet-personality.md`: at most 2 sentences, at most one emoji, names the real cause, never blames the user.
3. `rescan-on-save` (PostFileSave, command) SHALL run a quick rescan that skips the test run. THE quick rescan SHALL NOT overwrite the saved state with partial signals. ITS output SHALL be labelled "Quick check, tests skipped" and SHALL NOT show an overall health score, mood or stage, so it cannot be mistaken for the full result. THIS requirement is the first to be cut if time runs short.
4. EACH hook SHALL be fired once for real and the result (fired or not, output) SHALL be written in `docs/kiro-journal.md`. A hook that does not fire SHALL be reported as such.
5. NO hook SHALL push, commit, or read `.env` files.
### R5. Demo project and honest reporting
**User story:** As a judge, I want the loop shown on a real project, with numbers that match.
Acceptance criteria:
1. THE Vet SHALL be run on a local clone of `repo-ghoul-demo` at the broken commit, in a sibling folder of `Repo-Ghoul`.
2. THE before and after health SHALL come from real `repoghoul scan` output and SHALL be recorded in the journal.
3. WHEN a step fails (agent over-fixes, hook silent, tool missing), THE journal SHALL record it as it happened.
## Out of scope
Axe-core organ, README badge, GitHub Action, Kiro Power, lite URL scan, and a `feed` tool. The pet heals only through real fixes, so no tool can feed it. (`structure.md` still lists `feed`; it is stale and should be corrected.)
