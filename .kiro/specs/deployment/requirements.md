# Requirements — Deployment

## 1. Build

- **REQ-DEPLOY-1:** The project **shall** build to a static bundle using Vite (`npm run build`), outputting to `dist/`.
- **REQ-DEPLOY-2:** The build **shall** include all assets (CPI data JSON, fonts via CSS, any audio files) so the site works fully offline after one load.

## 2. GitHub Actions

- **REQ-DEPLOY-3:** A workflow at `.github/workflows/deploy.yml` **shall** trigger on push to `main`.
- **REQ-DEPLOY-4:** The workflow **shall** install dependencies, run unit tests, build the project, and deploy to GitHub Pages.
- **REQ-DEPLOY-5:** If unit tests fail, deployment **shall** be blocked.
- **REQ-DEPLOY-6:** The workflow **shall** request `permissions: pages: write, id-token: write` and use the official `actions/deploy-pages` action.

## 3. .kiro folder

- **REQ-KIRO-1:** The `.kiro/` folder **shall** be committed to the repository and **shall not** appear in `.gitignore`.
- **REQ-KIRO-2:** `DEVLOG.md` at the repo root **shall** be kept current, logging which Kiro features and skills were applied to each step.

## Acceptance criteria

- AC1: `npm run build` succeeds from a clean install with no errors.
- AC2: `npm test` passes before the build step in CI.
- AC3: The deployed GitHub Pages URL serves `index.html` with correct asset paths.
- AC4: `.kiro/` is visible in the repo (not gitignored).
