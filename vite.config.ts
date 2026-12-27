import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        name: 'Wild Brawl',
        short_name: 'Wild Brawl',
        lang: 'es',
        display: 'fullscreen',
        orientation: 'landscape',
        theme_color: '#0a214b',
        background_color: '#0a214b',
        icons: [192, 512].map((size) => ({
          src: '/' + size + '.png',
          type: 'image/png',
          sizes: size + 'x' + size,
        })),
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,woff2,webp,wav,png,json}'],
        maximumFileSizeToCacheInBytes: 5000000,
        clientsClaim: true,
        skipWaiting: false,
      },
    }),
  ],
})
