# Tech Context

## Stack
- **Language**: TypeScript 5.9 (`tsconfig.json` at root, per-package `tsconfig.json` extending `packages/tsconfig.base.json`).
- **UI**: React 19 (`react` / `react-dom` 19.0.0).
- **State**: [Jotai](https://jotai.org/) atoms (`jotai` 2.11) via a scoped editor store (`editor-jotai.ts`), plus a class-component `App` holding canonical `appState`. See `systemPatterns.md`.
- **Build/dev**: [Vite](https://vitejs.dev/) 5 (`@vitejs/plugin-react`, `vite-plugin-svgr`, `vite-plugin-pwa`, `vite-plugin-ejs`, `vite-plugin-checker`). The library builds to ESM via per-package `build:esm` scripts.
- **Rendering**: HTML5 Canvas 2D + **roughjs** for the hand-drawn look (used in `packages/element/src/{shape,renderElement,bounds,collision}.ts`).
- **Tests**: [Vitest](https://vitest.dev/) 3 (`vitest.config.mts`, jsdom env, `vitest-canvas-mock`, `setupTests.ts`). RTL-style component tests live in `packages/excalidraw/tests/` and `*.test.ts(x)` files.
- **Lint/format**: ESLint (`.eslintrc.json`, `@excalidraw/eslint-config`) + Prettier (`@excalidraw/prettier-config`). Husky + lint-staged on commit (`.husky/`, `.lintstagedrc.js`).
- **Collab/persistence (app only)**: `socket.io-client`, `firebase`, `idb-keyval`, `@sentry/browser`.
- **Runtime**: Node **≥ 18**. Package manager: **Yarn 1.22.22** (classic; workspaces). Do **not** use npm/pnpm — there is a `yarn.lock` and Yarn-1 workspace resolution.

## Yarn commands (run from repo root)
| Command | What it does |
|---|---|
| `yarn` / `yarn install` | Install all workspace deps |
| `yarn start` | Dev server for the app (`excalidraw-app`, Vite). Default port 3000; override with `vite --port <n>` |
| `yarn build` | Production build of the app (`build:app` + `build:version`) |
| `yarn build:preview` | Build then `vite preview` on port 5000 |
| `yarn build:packages` | Build all libraries' ESM in dependency order (common → fractional-indexing → math → element → excalidraw) |
| `yarn start:example` | Build packages and run the `examples/with-script-in-browser` demo |
| `yarn test` / `yarn test:app` | Run Vitest |
| `yarn test:coverage` | Vitest with V8 coverage |
| `yarn test:all` | typecheck + eslint + prettier-check + tests (CI gate) |
| `yarn test:typecheck` | `tsc` only |
| `yarn test:code` | ESLint (`--max-warnings=0`) |
| `yarn test:other` | Prettier `--list-different` |
| `yarn fix` | Auto-fix: `fix:other` (prettier --write) + `fix:code` (eslint --fix) |
| `yarn rm:build` / `yarn rm:node_modules` / `yarn clean-install` | Cleanup helpers |

Scripts delegate into a workspace with `yarn --cwd ./<workspace> <script>` (see root `package.json` `scripts`).

## Workspaces / `packages/`
Declared workspaces (`package.json`): `excalidraw-app`, `packages/*`, `examples/*`.

| Path | Published name | Role |
|---|---|---|
| `excalidraw-app/` | `excalidraw-app` (private) | The deployable web app: collaboration, sharing, persistence, PWA — a shell around the editor library |
| `packages/excalidraw/` | `@excalidraw/excalidraw` `0.18.0` | The embeddable React `<Excalidraw />` editor. Hosts `App.tsx`, `actions/`, `renderer/`, `scene/`, `components/`, `appState.ts`, `types.ts` |
| `packages/element/` | `@excalidraw/element` `0.18.0` | Element model & geometry: `types.ts`, `newElement`, `mutateElement`, `Scene.ts`, bounds/collision, binding, resize, linear-element editor, z-index, fractional indexing helpers |
| `packages/common/` | `@excalidraw/common` `0.18.0` | Shared constants, colors, fonts, utils used across packages |
| `packages/math/` | `@excalidraw/math` `0.18.0` | Math/geometry primitives (points, vectors, curves, angles — branded types like `Radians`) |
| `packages/fractional-indexing/` | `@excalidraw/fractional-indexing` `3.3.0` | Fractional index generation for deterministic ordering in collaboration/undo |
| `packages/utils/` | `@excalidraw/utils` `0.1.2` | Standalone utility exports (e.g. export-to-canvas helpers) |
| `examples/*` | — | Integration examples (e.g. `with-script-in-browser`, `with-nextjs`) |

Dependency direction: `math` / `common` / `fractional-indexing` are leaves; `element` builds on them; `excalidraw` builds on `element`; `excalidraw-app` and `examples` consume `excalidraw`.

## Config files of note
- `.env.development`, `.env.production` — `VITE_*` flags (Sentry, tracking, backend URLs).
- `Dockerfile` / `docker-compose.yml` — containerized serve (typically port 5000).
- `vercel.json` — deployment config. `firebase-project/` — collab backend config.
