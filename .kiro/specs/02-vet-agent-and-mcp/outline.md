# Outline: 02 Vet agent, MCP server and remaining hooks

Status: outline only. Start the moment the MVP deploys (Dec 1 evening or Dec 2 morning). Turn this into requirements.md, design.md and tasks.md in about 30 minutes, then build.

## Goal
Show the full loop on camera: the agent sees the pet's symptoms through MCP, the Vet fixes the real code, and a rescan revives Mulch.

## Parts
1. **Repo Ghoul MCP server** (`packages/mcp-server`, stdio, `@modelcontextprotocol/sdk`)
   - `get_pet_status`: returns the saved pet state (mood, stage, health, stats, unknown signals).
   - `list_symptoms`: returns symptoms (signal, severity, reason, next step), worst first.
   - Both read `.repoghoul/state.json` from the project root (env `REPOGHOUL_ROOT`, default cwd). Read-only. Missing or invalid file returns a clear error text, not a crash. If the saved state is `unchecked`, say so.
   - Registered in `.kiro/settings/mcp.json`.
2. **Vet custom agent** (`.kiro/agents/vet.json` and a prompt file)
   - Allowed tools: the two MCP tools, file read/write, shell for `npm`, `repoghoul scan`, `git diff`.
   - Workflow in the prompt: read status, list symptoms, pick the worst, fix the source code, run the tests, rescan, report before/after health. One fix at a time, small diffs, never delete tests to make them pass, never edit lockfiles by hand.
   - Fixes shown in the demo: a failing test, an outdated package, images without alt text (the Vet writes descriptions by reading the image or its context).
3. **Remaining hooks** (`.kiro/hooks/`; `docs-on-task-complete` and `test-related-on-save` already exist)
   - `inject-symptoms-on-prompt` (UserPromptSubmit): command that runs `repoghoul status --no-scan --json` and prints the symptoms as context. Command hooks forward stdout for this trigger.
   - `pet-reacts-on-agent-stop` (Stop): command that rescans and prints Mulch's one-line reaction.
   - `rescan-on-save` (PostFileSave): quick rescan (recency, todos, thin image check only; no test run).

## Out of scope
Full axe-core organ, README badge, GitHub Action, Power, lite URL scan. These stay stretch (see cut order).

## Prerequisites
- Spec 01 CLI `scan --json` and `status --no-scan --json` working.
- Local clone of `repo-ghoul-demo` at the broken commit, in a sibling folder, so the Vet has a real project to fix.
- Hooks created this session become active on the next session start.

## Dec 2 schedule (about 5 hours)
| Time | Work | Done when |
|---|---|---|
| 0:00-0:30 | Write requirements, design, tasks for spec 02 from this outline | Approved |
| 0:30-1:30 | MCP server with 2 tools, a test against a fixture state, entry in `mcp.json` | Kiro lists both tools and returns real data |
| 1:30-3:00 | Vet agent file and prompt; run it on the broken demo repo; tune the prompt | One full fix with rescan shows health going up |
| 3:00-3:45 | Three hooks; check each fires | Journal has what fired and what did not |
| 3:45-4:45 | Record rough footage: prompt hook, Vet fixing 3 problems, Mulch reviving | Storyboard shots 4-6 captured |
| 4:45-5:00 | Journal and status check | Hook updated docs |

If the schedule slips: drop `rescan-on-save` first, then the second and third Vet fix demos (keep the failing test and the alt text). If it goes faster: add the static README badge (SVG from saved state) before any axe work.

## Dec 3 (reserved, no build work)
Video edit and upload, Kiro write-up from the journal, Devpost text, blog post, social post, README polish, license and `.kiro/` visibility check.

## Dec 4
Final checks and submit by 10:00 am PT.

## Risks
- The agent hook trigger names and stdin fields were new to me this session. Test each hook once before relying on it in the video.
- The Vet may over-fix. Keep the prompt strict and review diffs on camera.
- Image descriptions need the Vet to see the image. If it cannot read image files, it will write alt text from filenames and surrounding text; check quality before recording.
