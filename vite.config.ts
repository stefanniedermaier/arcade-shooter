import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// Relative base: works for the custom domain and for any sub-path.
export default defineConfig({
  base: './',
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Cumulo',
        short_name: 'Cumulo',
        description: 'A small cloud fights smog with weather.',
        theme_color: '#1b1a45',
        background_color: '#0b0a14',
        display: 'fullscreen',
        orientation: 'portrait',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // The stress test lives under /stress-test/ on the same site; keep it out of the app shell.
        navigateFallbackDenylist: [/\/stress-test\//],
      },
    }),
  ],
  test: { environment: 'jsdom', include: ['src/**/*.test.ts'] },
});
