import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'"

// Só no build: o servidor de desenvolvimento precisa de scripts embutidos.
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
}

export default defineConfig({
  base: '/my-best-self/',
  plugins: [react(), csp],
  test: {
    environment: 'jsdom',
    globals: true,
    env: { TZ: 'America/Recife' },
    setupFiles: 'src/testes/preparar.ts',
  },
})
