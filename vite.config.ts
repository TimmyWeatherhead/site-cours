import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { securityPolicy } from './src/app/infrastructure/build/securityPolicy.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools(), securityPolicy()],
  build: {
    rollupOptions: {
      // The service worker (point 5) is built beside the page, at the root, under a fixed name.
      input: { index: 'index.html', sw: 'src/app/offline/serviceWorker.ts' },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
