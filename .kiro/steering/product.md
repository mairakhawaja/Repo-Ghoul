# Product: Repo Ghoul

**Pitch:** Other coding pets check whether you showed up. Repo Ghoul checks whether your code is healthy and usable by everyone, and an AI vet can bring it back to life.

Repo Ghoul is a 1990s-style virtual pet (Mulch, a spore sprite) that lives in a code repository. Its health comes from the project's real health signals. Neglect turns it into a ghoul. Healing the project revives it.

## Audience
Student developers, hackathon teams, solo builders and small teams shipping JS/TS websites, including portfolio projects that quietly break.

## Principles
- Real signals only. The pet never shows health the project does not have.
- Every symptom is explained in plain language with a next step.
- The Vet (a Kiro agent) fixes the actual code. No overlay widgets.
- No external LLM calls from the app. All AI work happens in Kiro.
- Simple and focused. One clean page beats many features.

## Scope
- MVP: JS/TS scanner, pet engine, web page, CLI `status`, demo mode with break/heal.
- V1: Vet agent, hooks, own MCP server, accessibility organ, README badge.
- V2 / later: GitHub Action headless run, Kiro Power, lite GitHub URL scan, ESP32.
- Out: accounts, payments, multiplayer, mobile apps, accessibility overlay widgets.
