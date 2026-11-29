# Structure

Feature-based inside packages, layered only at the package level.

```
.kiro/            steering, specs, hooks, agents, settings (never gitignored)
docs/             architecture.md, changelog.md, project-status.md, kiro-journal.md
packages/
  core/           types + pet engine (pure) + property tests
  scanner/        signal collectors (tests, deps, lint, todos, recency, a11y)
  cli/            `repoghoul` command (status, scan)
  mcp-server/     Repo Ghoul MCP server (get_pet_status, list_symptoms, feed)
  badge/          SVG badge renderer
apps/web/         Vite + React app and Vercel `api/` functions
fixtures/         demo scenarios (healthy, broken, healed) as JSON + demo repo
```

- `core` imports nothing from other packages. Everyone else may import `core`.
- Pet state is stored in `.repoghoul/state.json` at the scanned repo root (gitignored there).
- Docs are updated whenever a spec task completes (see hooks).
