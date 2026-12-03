# Repo Ghoul

A 1990s-style virtual pet (Mulch, a spore sprite) that lives in your repository and reflects its real health: tests, dependencies, lint, TODOs, recency and accessibility. Neglect turns Mulch into a ghoul. Healing the project revives it. An AI Vet (a Kiro agent) diagnoses the symptoms and fixes the code.

Built for Kiroween 2026, category Resurrection. Work in progress.

Live site: https://repo-ghoul-web.vercel.app/

## Requirements
Node 24 (`nvm use`), npm 11.

## Develop
```sh
npm install
npm test
```

## Kiro setup: MCP server and Vet

Build once (the MCP server and CLI run from `dist`):
```sh
npx tsc -b
```

MCP server: `.kiro/settings/mcp.json` registers it. Kiro blocks agent writes to that folder, so add the file by hand. It points at the project to watch with `REPOGHOUL_ROOT` (default: the current directory):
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

Vet: the agent is `.kiro/agents/vet.json` (prompt in `vet-prompt.md`). In the Kiro IDE chat, type `/vet`, then ask it to fix a named symptom.

Hooks live in `.kiro/hooks/`: `inject-symptoms-on-prompt`, `mulch-says-line-on-prompt` and `pet-reacts-on-agent-stop` (spec 02), plus `docs-on-task-complete` and `test-related-on-save`. The two spec 02 command hooks use the `../repo-ghoul-demo` path, so edit it for your own project.

## Credits

**Art.** The pixel-art scene (sky, trees, ground) and the firefly Vet were AI-generated with ChatGPT image generation, then resized and re-encoded for the web. Originals: `apps/web/assets/` (`sky.png`, `trees.png`, `ground.png`, `firefly-vet.png`; `vet.png` is an earlier Vet design, no longer used). Web copies: `apps/web/src/assets/scene/`. Mulch the mushroom is drawn in code as 24x24 pixel grids (`apps/web/src/features/pet/sprites/`).

**Transitions.** The health number's roll uses the number pop-in transition from [transitions.dev](https://transitions.dev) by Jakub Antalik, credited in `apps/web/src/number-pop-in.css`.

**Skills.** Design and motion work used these Agent Skills, installed in `.kiro/skills/` (see `docs/kiro-journal.md`):

- [Impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus (Apache 2.0). Design critique and detector.
- [animate and review-animations](https://github.com/emilkowalski/skills) by Emil Kowalski (MIT). Motion guidance.
- [transitions.dev](https://transitions.dev) by Jakub Antalik. The skill stays on the developer's disk and is git-ignored, because its licence forbids republishing the library. We keep only the transition we use (number pop-in, in `apps/web/src/number-pop-in.css`) with the transitions.dev credit comment intact.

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
