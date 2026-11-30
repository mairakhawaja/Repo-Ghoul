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
