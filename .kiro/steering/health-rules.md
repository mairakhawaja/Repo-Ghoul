# Health rules

Each signal becomes a 0-100 stat (100 is best). Overall health is a weighted average. Same inputs always give the same output.

| Stat | Signal | Score |
|---|---|---|
| Heart | tests | CI/local pass = 100; else 100 - 100*failed/total; no tests = 40; unknown = 50 |
| Diet | dependencies | 100 - 4 per outdated - 10 moderate vuln - 20 high - 30 critical (floor 0) |
| Hygiene | lint | 100 - 5 per error - 1 per warning (floor 0) |
| Weight | TODO/FIXME/HACK count | 100 - 4 per item (floor 0) |
| Energy | days since last commit | 100 up to 3 days, linear to 0 at 60 days |
| Sight | accessibility | 100 - 15 critical - 10 serious - 5 moderate - 2 minor (floor 0); not scanned = absent |

MVP Sight signal: a static scan of HTML/JSX/TSX files counts each `<img>` with no `alt` attribute as one critical issue (`alt=""` is valid and not counted). Spec 03 replaces this with axe-core results; the formula stays the same.

## Weights
tests 0.30, deps 0.20, lint 0.15, todos 0.10, recency 0.10, a11y 0.15. If a signal is absent, renormalize the rest.

## Mood and ghoul
- Health 75+ happy, 50-74 hungry, 25-49 sick, below 25 ghoul.
- Enter ghoul below 25. Leave only at 60+ (hysteresis), which triggers "revived".
- XP: +1 per issue fixed between scans (per signal, only when both scans have it). Stages at 0, 10, 30, 80 XP.

## Nothing to check
If every signal is unknown, no health, mood or stage is computed. The pet shows a "couldn't check" state with the reasons, and saved state is not overwritten.

## Invariants (property-tested)
1. Every stat and overall health is an integer in 0-100.
2. Improving any single signal never lowers overall health.
3. Same signals, prior state and time give the same output.
