import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json';
import { defineConfig } from 'vitest/config';

// Relative base: works for the custom domain and for any sub-path.
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    vue(),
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
        navigateFallbackDenylist: [/\/stress-test\//, /\/(de\/)?(imprint|privacy|guide|weather-guide)\//],
      },
    }),
  ],
  // css.include: the design-system test reads src/theme.css as text
  test: { environment: 'jsdom', include: ['src/**/*.test.ts'], css: { include: [/theme\.css/] } },
});
