# Design: 02 Vet agent, MCP server and hooks
## Overview
The CLI from spec 01 already scans and saves `.repoghoul/state.json`. This spec adds a read-only MCP window onto that file, an agent that acts on what it sees, and hooks that run the CLI at the right moments.
```
repoghoul scan ──▶ .repoghoul/state.json ◀── mcp-server (get_pet_status, list_symptoms)
                          ▲                          │
 hooks (prompt, stop) ────┘                          ▼
                                              Vet agent ──edits──▶ project source
                                                  └─ runs npm test, repoghoul scan, git diff
```
## Decisions
| Decision | Choice | Why | Rejected |
|---|---|---|---|
| Server reads state only | Reads `state.json`; never scans | Read-only, fast, no side effects (R1.2). The Vet runs `scan` itself through the shell. | A `scan` tool: lets the agent run project code through MCP |
| State reader | Small reader inside `packages/mcp-server`, same shape check as `cli/src/state.ts` | `structure.md` says only `core` is shared. About 20 lines duplicated. | Import from `cli`: breaks the layering. Move to `core`: breaks "core is pure, no I/O". |
| Handlers | Pure functions `(readResult) => ToolResult`, wired to the SDK in one thin file | Testable without a process (R1.4-1.7) | Logic inside SDK callbacks |
| Tool output | Plain text lines plus `structuredContent` JSON | Readable in chat, parseable by agents | Text only |
| Errors | `isError: true` result with a message | MCP convention; no crash (R1.6) | Throwing |
| Target project | `REPOGHOUL_ROOT` in `mcp.json`, set to `../repo-ghoul-demo` for the demo | R1.3, R5.1 | Hard-coded path |
| Reaction line | Pure `reactionLine(pet)` in `packages/core`, CLI flag `--line` prints it | Personality rules are core logic; pure and testable | Free text from the agent: cannot be tested |
| Quick scan | `scan --quick` runs recency, todos and a11y only, prints a labelled partial result with no health, and does not save | Saving partial signals would shift health and XP (R4.3) | Saving: lies about tests and deps |
| Hook type | `command` hooks for the three hooks | Deterministic, no model cost; stdout reaches the agent for the prompt trigger | Agent hooks: slow and vague |
| Vet fix scope | One symptom per run | Reviewable diffs on camera (R3.4) | Fix everything |
## MCP server (`packages/mcp-server`)
- Dependency: `@modelcontextprotocol/sdk`, `@repo-ghoul/core` (types only), `zod` for the SDK's tool schema. Neither tool takes arguments.
- Files: `src/read-state.ts` (returns `found | none | unreadable`), `src/tools.ts` (pure handlers), `src/server.ts` (SDK wiring), `src/bin.ts` (stdio entry, `repoghoul-mcp`).
- `get_pet_status` text, checked: `Mood: sick. Stage: sprout (12 XP). Health: 41/100.` then one line per stat, then `Unknown: <signal>: <reason>` lines. Unchecked: `Could not check this project:` and one reason per signal.
- `list_symptoms` text: one block per symptom: `1. [bad] tests: <reason> Next: <next step>`. Empty: `No symptoms. The pet is healthy.`
- Missing or bad file: `No pet state at <path>. Run `repoghoul scan` in that project first.`
- stdout carries only MCP frames; all logs go to stderr as JSON lines.
## Vet agent (`.kiro/agents/vet.json`, `.kiro/agents/vet-prompt.md`)
- `vet.json`: name, description, `prompt` as a `file://` reference, `tools` limited to the MCP server and the file and shell tools, shell allow-list for `npm`, `repoghoul`/`node packages/cli/dist/bin.js`, `git diff`, `git status`. The exact field names are checked against the Kiro docs while writing the file (task 6).
- Prompt sections: role, workflow (R3.3), hard limits (R3.5), alt text rules from `accessibility.md`, the report format (`Before: 16 ghoul. Changed: <files>. After: 41 sick.`), and when to stop (R3.7).
- The Vet does not commit. The human reviews the diff.
## Hooks (`.kiro/hooks/*.json`)
| Hook | Trigger | Command | Notes |
|---|---|---|---|
| `inject-symptoms-on-prompt` | UserPromptSubmit | `repoghoul status --no-scan --json` in the target root | Missing state prints a one-line note, exit 0 |
| `pet-reacts-on-agent-stop` | Stop | `repoghoul scan --line` in the target root | Scan runs tests, so it may take seconds |
| `rescan-on-save` | PostFileSave | `repoghoul scan --quick --json` | First to cut |
The command needs the built CLI (`npx tsc -b`) and a path to it. Hook JSON field names for command hooks are confirmed from the Kiro docs and the existing hook files before writing (task 9).
## Testing
- Pure handlers: fixture states (checked, unchecked, no symptoms) and error cases.
- Spawned server test using the SDK client over stdio against a temp project: lists both tools, returns data, survives a missing file. Needs `npx tsc -b` first.
- `reactionLine`: table tests per mood and a property test (at most 2 sentences, at most one emoji, never empty, same input same output). Mutation check each property test by breaking the code and watching it fail.
- Vet and hooks cannot be unit tested. They get one real run each, recorded in the journal.
## Decisions from review
1. No `feed` tool. The pet heals only through real fixes.
2. `--line` and `--quick` approved. `--quick` output starts with "Quick check, tests skipped", lists only the stats it measured, and shows no health, mood or stage.
3. Demo fixes use a local branch in `../repo-ghoul-demo`. `main` is untouched and the branch is not pushed unless asked.
