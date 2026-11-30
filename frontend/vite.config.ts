import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const rootDir = path.resolve(__dirname, '..');
  const env = loadEnv(mode, rootDir, '');

  const vitePort = Number(env.VITE_PORT || 5173);
  const backendTarget = env.VITE_BACKEND_TARGET || 'http://localhost:8000';
  const wsTarget = env.VITE_WS_TARGET || 'ws://localhost:8000';

  return {
    envDir: rootDir,
    plugins: [react()],
    server: {
      port: vitePort,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
        },
        '/ws': {
          target: wsTarget,
          ws: true,
        },
      },
    },
  };
});

