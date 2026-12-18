import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const staticAssets = [
  './manifest.webmanifest',
  './vampyr-mark.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

function offlineServiceWorker() {
  return {
    name: 'vampyr-offline-service-worker',
    generateBundle(_options, bundle) {
      const builtAssets = Object.keys(bundle)
        .filter((fileName) => fileName !== 'sw.js' && !fileName.endsWith('.map'))
        .map((fileName) => `./${fileName}`);
      const precacheUrls = [...new Set(['./', './index.html', ...builtAssets, ...staticAssets])];
      const cacheVersion = new Date().toISOString().replace(/[:.]/g, '-');
      const serviceWorker = readFileSync(new URL('./src/service-worker.js', import.meta.url), 'utf8')
        .replace('__PRECACHE_URLS__', JSON.stringify(precacheUrls))
        .replace('__CACHE_VERSION__', cacheVersion);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: serviceWorker });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), offlineServiceWorker()],
  build: {
    target: 'es2020',
    sourcemap: false,
  },
});
