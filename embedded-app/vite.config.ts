import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The bundle is copied into website/public/app/ and served under the portal's
// base path, so every asset reference must stay relative.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: '../website/public/app',
    emptyOutDir: true,
  },
});
