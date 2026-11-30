/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: { '/api': { target: process.env.API_URL ?? 'http://localhost:8080', changeOrigin: true } },
    // main.ts importa el CSS de ../design, fuera de la raíz de Vite
    fs: { allow: ['..'] },
  },
  test: { environment: 'jsdom' },
})
