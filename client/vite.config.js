import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { output: { manualChunks: {
    charts: ['apexcharts', 'react-apexcharts'],
    maps: ['@react-google-maps/api'],
  } } } },
});
