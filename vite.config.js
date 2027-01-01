import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        rigTest: resolve(__dirname, 'rig-test.html'),
        pixelTest: resolve(__dirname, 'pixel-test.html'),
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
