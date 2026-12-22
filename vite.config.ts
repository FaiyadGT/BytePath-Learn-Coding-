import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Keep the browser's Host header: the API compares it with Origin to block cross-site requests.
      '/api': { target: `http://localhost:${process.env.PORT ?? 4000}`, changeOrigin: false },
    },
  },
  // Monaco is a single large chunk by nature, and only loads with the editor.
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  optimizeDeps: { exclude: ['@wasm-fmt/ruff_fmt', '@wasm-fmt/clang-format'] },
})
