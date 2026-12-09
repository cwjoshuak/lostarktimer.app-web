import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
    include: ['test/unit/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['util/**', 'common/**', 'components/**', 'pages/**'],
      exclude: ['**/*.d.ts', 'pages/api/**', 'pages/_*.tsx'],
    },
  },
  resolve: {
    alias: [{ find: /^@\/(.*)$/, replacement: `${import.meta.dirname}/$1` }],
  },
})
