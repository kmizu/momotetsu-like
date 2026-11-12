# Verification record

- Replaced the old movement-only implementation, including its stale CRA starter test, with a complete game. The old entry points and unused Leaflet assets were removed; the Git history preserves them.
- Rule engine tests were written before implementation and failed on missing modules, then passed after implementation. UI tests followed the same red/green sequence.
- `npm test`: 19 tests passed, including 50 seeded four-CPU matches of one or three years. Every simulated intermediate state was validated by the save reader.
- `npm run build`: strict TypeScript checking and production build passed. Approximate production JavaScript size: 286 kB (96 kB gzip).
- `npm run test:e2e` with `PLAYWRIGHT_CHANNEL=chrome`: six tests passed. Setup, exact movement, sabotage/rest duration, purchase, save/resume, final settlement, CPU completion and 390px responsive layout were exercised. No application page errors were observed in the instrumented scenarios.
- Screenshots inspected with the image viewer at desktop 1536×1024 and mobile 390×844. The initial concept was also inspected. Intentional vector adaptations and the comparison ledger are in `docs/design/visual-system.md`.
- Browser skill was unavailable in this session. Playwright used locally installed Chrome. An oversized nested SVG train was detected by screenshot inspection; a regression assertion was observed failing before the drawing-group fix, then passing.
- Independent read-only code review found no Critical or Important findings. The reviewer also ran ten four-CPU ten-year matches (seeds 101–110), totaling 27,908 reducer actions, all completed without stalls or invalid intermediate saves.
- `npm audit --audit-level=moderate`: 0 vulnerabilities after upgrading/fixing development dependencies.
- Untested environments: Firefox, Safari, actual touch hardware, multiple devices. Multiplayer is same-device hotseat; no network multiplayer. Numeric balance and the compressed network are original rules, documented in the game.
- All production artwork is vector/SVG per the user's follow-up. `concept.png` is design documentation only and is not included in the production bundle.

## Landscape revision verification

The user's correction requested a much closer view with scenery on Japan itself. The board now opens at 3.8× on desktop and 6.2× on mobile. It follows the active train, supports free panning, and offers a national overview inset. The islands contain reusable SVG woods, fields, towns, hills, mountain chains, regional landmarks and coastal scenery. This supersedes the initial overview-and-corner-illustration treatment.

- `npm test`: 23 tests passed, including four camera geometry tests and the prior engine/UI suite.
- `npm run build`: TypeScript and production build passed (JavaScript approximately 302 kB / 101 kB gzip).
- Playwright Chrome: seven scenarios passed, including default enlargement, overview/follow controls and real movement from Kofu to Matsumoto with the train kept in view. CPU full match still completes.
- Screenshots inspected at 1536×1024 and 390×844: Kanto, Kansai and Hokkaido scenes, plus mobile nameplates and map controls. No app page errors or horizontal mobile overflow observed. Browser skill remained unavailable; used the installed Playwright workflow.
- Read-only review found one material issue: a wide-screen overview cropped southern Japan. A new test was observed failing with height 500 instead of 720, then passing after the full-world overview fix. Browser verification confirmed Kagoshima is inside the view.
- Scenery is generated deterministically once and memoized by season. No game rules, saved-state version, network services or runtime dependencies changed.
