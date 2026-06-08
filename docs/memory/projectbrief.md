# Project Brief

## What this is
**Excalidraw** — an open-source, hand-drawn-style virtual whiteboard for sketching diagrams. Drawings are rendered with a "rough", sketchy aesthetic (via roughjs) on HTML canvas. It supports real-time collaboration, local-first persistence, and exporting to PNG/SVG/clipboard.

This repository is the **`excalidraw-monorepo`** (`package.json` → `"name": "excalidraw-monorepo"`, version line `0.18.0` for the core packages), a Yarn 1 workspaces monorepo containing both the deployable web app and the publishable editor libraries.

## Two faces of the repo
- **The app** (`excalidraw-app/`) — the full product you run and deploy (excalidraw.com): collaboration, sharing links, localStorage/Firebase persistence, PWA. This is what `yarn start` launches.
- **The library** (`packages/excalidraw/`, published as `@excalidraw/excalidraw`) — the embeddable React `<Excalidraw />` editor that third parties install into their own apps. The app is essentially a thin shell around this library.

## Goals & constraints
- **Local-first**: a scene must work fully offline; the canvas is the source of truth, persisted to `localStorage` and re-hydrated on load.
- **Collaboration-ready**: every element carries reconciliation metadata (`version`, `versionNonce`, fractional `index`) so concurrent edits merge deterministically without a central lock.
- **Embeddable**: the editor is a self-contained, prop-driven React component; app-only concerns (auth, sharing, server sync) stay out of `packages/`.
- **Deterministic rendering**: shape generation is seeded so a given element always renders the same sketchy shape across reloads and machines.

## Related docs in this memory bank
- `techContext.md` — stack, yarn commands, package layout.
- `systemPatterns.md` — canvas rendering, element system, action system, appState.

## Other in-repo docs
- `docs/walkthrough.md`, `docs/technical/` — longer-form technical notes.
- `packages/excalidraw/CHANGELOG.md` — library changelog.
