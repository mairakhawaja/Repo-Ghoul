# Tasks: 02 Vet agent, MCP server and hooks
One commit per task, local only. Each task ends with its tests passing. Requirement numbers in brackets. Node 24 (`source ~/.nvm/nvm.sh; nvm use 24`). Spawned tests need `npx tsc -b` first.
## MCP server
- [x] 1. Scaffold `packages/mcp-server` and the state reader [R1.3, R1.6]
  - Workspace package, tsconfig reference, SDK dependency. `read-state.ts` returns `found | none | unreadable`.
  - Tests: valid checked, valid unchecked, missing file, invalid JSON, wrong shape; `REPOGHOUL_ROOT` default to cwd.
- [x] 2. Tool handlers [R1.4, R1.5, R1.7]
  - Pure `getPetStatus` and `listSymptoms` over a read result, with the text formats from design.md and `structuredContent`.
  - Tests: checked, unchecked (no health, mood or stage in output), no symptoms, worst-first order kept, missing and unreadable file give an error result.
- [x] 3. Stdio server and spawned test [R1.1, R1.2, R1.8]
  - `server.ts`, `bin.ts`, logs to stderr as JSON lines. Test with the SDK client: lists exactly two tools, returns data from a temp project, a missing file returns an error result and the process stays alive, stdout has only MCP frames.
- [x] 4. Register in Kiro [R2]
  - Read user and workspace MCP config first. Create `.kiro/settings/mcp.json` in `Repo-Ghoul/.kiro` (verify the path, not the parent folder) with `REPOGHOUL_ROOT`. Do not touch the user config.
  - Done when: Kiro lists both tools and returns real data from a scanned project. May need a session restart; record that in the journal.
## Demo target and Vet
- [x] 5. Demo target at the broken commit [R5.1, R5.2]
  - In `../repo-ghoul-demo`, check out the broken commit on a local branch (never touch `main`; no push). Run `repoghoul scan`; record health (expect 16, ghoul) in the journal.
- [x] 6. Vet agent file and prompt [R3.1-R3.7]
  - Check the Kiro custom agent docs for field names. Write `vet.json` and `vet-prompt.md`. Validate the JSON. Tool limits as in R3.2.
- [x] 7. Run the Vet on the broken demo [R3.8, R5.2, R5.3]
  - One symptom per run: failing test first, then alt text, then the outdated package if time allows. Review each diff. Record before and after health, and anything the Vet got wrong, in the journal. Tune the prompt after a bad run and note what changed.
## Pet reactions and hooks
- [x] 8. `reactionLine` and `scan --line` [R4.2]
  - Pure function in `packages/core` per `pet-personality.md`; CLI flag `--line` prints it. Table tests per mood and a property test (at most 2 sentences, at most one emoji, deterministic). Mutation-check the property test.
- [x] 9. Hook: `inject-symptoms-on-prompt` [R4.1, R4.4, R4.5]
  - Confirm the command hook fields from the docs. Fire it once by sending a prompt; record whether the output reached the agent. Test the missing-state case.
- [x] 10. Hook: `pet-reacts-on-agent-stop` [R4.2, R4.4, R4.5]
  - Fire it by ending an agent turn; record the result.
- [ ] 11. Hook: `rescan-on-save` with `scan --quick` (cut first) [R4.3, R4.4, R4.5]
  - Cut (2026-12-01, user decision): the Stop hook already rescans after every agent turn.
  - `--quick` skips tests and deps, prints, never saves. Test that state.json is unchanged afterward. Fire once and record.
## Wrap-up
- [x] 12. Docs check
  - `docs/architecture.md` gets the MCP server and hook flow; `project-status.md` lists the hooks and agent as built; journal has what fired and what did not. Update the README only for the MCP and Vet setup steps.
