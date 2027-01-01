import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// The build goes to ../studio: GitHub Pages serves the repository as plain files, without a build step.
export default defineConfig({
  base: './',
  build: { outDir: '../studio', emptyOutDir: true, target: 'es2022' },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-180.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'], cleanupOutdatedCaches: true },
      manifest: {
        name: 'Chat Studio',
        short_name: 'Chat Studio',
        description: 'Редактор вымышленных переписок',
        lang: 'ru',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0d0e10',
        theme_color: '#0d0e10',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
