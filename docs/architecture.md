# Architecture

Repo Ghoul turns a project's real health signals into a pet. A scanner collects signals, a pure engine turns them into pet state, and three front ends show it.

```
project ──scanner──▶ Signals ──engine(prior, now)──▶ PetState ──▶ CLI | /api/pet | web page
repo-ghoul-demo @ 3 commits ──scripts/build-scenarios──▶ fixtures/scenarios/*.json ──▶ /api/pet
```

## Package map

| Path                                                         | Role                                                                                                                  | Imports                 |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `packages/core`                                              | Types, JSON logger, pet engine (`evaluate`), stat labels, scenario file type. Pure: no I/O, no clock. Property tests. | nothing                 |
| `packages/scanner`                                           | Collectors (tests, deps, lint, todos, recency, image-alt), `loadConfig`, `scan()` orchestrator. All I/O lives here.   | core                    |
| `packages/cli`                                               | `repoghoul scan` and `status`; reads and writes `.repoghoul/state.json`.                                              | core, scanner           |
| `apps/web`                                                   | Vite + React page, `server/pet-handler.ts` (REST handler), `api/pet.ts` (Vercel function).                            | core (types and logger) |
| `scripts/build-scenarios.ts`                                 | Regenerates the three scenario files from real commits of the demo repo.                                              | core, scanner           |
| `fixtures/`                                                  | `scenarios.config.json` (repo and three pinned SHAs) and `scenarios/*.json` (saved scans).                            | none                    |
| `e2e/`                                                       | Playwright and axe tests, local only.                                                                                 | none                    |
| `packages/mcp-server` | Read-only MCP server (stdio) with `get_pet_status` and `list_symptoms`, plus `symptoms-hook.js` for the prompt hook. Reads `.repoghoul/state.json` from `REPOGHOUL_ROOT` (default: cwd). | core |
| `.kiro/agents/vet.json`, `vet-prompt.md` | The Vet custom agent (`/vet` in the Kiro IDE chat). | none |
| `.kiro/hooks/` | Five hooks; three belong to spec 02 (see Hook flow). | none |

## Data flow

1. **Scan.** `scan(cwd, { now })` reads `repoghoul.config.json` (a config error stops the scan). It runs the six collectors in parallel with timeouts (40 s, tests 120 s). A collector that fails, times out or is missing its tool becomes `unknown` with a reason; the others still report.
2. **Evaluate.** `evaluate(signals, prior, now)` converts each known signal to a 0-100 stat, averages them with renormalised weights, applies the ghoul latch (enter below 25, leave at 60 or more as `revived`), awards XP for issues fixed since the prior scan, and builds plain-language symptoms. If every signal is unknown it returns `unchecked` with no score.
3. **CLI.** Loads the prior state, scans, evaluates, saves state (never for `unchecked`), prints text or `--json`. A sick pet still exits 0.
4. **Scenarios.** The build script clones the demo repo, checks out each pinned SHA in order healthy, broken, healed, runs `npm ci`, scans with the commit date as "now", and evaluates in sequence so healed comes out `revived`. Results are committed as JSON with commit URL, dates and tool versions.
5. **API.** `GET /api/pet?scenario=healthy|broken|healed` validates the query with zod and returns the saved file (cache 5 minutes) or 400 with the allowed values. The hosted site never runs repo code.
6. **Page.** `useScenario` fetches the selected scenario; Break it, Heal it and Reset choose which one. The page shows sprite, stats, symptoms, the Vet prompt and a link to the scanned commit.

## MCP server and hook flow (spec 02)

```
CLI scan (Stop hook or by hand) ──▶ <target>/.repoghoul/state.json ◀── MCP server (get_pet_status, list_symptoms)
prompt ──▶ inject-symptoms-on-prompt (command, stdout reaches the agent)
       ──▶ mulch-says-line-on-prompt (agent action: reply opens with Mulch's line via get_pet_status)
agent turn ends ──▶ pet-reacts-on-agent-stop (command: `scan --line`, saves state; stdout not shown in chat)
/vet ──▶ reads symptoms over MCP, fixes one in the target's source, reruns checks
```

- The target project is `../repo-ghoul-demo`, set by `REPOGHOUL_ROOT` in `.kiro/settings/mcp.json` and by `cd` in the hooks.
- The MCP server only reads saved state. Only the CLI scan writes it.
- Task 11 (`rescan-on-save`, `scan --quick`) was cut: the Stop hook already rescans each turn.

## Decisions that shape the code

- Time and prior state are inputs, so the same inputs always give the same pet.
- Scenarios come from real scans of a public repo, not hand-written data.
- `apps/web` tests and shared logic sit in `server/`, because Vercel deploys every file in `api/` as a function.
- Scanner file checks honour `ignore` globs from `repoghoul.config.json`.
