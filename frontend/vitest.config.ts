import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Prevent unit tests from loading local developer .env keys
  envDir: './src/test',
  esbuild: {
    jsx: 'automatic',
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
