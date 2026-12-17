import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const isCloudflarePages = process.env.CF_PAGES === '1' || process.env.WORKERS_CI === '1';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  define: {
    'import.meta.env.VITE_CF_PAGES': JSON.stringify(isCloudflarePages ? 'true' : 'false')
  },
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/materials': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
