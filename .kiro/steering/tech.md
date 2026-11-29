# Tech

## Stack
- Node 24 (`.nvmrc`, `engines`), TypeScript strict, ESM, npm workspaces.
- Web: Vite + React + TypeScript. Plain CSS (no UI framework). Pet art is SVG pixel sprites with CSS animation.
- API: REST via Vercel serverless functions, JSON only.
- Tests: Vitest; fast-check for property tests on the pet engine.
- Accessibility check (local only): axe-core through Playwright.
- Lint/format: ESLint + Prettier.

## Rules
- The engine is pure: no I/O, no clock, no randomness. Time and prior state are inputs.
- Scanner modules do all I/O and return the `Signals` type from `packages/core`.
- The hosted site never runs repo code. It reads CI status and precomputed JSON.
- Secrets in env vars only. Never in code, logs or JSON snapshots.
- Validate input at API boundaries with a schema (zod).
- Logging: one-line JSON, `{ "ts", "level", "scope", "msg", ...fields }`, to stderr.
- Errors: scanners return `{ ok:false, reason }` for a failed signal; one failure never aborts the scan.

## Naming
- Files `kebab-case.ts`; React components `PascalCase.tsx`; types `PascalCase`; functions `camelCase`; constants `UPPER_SNAKE`.
- Tests sit next to code as `*.test.ts`.
- Specs are `NN-name` in build order.
