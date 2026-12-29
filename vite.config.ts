import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const cloud = process.argv.includes('/study/')
const env = loadEnv('production', 'dashboard', 'AMPLIFY_')
export default defineConfig({
  define: {
    __DEVICE_WORKSPACE__: !cloud,
    'process.env.AMPLIFY_BACKEND_URL': JSON.stringify(env.AMPLIFY_BACKEND_URL || ''),
    'process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || ''),
  },
  plugins: [
    react(),
    tailwindcss(),
    cloud ? {
      name: 'retire-study-worker',
      generateBundle() {
        // Only an existing registration downloads this file. Leave unrelated caches and IndexedDB intact.
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',event=>event.waitUntil(self.registration.unregister()));",
        })
      },
    } : VitePWA({
      injectRegister: 'script',
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'KeyPalace – Keyboard Memory Trainer',
        short_name: 'KeyPalace',
        description: 'Build a keyboard memory palace and practice recalling concepts offline.',
        theme_color: '#0a0a0a',
        background_color: '#0a0a0a',
        display: 'standalone',
        start_url: './',
        icons: [192, 512].map((size) => ({
          src: 'icons/icon-' + size + '.png',
          sizes: size + 'x' + size,
          type: 'image/png',
        })),
      },
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,woff2,svg}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
