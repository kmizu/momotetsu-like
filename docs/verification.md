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
