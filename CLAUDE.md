# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a React TypeScript application created with Create React App, named "momotetsu-like". The project appears to be inspired by Momotaro Dentetsu (桃太郎電鉄), a popular Japanese board game series.

## Development Commands

```bash
# Install dependencies
npm install

# Start development server (runs on http://localhost:3000)
npm start

# Run tests in interactive watch mode
npm test

# Build for production (outputs to build/ directory)
npm run build
```

## Architecture and Structure

### Tech Stack
- React 19.1.0 with TypeScript
- Create React App 5.0.1 (not ejected)
- Testing: Jest with React Testing Library
- TypeScript with strict mode enabled

### Key Configuration
- TypeScript configuration: `tsconfig.json` with strict type checking
- ESLint extends `react-app` and `react-app/jest` configurations
- Source code is located in the `src/` directory

### Testing
- Test files follow the pattern `*.test.tsx` or `*.test.ts`
- Tests use React Testing Library for component testing
- Run a specific test file: `npm test -- App.test.tsx`
- Run tests with coverage: `npm test -- --coverage`