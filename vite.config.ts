import { cpSync, readFileSync, rmSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Python for the browser is served from this site, not a third party. It is copied from
 * node_modules into public/, in a folder named after its version so it can be cached for good.
 */
const { version } = JSON.parse(readFileSync('node_modules/pyodide/package.json', 'utf8')) as { version: string }
rmSync('public/pyodide', { recursive: true, force: true })
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) {
  cpSync(`node_modules/pyodide/${file}`, `public/pyodide/${version}/${file}`)
}

export default defineConfig({
  plugins: [react()],
  define: { __PYODIDE_URL__: JSON.stringify(`/pyodide/${version}/`) },
  worker: { format: 'es' },
  server: {
    port: 5173,
    proxy: {
      // Keep the browser's Host header: the API compares it with Origin to block cross-site requests.
      '/api': { target: `http://localhost:${process.env.PORT ?? 4000}`, changeOrigin: false },
    },
  },
  // Monaco is a single large chunk by nature, and only loads with the editor.
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  optimizeDeps: { exclude: ['@wasm-fmt/ruff_fmt', '@wasm-fmt/clang-format', 'pyodide'] },
})
