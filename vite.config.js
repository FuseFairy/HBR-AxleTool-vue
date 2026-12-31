import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'

export default defineConfig({
  server: {
    port: 5160,
    cors: true,
  },
  preview: {
    cors: true,
  },
  plugins: [vue(), UnoCSS()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    cssMinify: 'esbuild',
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'char-data', test: /src[\\/]assets[\\/]char-data/ },
            { name: 'asset-manifest', test: /src[\\/]utils[\\/]assets\.js/ },
            { name: 'vendor', test: /node_modules[\\/](vue|@vue|pinia|lz-string)/ },
          ],
        },
      },
    },
  },
})
