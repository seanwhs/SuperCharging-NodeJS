/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import fs from 'node:fs';

// GitHub Pages project sites are served from /<repo-name>/; local dev and
// custom domains use '/'. Override with VITE_BASE at build time.
const base = process.env.VITE_BASE ?? '/';

const copy404ForPages = {
  name: 'copy-404-for-pages',
  closeBundle() {
    const distDir = path.resolve(process.cwd(), 'dist');
    const source = path.join(distDir, 'index.html');
    if (fs.existsSync(source)) {
      fs.copyFileSync(source, path.join(distDir, '404.html'));
    }
  },
};

export default defineConfig({
  base,
  plugins: [react(), copy404ForPages],
  resolve: {
    alias: { '@': path.resolve(process.cwd(), 'src') },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    include: ['tests/**/*.spec.{ts,tsx}'],
    css: false,
  },
});
