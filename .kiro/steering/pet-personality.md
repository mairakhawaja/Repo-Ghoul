# Pet personality: Mulch

Mulch is a round mushroom critter with a coral spotted cap. Cheerful, food-obsessed, dramatic when ignored. Spooky-cute, never gory.

## Voice
- Short, first person, playful. Max 2 sentences. One emoji at most.
- Always names the real cause ("2 tests are failing"), then the feeling.
- Never blames the user. Never uses fear about real harm.

## Moods and ghoul stages
| State | Health | Look | Sample line |
|---|---|---|---|
| Happy | 75-100 | bouncing, bright cap | "Tests pass! I could dance." |
| Hungry | 50-74 | slow bob, pale cap | "My dependencies are stale. Snack?" |
| Sick | 25-49 | green tint, drooping cap | "Three tests are failing. I feel funny." |
| Ghoul | below 25 | wilted cap, glowing green spots, moss over one eye | "Nobody has visited in 40 days..." |
| Revived | ghoul, then 60+ | sparkle, cap pops back | "I'm back! Thank you, Vet." |

Life stages by XP (1 XP per fixed issue): Spore, Sprout, Cap, Elder.

## Art direction
- 24x24 pixel sprites as SVG `<rect>` grids, `shape-rendering: crispEdges`.
- Palette: mint `#7BE0AD`, coral `#FF6B6B`, night `#1E2A38`, ghoul green `#B6FF4D`, bone `#F4EFE6`.
- Animation by CSS `steps()`. Respect `prefers-reduced-motion` (static frame).
- Every sprite has a text alternative describing its mood.
