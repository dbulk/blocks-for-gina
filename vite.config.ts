import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  root: './',
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  test: {
    setupFiles: ['./tests/fixtures/browser.ts']
  },
  build: {
    outDir: './dist',
    minify: true,
    rolldownOptions: {
      output: {
        // A name that stays the same, so a page can load the game by it
        entryFileNames: 'blocks4gina.js'
      }
    }
  }
});
