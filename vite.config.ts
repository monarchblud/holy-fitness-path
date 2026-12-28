import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Injects the exact list of emitted same-origin build files into dist/sw.js
 * so Daily Path can serve its core shell offline after the first load.
 */
function offlinePrecachePlugin(): Plugin {
  return {
    name: 'daily-path-offline-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(distDir) || !fs.existsSync(swPath)) return;

      const assets: string[] = ['./', './index.html', './manifest.webmanifest', './icon.svg'];
      const walk = (dir: string, prefix = '') => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            walk(path.join(dir, entry.name), rel);
          } else if (
            entry.name !== 'sw.js' &&
            !entry.name.endsWith('.map') &&
            !assets.includes(`./${rel}`)
          ) {
            assets.push(`./${rel}`);
          }
        }
      };
      walk(distDir);

      const cacheVersion = `daily-path-shell-${Date.now().toString(36)}`;
      const template = fs.readFileSync(swPath, 'utf8');
      const injected = template
        .replace('__DAILY_PATH_CACHE_NAME__', cacheVersion)
        .replace('__DAILY_PATH_PRECACHE_URLS__', JSON.stringify(assets));
      fs.writeFileSync(swPath, injected, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), offlinePrecachePlugin()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  preview: {
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
    css: false,
  },
});
