import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { cpSync } from 'node:fs'

function copyPdfAssets() {
  return {
    name: 'copy-pdfjs-assets',
    closeBundle() {
      cpSync(
        resolve(__dirname, 'node_modules/pdfjs-dist/cmaps'),
        resolve(__dirname, 'dist/pdfjs/cmaps'),
        { recursive: true }
      )
      cpSync(
        resolve(__dirname, 'node_modules/pdfjs-dist/standard_fonts'),
        resolve(__dirname, 'dist/pdfjs/standard_fonts'),
        { recursive: true }
      )
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    copyPdfAssets(),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    open: true,
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('pdfjs-dist')) return 'pdfjs'
          if (
            id.includes('/three/') ||
            id.includes('@react-three/fiber') ||
            id.includes('@react-three/drei')
          ) return 'three'
        },
      },
    },
  },
  optimizeDeps: {
    include: ['three', '@react-three/fiber', '@react-three/drei', 'pdfjs-dist', 'gsap'],
  },
})
