import { defineConfig } from 'vite';

export default defineConfig({
  // Adjust `base` when deploying to a GitHub Pages sub-path, e.g. '/final-bid/'.
  base: '/',
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
