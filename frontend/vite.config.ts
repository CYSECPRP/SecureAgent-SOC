import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const DASHBOARD_TABS = ['alerts', 'investigation', 'rules', 'topology', 'ledger'];

// GitHub Pages serves /dashboard from dashboard.html with a 200 status, so every dashboard view gets a copy of
// index.html; any other unknown path gets 404.html, which still boots the app (deep links such as incident pages).
const spaPages = (): Plugin => ({
  name: 'spa-pages',
  apply: 'build',
  writeBundle(options) {
    const outDir = options.dir ?? path.resolve(import.meta.dirname, 'dist');
    const index = path.join(outDir, 'index.html');
    const copies = [
      '404.html',
      'dashboard.html',
      'dashboard/index.html',
      ...DASHBOARD_TABS.map((tab) => `dashboard/${tab}.html`),
    ];
    for (const copy of copies) {
      const target = path.join(outDir, copy);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(index, target);
    }
  },
});

// The app renders text before CSS-discovered fonts arrive; preloading them stops the hero shifting when they swap in.
const PRELOADED_FONTS = ['geist', 'geist-mono'];

const preloadFonts = (base: string): Plugin => ({
  name: 'preload-fonts',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (_html, { bundle }) =>
      PRELOADED_FONTS.map((family) => {
        const pattern = new RegExp(`^assets/${family}-latin-wght-normal-[\\w-]+\\.woff2$`);
        const font = Object.keys(bundle ?? {}).find((file) => pattern.test(file));
        if (!font) throw new Error(`No latin woff2 file for ${family}`);
        return {
          tag: 'link',
          attrs: { rel: 'preload', href: `${base}${font}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head' as const,
        };
      }),
  },
});

export default defineConfig(({ mode }) => {
  const rootDir = path.resolve(import.meta.dirname, '..');
  const env = loadEnv(mode, rootDir, '');
  // "/" for a server or Codespaces, "/SecureAgent-SOC/" for GitHub Pages (set by the workflow).
  const base = env.VITE_BASE || '/';

  const vitePort = Number(env.VITE_PORT || 5173);
  const backendTarget = env.VITE_BACKEND_TARGET || 'http://localhost:8000';
  const wsTarget = env.VITE_WS_TARGET || 'ws://localhost:8000';

  return {
    base,
    envDir: rootDir,
    plugins: [react(), preloadFonts(base), spaPages()],
    build: {
      // Fonts stay separate files so they can be preloaded.
      assetsInlineLimit: (filePath: string) => (/\.(woff2?|ttf|otf)$/i.test(filePath) ? false : undefined),
      // The three.js scene (~560 kB) is its own chunk, loaded only when a WebGL visual mounts.
      chunkSizeWarningLimit: 600,
    },
    server: {
      port: vitePort,
      host: '0.0.0.0',
      // Codespaces forwards the dev server through *.app.github.dev.
      allowedHosts: ['.app.github.dev'],
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          ws: true,
        },
        '/ws': {
          target: wsTarget,
          ws: true,
        },
      },
    },
  };
});
