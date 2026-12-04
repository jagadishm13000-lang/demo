import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Preserves single-file standalone index.html (with importmap) in dist/
      {
        name: 'preserve-standalone-index',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const standaloneHtml = path.resolve(__dirname, 'index.html');
          if (fs.existsSync(distDir) && fs.existsSync(standaloneHtml)) {
            fs.copyFileSync(standaloneHtml, path.join(distDir, 'index.html'));
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        external: ['three', /^three\/addons\/.*/],
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
