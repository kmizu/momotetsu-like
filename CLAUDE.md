# Project guidance

This repository is a React 19 / TypeScript / Vite railway property board game.

- `npm ci` installs locked dependencies.
- `npm start` runs the local development server.
- `npm test` runs Vitest tests, including bounded seeded CPU simulations.
- `npm run build` performs strict TypeScript checking and builds `dist/`.
- `npx playwright install chromium` then `npm run test:e2e` runs browser checks.
- Set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome; screenshots default to a sibling `qa-output/`, overridden with `SCREENSHOT_DIR`.

Keep rule changes in the pure `src/game/engine.ts` reducer and update the in-game rulebook and behavioral tests. CPU must use the same legal actions as human players. Randomness belongs in seeded game state; do not call Math.random from reducer code. Validate persisted state before use. Game art must stay vector/SVG, per the user's explicit direction. Keep real Japanese station names; rail connections are a condensed game network.
