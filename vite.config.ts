import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // During local dev, forwards /api calls to the Functions host
      // started separately via `func start` in /api (see README-DEPLOY.md)
      '/api': 'http://localhost:7071',
    },
  },
});
