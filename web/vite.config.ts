import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// For development: DASH_VERIFIER=... go run ., and npm run dev next to it
export default defineConfig({
  plugins: [tailwindcss()],
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  server: { proxy: { '/api': 'http://localhost:8081' } },
});
