import { defineConfig } from 'vite';

// Two outputs: an ES module (core stays external) and a self-contained IIFE
// for a plain <script> tag that exposes the global `ScriptsPulse`.
export default defineConfig(({ mode }) => {
  if (mode === 'iife') {
    return {
      build: {
        emptyOutDir: false,
        lib: { entry: 'src/index.ts', formats: ['iife'], name: 'ScriptsPulse', fileName: () => 'scripts-pulse.global.js' },
        sourcemap: true,
        target: 'es2020',
      },
    };
  }
  return {
    build: {
      lib: { entry: 'src/index.ts', formats: ['es', 'cjs'], fileName: (f) => (f === 'es' ? 'index.js' : 'index.cjs') },
      sourcemap: true,
      target: 'es2020',
      rollupOptions: { external: ['@scripts-pulse/core'] },
    },
  };
});
