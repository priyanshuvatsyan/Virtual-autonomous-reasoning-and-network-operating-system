/**
 * vite.config.js — Vite build and dev-server configuration.
 * Loads PORT and BACKEND_PORT from env, runs the dev server on PORT, and
 * proxies /api requests to the local backend server on BACKEND_PORT.
 */
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.PORT || 3001);
  const backendPort = Number(env.BACKEND_PORT || 3000);

  return {
    plugins: [react()],
    server: {
      port,
      strictPort: true,
      proxy: { '/api': `http://127.0.0.1:${backendPort}` }
    }
  };
});
