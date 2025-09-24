import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  publicDir: '../assets',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          physics: ['cannon-es'],
          audio: ['tone'],
          firebase: ['firebase']
        }
      }
    }
  },
  server: {
    host: true,
    port: 3000,
    https: true,
    cors: true
  },
  optimizeDeps: {
    include: [
      'three',
      'cannon-es',
      'tone',
      'firebase'
    ],
    force: true // Force re-optimization
  },
  define: {
    'process.env': {}
  }
});