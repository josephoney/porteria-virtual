import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5174,
    host: true,
    allowedHosts: true,
  },
  optimizeDeps: {
    /* MapLibre crea su worker con `new URL('./maplibre-gl-worker.mjs', import.meta.url)`;
       esbuild no puede seguir esa ruta al prebundlear, así que se sirve como ESM nativo. */
    exclude: ['maplibre-gl'],
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
