# Design — Deployment

## Stack

- Vite 5 with vanilla JS (no framework).
- Tests: `node --test` (Node's built-in runner) for pure modules (scoring, generator, RNG, line math) — no DOM needed for those, keeping the test dependency surface at zero. If DOM-dependent tests become necessary, use Playwright as a separate job (deferred).

## Vite config

`vite.config.js` with `base: '/'` adjusted to `/<repo-name>/` if the Pages site is not user-root. (Decide at deploy time based on actual repo name.)

## Workflow

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
  deploy:
    needs: build
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

## .kiro folder inclusion

`.gitignore` excludes only `node_modules/`, `dist/`, and `.working/` (the local skills staging area). `.kiro/` is never ignored.

## DEVLOG.md

Each delivery step adds one dated entry: what was done, which Kiro features (specs, steering, hooks) and which skills were used.
