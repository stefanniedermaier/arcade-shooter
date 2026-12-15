import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Lists the npm packages whose code the bundle contains, for scripts/licences.mjs (licence check, 2026-12-15): the
 * bundler drops their licence comments, so their notices go into licences.txt instead. The list file is deleted again.
 */
const bundledPackages: Plugin = {
  name: 'cumulo-bundled-packages',
  apply: 'build',
  generateBundle() {
    const names = new Set<string>();
    for (const id of this.getModuleIds()) {
      const path = id.split('?')[0].replace(/\\/g, '/');
      const at = path.lastIndexOf('/node_modules/');
      if (at < 0) continue;
      const rest = path.slice(at + '/node_modules/'.length).split('/');
      names.add(rest[0].startsWith('@') ? `${rest[0]}/${rest[1]}` : rest[0]);
    }
    this.emitFile({ type: 'asset', fileName: 'bundled-packages.json', source: JSON.stringify([...names].sort()) });
  },
};

// Relative base: works for the custom domain and for any sub-path.
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    vue(),
    bundledPackages,
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        lang: 'en',
        categories: ['games'],
        name: 'Cumulo – Clear Skies',
        short_name: 'Cumulo',
        description: 'A small cloud fights pollution with weather.',
        theme_color: '#f4efe3',
        background_color: '#f4efe3',
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        orientation: 'portrait',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'],
        // the share image is for crawlers only
        globIgnores: ['og-image.png'],
        // The stress test lives under /stress-test/ on the same site; keep it out of the app shell.
        // licences.txt is written after the bundle (scripts/licences.mjs): opened from the licence page it must come from the server
        navigateFallbackDenylist: [/\/stress-test\//, /\/(de\/)?(imprint|privacy|guide|weather-guide)\//, /\/licences\.txt$/],
      },
    }),
  ],
  // css.include: the design-system test reads src/theme.css as text
  test: { environment: 'jsdom', include: ['src/**/*.test.ts'], css: { include: [/theme\.css/] } },
});
