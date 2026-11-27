import { defineConfig } from 'vite';

// On GitHub Pages the site lives at /<repo-name>/.
// GITHUB_REPOSITORY is set automatically in Actions (e.g. "ambik/final-bid").
// Locally it is undefined, so we fall back to '/' for `npm run dev` / `npm run preview`.
const repoName = process.env.GITHUB_REPOSITORY
  ? '/' + process.env.GITHUB_REPOSITORY.split('/')[1] + '/'
  : '/';

export default defineConfig({
  base: repoName,
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
