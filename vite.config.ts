import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      output: {
        manualChunks: {
          'three-core': ['three'],
          'r3f-stack': ['@react-three/fiber', '@react-three/drei'],
          'postfx': ['@react-three/postprocessing', 'postprocessing'],
        },
      },
    },
  },
});
