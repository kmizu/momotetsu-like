# Railway Game Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete a playable Japanese railway property board game.

**Architecture:** React/TypeScript UI over a deterministic pure game reducer. Static station graph, property and card catalog; persisted versioned state; CPU uses public legal actions.

**Tech Stack:** React, TypeScript, Vite, Vitest, Playwright.

**Spec:** ../specs/2026-11-12-railway-game-design.md

## Global Constraints

2–4 mixed human/CPU players, 1/3/5/10 years, real Japanese station names, exact dice movement, final March settlement, local save/resume. Code-native interactive SVG map; original SVG illustrations. No online services required for gameplay.

## Review Focus

Invalid/repeated actions must not consume cards or advance turns. Dead ends and long dice rolls must remain navigable. Arrival and poverty transfer order must be consistent. Saved states must validate references and phase invariants. CPU-only simulations must finish boundedly.

### Task 1: Rule engine and national station catalog

Files: src/game/{types,data,engine,ai,persistence}.ts and src/game/engine.test.ts.
Interface: createGame(config, seed), reduceGame(state, action), nextAIAction(state), legalMoves(state), totalAssets(state, player), deserializeGame(text).

- [x] Write behavioral tests for movement, financial operations, arrival, cards, yearly progression, CPU completion and saved-state validation; run to observe missing implementation.
- [x] Implement graph and catalogs, deterministic rules, CPU and storage validation.
- [x] Run tests and type checking; commit the completed engine.

### Task 2: Full playable interface

Files: src/App.tsx, src/components/{Board,Setup,TurnPanel,PlayerBar,GameDialogs}.tsx, src/App.css, src/index.css, src/components/Art.tsx.
Interface: components consume GameState and dispatch GameAction; UI-only camera and modal state remain separate.

- [x] Test setup/start and movement action UI.
- [x] Build styled setup, board, turn phases, cards/targets, property/shop controls, stats, rules and final ranking. Add autosave and guarded new game.
- [x] Verify responsive rendering, keyboard activation, CPU pause/advance, resume and all main interactions.

### Task 3: Release verification and handoff

Files: README.md, package scripts, browser tests.

- [x] Run full test suite, production build and browser tests on desktop and mobile.
- [x] Obtain independent code review and fix material findings.
- [x] Document exact rules, remaining limitations and run commands. Commit and open a reviewable PR on a feature branch.
