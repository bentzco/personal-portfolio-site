import { build, defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Bundles src/early.ts into one small inline script at the top of the page. */
function earlyScript(): Plugin {
  return {
    name: 'early-script',
    async transformIndexHtml() {
      const out = await build({
        configFile: false,
        logLevel: 'error',
        build: {
          write: false,
          target: 'es2022',
          lib: { entry: 'src/early.ts', formats: ['iife'], name: 'early' },
        },
      });
      const bundle = Array.isArray(out) ? out[0] : out;
      const chunk = bundle && 'output' in bundle ? bundle.output[0] : undefined;
      if (chunk?.type !== 'chunk') throw new Error('src/early.ts did not build');
      return [{ tag: 'script', children: chunk.code, injectTo: 'head' }];
    },
  };
}

// Relative base so the build works on any static host or sub-path (GitHub Pages, Cloudflare Pages, a preview).
export default defineConfig({
  base: './',
  plugins: [react(), earlyScript()],
  build: { target: 'es2022', sourcemap: true },
  server: { port: 5173 },
});
