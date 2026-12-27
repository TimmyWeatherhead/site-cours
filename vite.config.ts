import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { firstPaint } from './src/app/infrastructure/build/firstPaint.ts'
import { pyodideFiles } from './src/app/infrastructure/build/pyodideFiles.ts'
import { securityPolicy } from './src/app/infrastructure/build/securityPolicy.ts'
import { projectSummariesFile } from './src/projectMap/infrastructure/build/projectSummariesFile.ts'
import { shownVersionTag } from './src/updates/infrastructure/build/shownVersionTag.ts'
import { speechEngineFiles } from './src/speech/infrastructure/build/speechEngineFiles.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    // <news-sheet> is a standard element (package nouveautes), not a Vue component.
    vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'news-sheet' } } }),
    vueDevTools(),
    securityPolicy(),
    firstPaint(),
    pyodideFiles(),
    speechEngineFiles(),
    projectSummariesFile(),
    shownVersionTag(),
  ],
  build: {
    rollupOptions: {
      // The service worker (point 5) is built beside the page, at the root, under a fixed name.
      // The maintenance page is built too, used when config/site.json asks for it.
      input: {
        index: 'index.html',
        maintenance: 'maintenance.html',
        sw: 'src/app/offline/serviceWorker.ts',
      },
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
