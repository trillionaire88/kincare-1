import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Standalone Vitest config — intentionally does NOT load the Base44 Vite plugin
// (proxy / HMR injections are irrelevant to unit tests and would only add noise).
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx,ts,tsx}'],
      exclude: [
        'src/**/*.{test,spec}.*',
        'src/test/**',
        'src/components/ui/**', // generated shadcn primitives
        'src/main.jsx',
      ],
    },
  },
})
