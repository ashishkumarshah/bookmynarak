import { defineConfig } from 'vite';

// base './' => works both as https://<user>.github.io/bookmynarak/ (project page)
// and on a custom domain apex. All asset URLs + 404 passthrough use import.meta.env.BASE_URL.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 100,
    // NOTE (C3): qrcode-generator stays lazy via dynamic import() in src/qr/*.
    // No manualChunks here — the dynamic import auto-splits the qr chunk.
  },
});
