# Project status

Last updated: 2026-12-02 (spec 01 done, MVP live; spec 02 done: MCP server, Vet agent and three hooks built, task 11 cut; redesign steps 2 to 4 built and deployed: layout, motion, Vet replay; final check done, ready to record)

## Snapshot
- Hackathon: Kiroween 2026, category Resurrection. Deadline Fri 2026-12-04, 2:00 pm PT. Target submit: Dec 4 by 10:00 am PT (Dec 3 evening if possible).
- Live URL: https://repo-ghoul-web.vercel.app/ (API `/api/hello` verified logged out)
- Pet: **Mulch**, the Spore Sprite (pixel SVG, spooky-cute).
- Capacity: about 5 h/day. Build days left: Nov 29, Nov 30, Dec 1, Dec 2 (about 20 h). Dec 3 is video and write-up.
- Phase: spec 02 done (tasks 1-10 and 12; task 11 `rescan-on-save` cut because the Stop hook already rescans each turn); MCP server, Vet agent and the three spec 02 hooks are built and were run in Kiro; the Vet took the broken demo from health 16 to 90 in 4 runs. Earlier detail: spec 01 complete (task 9 closed: `test-related-on-save` fired in the new workspace); spec 02 requirements, design and tasks approved; spec 02 tasks 1-10 written (task 10: `pet-reacts-on-agent-stop` Stop command hook runs `scan --line` in the demo root, always exits 0, built and fired in Kiro: Stop trigger fires and rescans, but its stdout is not shown in chat (kept as a silent rescan; Mulch's line now comes from the new `mulch-says-line-on-prompt` UserPromptSubmit agent hook, fired 2026-12-01: reply opens with Mulch's line); task 9: `inject-symptoms-on-prompt` UserPromptSubmit command hook runs `packages/mcp-server/dist/symptoms-hook.js` (saved list_symptoms-style text, missing state is a one-line note, exit 0), written, tested and fired in Kiro (stdout reaches the agent); task 8: pure `reactionLine` in core and `scan --line`, table and property tests, mutation-checked; task 7: Vet run four times on the broken demo, health 16 -> 90, Dependencies rule added to the prompt; task 6: Vet agent `.kiro/agents/vet.json` and `vet-prompt.md` written, JSON validated, not yet run; task 5: `repo-ghoul-demo` on local branch `vet-demo-broken` at the broken commit, scan gives 16, ghoul; task 4: MCP server registered in `.kiro/settings/mcp.json` by hand, verified from the shell only; `packages/mcp-server` scaffold, state reader, `getPetStatus`/`listSymptoms` handlers, stdio server with spawned test). Next: record footage (storyboard shots 4-6). Decisions: no `feed` tool; `--line` and `--quick` approved; demo fixes on a local branch of `repo-ghoul-demo`, not pushed.

## Decisions and defaults (assumptions to veto)
| Topic | Decision |
|---|---|
| Stack | Node 24, Vite + React + TS, Vercel serverless (REST), Vitest, fast-check, axe-core via Playwright (local only), zod |
| Local Node | Machine currently has Node 22.19. Use `nvm install 24` or Volta; `.nvmrc` pins 24. Vercel project set to Node 24. |
| Hosted demo | Pre-loaded demo scenarios (healthy, broken, healed) with Break/Heal buttons. Labelled "demo mode". |
| Hosted tests | Read from CI status, never run. Local CLI runs tests for real. |
| Lite GitHub URL scan | Stretch only, after MVP and V1 are done. |
| Vet | Kiro agent, runs in Kiro IDE/CLI only. Site shows diagnosis and a "Fix with the Vet" handoff. |
| LLM | No external API keys. App makes no LLM calls. |
| Pet state | `.repoghoul/state.json` in the scanned repo; demo uses fixtures. |
| License | MIT. Repo `repo-ghoul`. |
| Languages scanned | JS/TS only. |
| Data store | None. Files and JSON fixtures. |
| API | REST. GraphQL adds cost with no benefit for 3 endpoints. |
| Structure | npm workspaces, feature-based within packages (see steering/structure.md). |
| Open risk | Scheduled work is tight. Cut order: lite URL scan, Action, Power, ESP32, badge animation, full axe organ. The full accessibility organ and badge are now stretch because Dec 3 is reserved and Dec 2 is for spec 02. |

## Documents
Steering (`.kiro/steering/`): product, tech, structure, pet-personality, health-rules, accessibility. Written.

Specs (`.kiro/specs/`), in build order:
1. `01-mvp-pet-core`: scanner, engine, CLI status, web page, demo mode, deploy.
2. `02-vet-agent-and-mcp`: Vet custom agent, Repo Ghoul MCP server, remaining hooks (outline written).
3. `03-accessibility-organ` (stretch): axe/Playwright check, Sight stat, more a11y fixes.
4. `04-readme-badge` (stretch): SVG badge.
5. `05-github-action-and-power` (stretch): headless CLI in Actions, Power packaging.

Hooks (`.kiro/hooks/`): created: `docs-on-task-complete`, `test-related-on-save`, `inject-symptoms-on-prompt` (built and fired), `pet-reacts-on-agent-stop` (fired, silent rescan), `mulch-says-line-on-prompt` (built and fired). Task 11 `rescan-on-save` cut (Stop hook already rescans each turn).

Other: `.kiro/settings/mcp.json` (one server, `repo-ghoul`, added by hand because Kiro blocks agent writes under `.kiro/settings/`; no browser or docs MCP entries); `.kiro/agents/vet.json` plus its prompt; `LICENSE` (MIT); `.nvmrc`; `README.md`.

Docs (`docs/`): `architecture.md` (written), `changelog.md`, `project-status.md` (this file), `kiro-journal.md`.

## Day-by-day plan
| Day | Goal | Done when |
|---|---|---|
| Sun Nov 29 | Scaffold monorepo, `core` types, pet engine with property tests (tasks 1-9). | `npm test` passes the invariants |
| Mon Nov 30 | Deploy "hello, Mulch" first. Scanner incl. thin image-alt check, CLI, demo repo, scenarios from real commits (tasks 10-19). | `repoghoul status` works; broken scenario is a ghoul |
| Tue Dec 1 | API, web page with sprites, Break/Heal/Reset, Playwright, production deploy (tasks 20-29). | **MVP live, judges can click Break/Heal** |
| Wed Dec 2 | Spec 02: MCP server, Vet agent fixing real problems, 3 more hooks (built; task 11 cut), rough footage (see its outline). Badge or axe only if ahead. | Storyboard shots 4-6 captured |
| Thu Dec 3 | No build work. Video edit and upload, write-up from the journal, Devpost text, blog post, social post, README polish. | Everything drafted |
| Fri Dec 4 | Final checks: public repo shows `.kiro/`, URL works logged out, video public. Submit by 10:00 am PT. | Submitted |

Daily rule: update `kiro-journal.md` and this file before stopping.

## Demo storyboard (under 3:00)
1. 0:00-0:20 Problem: projects rot quietly, inaccessible sites shut people out, reports get ignored. Origin line in one sentence.
2. 0:20-0:40 Healthy Mulch on the live site, all stats green, README badge.
3. 0:40-1:05 Break three things: failing test, outdated package, image with no alt text.
4. 1:05-1:30 Mulch gets sick, then turns into a ghoul. Page lists the reasons in plain language.
5. 1:30-2:15 In Kiro: prompt hook injects symptoms, the Vet diagnoses and fixes the test, the dependency and the alt text. Axe before/after.
6. 2:15-2:35 Mulch revives, badge updates, Sight stat turns green.
7. 2:35-3:00 How Kiro powered it: specs, steering, hooks, MCP, Vet agent. Real counts on screen. Closing pitch line.

## Judging criteria map
| Criterion | Evidence | Gap or risk |
|---|---|---|
| Impact | Real signals; accessibility angle; audience of students and portfolio sites. | No user evidence yet. Add 1-2 real repos scanned (e.g. own old projects) with results in write-up. |
| Technological implementation | Specs, 6 steering docs, 5 hooks, own MCP server, Vet agent, property tests. Numbers go in the write-up. | Must be real use, each tied to a problem. Journal must record it as it happens. |
| Design | Pixel art, plain-language reasons, own UI passes own a11y check. | Needs polish time on Dec 2. Keep one page. |
| Innovation | Pet reflects code and product health, not developer activity. Vet fixes the code. Agent sees the pet through MCP. | Differentiator must be said in the first 20 seconds of the video. |
| Presentation | Storyboard above; live URL with no setup. | Record on Dec 2 to leave a buffer. |
