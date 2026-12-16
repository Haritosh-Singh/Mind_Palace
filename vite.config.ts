import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      injectRegister: 'script',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'KeyPalace – Keyboard Memory Trainer',
        short_name: 'KeyPalace',
        description: 'Build a keyboard memory palace and practice recalling concepts offline.',
        theme_color: '#674ce6',
        background_color: '#f7f8fc',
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
        globPatterns: ['**/*.{js,css,html,woff2}', 'assets/*.svg'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
