import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Standalone Vitest config — only the React plugin; no app-specific dev plugins.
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
    // Keep the test env hermetic: never inherit a developer's .env.local. The
    // adapter's "backend not configured" behaviour is part of the contract we
    // test, so the Supabase/Stripe vars must be empty regardless of local dev
    // setup. Tests that need a configured backend should mock it explicitly.
    env: {
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_ANON_KEY: '',
      VITE_STRIPE_PUBLISHABLE_KEY: '',
    },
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
