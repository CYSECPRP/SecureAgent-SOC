import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages answers unknown paths with 404.html. A copy of index.html lets deep links
// such as /SecureAgent-SOC/dashboard/alerts open the app instead of an error page.
const spaFallback = (): Plugin => ({
  name: 'spa-404-fallback',
  apply: 'build',
  writeBundle(options) {
    const outDir = options.dir ?? path.resolve(__dirname, 'dist');
    fs.copyFileSync(path.join(outDir, 'index.html'), path.join(outDir, '404.html'));
  },
});

export default defineConfig(({ mode }) => {
  const rootDir = path.resolve(__dirname, '..');
  const env = loadEnv(mode, rootDir, '');

  const vitePort = Number(env.VITE_PORT || 5173);
  const backendTarget = env.VITE_BACKEND_TARGET || 'http://localhost:8000';
  const wsTarget = env.VITE_WS_TARGET || 'ws://localhost:8000';

  return {
    // "/" for a server or Codespaces, "/SecureAgent-SOC/" for GitHub Pages (set by the workflow).
    base: env.VITE_BASE || '/',
    envDir: rootDir,
    plugins: [react(), spaFallback()],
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
