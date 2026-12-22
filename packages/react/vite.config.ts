import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: { entry: 'src/index.ts', formats: ['es', 'cjs'], fileName: (f) => (f === 'es' ? 'index.js' : 'index.cjs') },
    sourcemap: true,
    target: 'es2020',
    rollupOptions: { external: ['react', 'react/jsx-runtime', '@scripts-pulse/core', '@scripts-pulse/vanilla'] },
  },
});
