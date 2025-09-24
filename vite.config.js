import { defineConfig } from 'vite';

export default defineConfig({
  // Build configuration for optimization
  build: {
    // Increase chunk size warning limit (current: 813KB)
    chunkSizeWarningLimit: 1000,

    // Enable code splitting and optimize chunks
    rollupOptions: {
      output: {
        // Manual chunk splitting for better caching and loading
        manualChunks: (id) => {
          // Split Three.js into its own chunk
          if (id.includes('three')) {
            return 'three';
          }

          // Split Cannon physics engine into its own chunk
          if (id.includes('cannon-es')) {
            return 'physics';
          }

          // Group other vendor dependencies
          if (id.includes('node_modules')) {
            return 'vendor';
          }
        },

        // Optimize chunk file names
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]'
      }
    },

    // Enable minification
    minify: 'esbuild',

    // Generate source maps for debugging (disable in production)
    sourcemap: false,

    // Enable CSS code splitting
    cssCodeSplit: true,

    // Optimize dependencies
    commonjsOptions: {
      include: [/node_modules/]
    }
  },

  // Development server configuration
  server: {
    port: 3000,
    open: true,
    cors: true
  },

  // Optimize dependencies
  optimizeDeps: {
    include: ['three', 'cannon-es'],
    esbuildOptions: {
      target: 'es2020'
    }
  },

  // Define environment variables
  define: {
    __DEV__: process.env.NODE_ENV === 'development'
  },

  // Resolve configuration
  resolve: {
    alias: {
      '@': '/src'
    }
  }
});