import { defineConfig } from 'vite';
import { resolve } from 'path';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// ── Build identity (for the dev-only footer build label) ──────────────────────
// Vercel injects these at build time. Locally they're undefined, so we fall back
// to a short local-time stamp + 'local' so the footer never shows "undefined".
//   __BUILD_SHA__ : short git commit hash on Vercel (e.g. "a3f9c2"), "local" otherwise
//   __BUILD_ENV__ : "production" on paintiano.app, "preview" on dev preview URLs,
//                   "development" for `npm run dev`. The footer only shows the
//                   build label when this is NOT "production".
const __BUILD_SHA__ = JSON.stringify(
  (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 6) || 'local'
);
const __BUILD_ENV__ = JSON.stringify(
  process.env.VERCEL_ENV || 'development'
);

export default defineConfig({
  define: { __BUILD_SHA__, __BUILD_ENV__ },
  // ── Multi-entry build ────────────────────────────────────────────────────────
  // index.html  → landing page (static HTML, no React, no PWA)
  // play.html   → the PWA (React + service worker)
  // concept.html → static concept/author page (served at /concept via vercel.json)
  // Two physical files in dist/ means Vercel serves each path directly — no
  // rewrite-vs-SPA-fallback fight. The PWA mounts at /play (via vercel.json
  // rewrite from /play → /play.html).
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        play: resolve(__dirname, 'play.html'),
        concept: resolve(__dirname, 'concept.html'),   // static /concept page (no React, no PWA)
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      // 'prompt', NOT 'autoUpdate'. autoUpdate + skipWaiting + clientsClaim made the
      // plugin reload the page the moment a new sw.js was seen — and with Safari
      // holding several deploy generations in cache, the new SW saw yet another
      // "update" after every reload → endless intro loop (Oct 2026). In prompt
      // mode nothing reloads by itself: main.jsx shows the update toast and the
      // user taps Refresh (hardUpdate) when they are ready.
      registerType: 'prompt',
      // PWA only attaches to the /play entry — the landing must NEVER register
      // a service worker (otherwise the SW would intercept future / navigations
      // and serve the PWA cached HTML instead of the static landing).
      filename: 'sw.js',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'studio/home.webp', 'studio/s0.webp', 'studio/s1.webp', 'studio/s2.webp', 'studio/s3.webp', 'studio/s4.webp', 'studio/s5.webp', 'studio/s6.webp', 'guide/song.webp', 'guide/mood.webp', 'guide/play.webp', 'guide/look.webp', 'guide/photo.webp', 'guide/mfi.webp', 'studio/c0.webp', 'studio/c1.webp', 'studio/c2.webp', 'studio/c3.webp', 'studio/c4.webp', 'studio/c5.webp', 'studio/c6.webp', 'studio/c7.webp', 'studio/c8.webp', 'studio/c9.webp', 'studio/c10.webp', 'studio/cm.webp', 'studio/p0.webp', 'studio/p1.webp', 'studio/p2.webp', 'studio/p3.webp', 'studio/p4.webp', 'studio/p5.webp', 'studio/p6.webp', 'studio/p7.webp', 'studio/p8.webp', 'studio/p9.webp', 'studio/p10.webp'],
      manifest: {
        name: 'Paintiano',
        short_name: 'Paintiano',
        description: 'Music → φ painting',
        theme_color: '#c9a84c',
        background_color: '#06060c',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/play',
        icons: [
          { src: 'icon-192.png',      sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png',      sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // Force the new service worker to take over the page immediately on the next
        // navigation, without waiting for all tabs to close. This is what makes
        // background refresh actually happen on a returning visit with autoUpdate.
        // Both OFF: a freshly installed SW must WAIT until the user applies the
        // update (toast → hardUpdate) or closes every tab. With skipWaiting +
        // clientsClaim the new worker hijacked live pages and triggered reloads.
        skipWaiting: false,
        clientsClaim: false,
        // Embedded base64 samples push the JSX bundle above the default 2 MB precache limit
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        // Precache only the static front-end build — never anything under /api
        // and never the landing page (we don't want offline navigations to
        // accidentally hit a cached version while the PWA is being served).
        globPatterns: ['**/*.{js,css,svg,png,ico,woff2}', 'play.html', 'salamander/*.mp3'],   // the piano samples too: offline from the first install
        globIgnores: ['**/api/**', 'index.html', 'concept.html', 'splash/**', 'press/**'],   // the launch images are iOS's to fetch, not the worker's (44 of them)
        // The SPA navigation fallback now targets play.html (the PWA shell),
        // restricted to /play* URLs only. Root / and /landing.html stay
        // un-intercepted by the SW.
        navigateFallback: '/play.html',
        navigateFallbackAllowlist: [/^\/play(\/|$|\?)/],
        navigateFallbackDenylist: [/^\/api\//, /^\/$/, /^\/landing\.html/, /^\/index\.html/, /^\/concept/],
        runtimeCaching: [
          {
            // CRITICAL: force every /api/* request straight to the network.
            // NetworkOnly means the service worker never caches or short-circuits
            // these — POST /api/compose now reaches the Vercel function instead
            // of getting a 404 from the SW. This is the fix for the 404.
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkOnly',
            method: 'POST'
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkOnly',
            method: 'GET'
          },
          {
            urlPattern: /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pdfjs-cdn',
              expiration: { maxEntries: 6, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            // the organ and the vibraphone (Sound) are fetched only when picked, then kept for offline
            urlPattern: /\/(organ|vibes|rhodes)\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pf-organ',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] }
            }
          },
          {
            // the piano samples are precached from /salamander (see globPatterns); this keeps any other copy (an old
            // CDN address in a cached build) served from the cache once seen
            urlPattern: /salamander\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'salamander-piano',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      }
    })
  ]
});
