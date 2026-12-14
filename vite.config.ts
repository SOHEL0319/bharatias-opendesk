import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { sourcemap: false },
  server: { host: 'localhost', port: 5173, open: true },
  preview: { host: 'localhost', port: 4173 },
})
