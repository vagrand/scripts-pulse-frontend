import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@scripts-pulse/core': resolve(__dirname, 'packages/core/src/index.ts'),
      '@scripts-pulse/vanilla': resolve(__dirname, 'packages/vanilla/src/index.ts'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['packages/*/test/**/*.test.ts'],
  },
});
