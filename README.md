# Repo Ghoul

**Demo video:** https://youtu.be/PC_BZm657GA?si=cEInFLp6UNDkOjCu

A 1990s-style virtual pet (Mulch, a spore sprite) that lives in your repository and reflects its real health: tests, dependencies, lint, TODOs, recency and accessibility. Neglect turns Mulch into a ghoul. Healing the project revives it. An AI Vet (a Kiro agent) diagnoses the symptoms and fixes the code.

Built for Kiroween 2026, category Resurrection.

## Try it in 1 minute (no setup)

1. Open https://repo-ghoul-web.vercel.app/.
2. Click **Break it**. Mulch shows the real scan of the demo project's broken commit and turns into a ghoul.
3. Click **Watch the Vet's visit** to replay the real Kiro session in which the Vet fixed that code and brought Mulch back.

## Run it locally

You need git, Node 24 and npm 11. `nvm use` switches to Node 24 from `.nvmrc`; without nvm, install Node 24 another way and skip that line.

```sh
git clone https://github.com/mairakhawaja/Repo-Ghoul.git
cd Repo-Ghoul
nvm use
npm install
npx tsc -b                    # build: the CLI and MCP server run from dist/
npm rebuild @repo-ghoul/cli   # link the repoghoul command, now that dist/ exists
npm test
npx repoghoul status
```

The `npm rebuild` line is needed once, because `npm install` skips the `repoghoul` command while `dist/` does not exist yet. `npx repoghoul status` scans Repo Ghoul itself (tests, lint, `npm outdated`, `npm audit`, TODO notes, last commit date, image alt text) in about 15 seconds, saves the pet's state in `.repoghoul/state.json` and prints Mulch's stats and symptoms.

### Demo project for the MCP server and the Vet

The MCP server, the hooks and the Vet watch `../repo-ghoul-demo`, a tiny shop whose history has a healthy, a broken and a healed commit. Clone it next to Repo Ghoul and switch to the broken commit, so the Vet has something to fix:

```sh
cd ..
git clone https://github.com/mairakhawaja/repo-ghoul-demo.git
cd repo-ghoul-demo
git switch -c vet-visit 5b63ee9                    # the "broken" commit (main is "healed")
npm install                                        # warns about 2 high-severity vulnerabilities, on purpose
node ../Repo-Ghoul/packages/cli/dist/bin.js scan   # Mulch turns into a ghoul
```

The two folders now sit side by side:

```
Repo-Ghoul/
repo-ghoul-demo/
```

Then, in Kiro:

1. Open the `Repo-Ghoul` folder itself as the workspace (not its parent folder), so Kiro finds `.kiro/` and the relative paths resolve.
2. `.kiro/settings/mcp.json` already registers the `repo-ghoul` MCP server for `../repo-ghoul-demo`. Check that it appears in Kiro's MCP panel, and restart Kiro if it does not.
3. In the Kiro IDE chat, type `/vet` and name a symptom, for example "Fix the failing tests". The Vet edits the demo's source, reruns its tests and the scan, and reports health before and after. It never commits, so review its changes with `git diff` in `repo-ghoul-demo`.

## How Kiro was used

[docs/kiro-journal.md](docs/kiro-journal.md) logs how each Kiro feature was used, what surprised us and what went wrong. In short:

- **Specs** (`.kiro/specs/`): `01-mvp-pet-core` and `02-vet-agent-and-mcp` set the requirements, design and build order, task by task.
- **Steering** (`.kiro/steering/`): six files for product, tech, structure, health rules, pet personality and accessibility. The health rules also define the property tests.
- **Custom agent:** the Vet (`.kiro/agents/vet.json`) fixes one symptom per run in the real code. It may run tests and scans, but not commit or push.
- **MCP:** Repo Ghoul's own server (`packages/mcp-server`) gives Kiro two read-only tools, `get_pet_status` and `list_symptoms`.
- **Hooks** (`.kiro/hooks/`): on each prompt, Kiro sees the pet's symptoms and opens its reply with a line from Mulch. When an agent turn ends, the demo project is rescanned. Saving a TypeScript file runs its related tests.
- **Skills:** Impeccable, animate and review-animations for design and motion review, and transitions.dev for one transition (see Credits).

## Kiro setup: MCP server and Vet

MCP server: `.kiro/settings/mcp.json` registers it. It points at the project to watch with `REPOGHOUL_ROOT` (default: the current directory):
```json
{
  "mcpServers": {
    "repo-ghoul": {
      "command": "node",
      "args": ["packages/mcp-server/dist/bin.js"],
      "env": { "REPOGHOUL_ROOT": "../repo-ghoul-demo" }
    }
  }
}
```
The server reads `.repoghoul/state.json` in that project, so run `repoghoul scan` there first. It offers two read-only tools, `get_pet_status` and `list_symptoms`. A Kiro restart may be needed after the build.

Vet: the agent is `.kiro/agents/vet.json` (prompt in `vet-prompt.md`).

Hooks live in `.kiro/hooks/`: `inject-symptoms-on-prompt`, `mulch-says-line-on-prompt` and `pet-reacts-on-agent-stop` (spec 02), plus `docs-on-task-complete` and `test-related-on-save`. The two spec 02 command hooks use the `../repo-ghoul-demo` path, so edit it for your own project.

## Credits

**Art.** The pixel-art scene (sky, trees, ground) and the firefly Vet were AI-generated with ChatGPT image generation, then resized and re-encoded for the web. Originals: `apps/web/assets/` (`sky.png`, `trees.png`, `ground.png`, `firefly-vet.png`; `vet.png` is an earlier Vet design, no longer used). Web copies: `apps/web/src/assets/scene/`. Mulch the mushroom is drawn in code as 24x24 pixel grids (`apps/web/src/features/pet/sprites/`).

**Transitions.** The health number's roll uses the number pop-in transition from [transitions.dev](https://transitions.dev) by Jakub Antalik, credited in `apps/web/src/number-pop-in.css`.

**Skills.** Design and motion work used these Agent Skills (see `docs/kiro-journal.md`):

- [Impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus (Apache 2.0), in `.kiro/skills/`. Design critique and detector.
- [animate and review-animations](https://github.com/emilkowalski/skills) by Emil Kowalski (MIT), in `.kiro/skills/`. Motion guidance.
- [transitions.dev](https://transitions.dev) by Jakub Antalik. The skill is installed at user level (`~/.kiro/skills/`) and is not republished in this repo, because its licence forbids republishing the library. We keep only the transition we use (number pop-in, in `apps/web/src/number-pop-in.css`) with the transitions.dev credit comment intact.

## Configuration

Repo Ghoul works with no configuration. To leave files out of the file-based checks (TODO notes and the image alt-text check), add `repoghoul.config.json` to the root of the project you scan:

```json
{
  "ignore": ["test/fixtures/**", "**/*.snap"]
}
```

- `ignore` is a list of glob patterns, matched against file paths relative to the project root. Use `**` to match at any depth.
- The default is an empty list, so nothing is ignored. Test files are scanned like any other file.
- This repo ignores only the one test file whose fixtures contain note markers on purpose (see `repoghoul.config.json`).

License: MIT
