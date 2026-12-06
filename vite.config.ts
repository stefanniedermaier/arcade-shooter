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
        theme_color: '#1b1a45',
        background_color: '#0b0a14',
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
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // the share image is for crawlers only
        globIgnores: ['og-image.png'],
        // The stress test lives under /stress-test/ on the same site; keep it out of the app shell.
        navigateFallbackDenylist: [/\/stress-test\//, /\/(de\/)?(imprint|privacy)\//],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    coverage: { provider: 'v8', include: ['src/**/*.{ts,vue}'], reporter: ['text-summary', 'lcov'] },
  },
});
