import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  const buildTimeIso = new Date().toISOString();
  const appVersion = '1.0';
  let buildNumber = process.env.VITE_SBRAILLE_BUILD_NUMBER || '';
  if (!buildNumber) {
    try {
      const infoPath = path.resolve(import.meta.dirname, 'docs/build-info.json');
      if (fs.existsSync(infoPath)) {
        const parsed = JSON.parse(fs.readFileSync(infoPath, 'utf-8')) as { buildNumber?: number | string };
        if (parsed.buildNumber !== undefined && parsed.buildNumber !== null) {
          buildNumber = String(parsed.buildNumber);
        }
      }
    } catch {
      // Fallback to 1
    }
  }
  if (!buildNumber || !/^\d+$/.test(buildNumber)) {
    buildNumber = '1';
  }
  const displayVersion = `v${appVersion} Build ${buildNumber}`;
  const buildId = `${appVersion}.${buildNumber}-${buildTimeIso.replace(/[^0-9]/g, '').slice(0, 14)}`;
  const versionManifestJson = JSON.stringify(
    {
      version: appVersion,
      buildNumber: Number(buildNumber),
      displayVersion,
      buildId,
      updatedAt: buildTimeIso,
    },
    null,
    2
  );

  return {
    define: {
      __SBRAILLE_APP_VERSION__: JSON.stringify(appVersion),
      __SBRAILLE_BUILD_NUMBER__: JSON.stringify(buildNumber),
      __SBRAILLE_BUILD_ID__: JSON.stringify(buildId),
      __SBRAILLE_BUILD_TIME__: JSON.stringify(buildTimeIso),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'emit-sbraille-version-manifest',
        configureServer(server) {
          server.middlewares.use('/version.json', (_req, res) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
            res.end(versionManifestJson);
          });
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(path.resolve(distDir, 'version.json'), versionManifestJson, 'utf-8');
          }
        },
      },
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
        workbox: {
          globPatterns: [
            '**/*.{js,css,html,ico,png,svg,woff,woff2}'
          ],
          globIgnores: [
            '**/business-showcase/**',
            '**/demo-video/**',
            '**/demo-audio/**',
            '**/tour-audio/**',
            '**/welcome-audio/**',
            '**/farewell-audio/**',
            '**/version.json'
          ],
          maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          clientsClaim: false,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//, /^\/business-showcase\//, /^\/demo-video\//, /^\/demo-audio\//, /^\/version\.json$/],
          runtimeCaching: [
            {
              urlPattern: /^\/version\.json(?:\?.*)?$/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^\/api\//,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^\/demo-video\//,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sbraille-offline-demo-videos-v2',
                rangeRequests: true,
                expiration: {
                  maxEntries: 6,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^\/(src\/assets\/images|demo-audio|tour-audio|welcome-audio|farewell-audio)\//,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sbraille-offline-media-cache-v2',
                expiration: {
                  maxEntries: 200,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\.(?:woff|woff2|ttf|otf)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sbraille-offline-fonts-cache',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        manifest: {
          id: '/',
          name: 'SBraille - Braille Book Composer',
          short_name: 'SBraille',
          description: 'Every Dot. Every Device. Everywhere. — Your universal Braille transcriber for phone, tablet, computer, web, and refreshable Braille displays.',
          theme_color: '#0F172A',
          background_color: '#0F172A',
          display: 'standalone',
          orientation: 'any',
          lang: 'en',
          prefer_related_applications: false,
          categories: ['accessibility', 'education', 'productivity', 'utilities'],
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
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
