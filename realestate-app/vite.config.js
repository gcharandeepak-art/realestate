import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.svg', 'icons/icon-192x192.png', 'icons/icon-512x512.png'],
      manifest: {
        name: 'Balaji Properties & Lands',
        short_name: 'Balaji',
        description: 'Buy and sell land, houses, apartments, shops and offices directly in India. No middlemen.',
        theme_color: '#f59e0b',
        background_color: '#0a0a0a',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        lang: 'en',
        icons: [
          { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png',               purpose: 'any maskable' },
          { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png',               purpose: 'any maskable' },
          { src: '/logo.svg',               sizes: 'any',     type: 'image/svg+xml',            purpose: 'any' },
        ],
        screenshots: [],
        categories: ['business', 'lifestyle'],
        shortcuts: [
          { name: 'Browse Properties', short_name: 'Browse', description: 'See all properties for sale', url: '/listings', icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }] },
          { name: 'Contact Us',        short_name: 'Contact', description: 'Sell or Buy with us',       url: '/contact',  icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts-cache', expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
          {
            urlPattern: /^https:\/\/images\.unsplash\.com\/.*/i,
            handler: 'NetworkFirst',
            options: { cacheName: 'images-cache', expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 7 } },
          },
        ],
      },
      devOptions: {
        enabled: false,   // keep dev fast; SW activates only after build
      },
    }),
  ],
  optimizeDeps: {
    include: ['three', '@react-three/fiber', '@react-three/drei'],
  },
})
