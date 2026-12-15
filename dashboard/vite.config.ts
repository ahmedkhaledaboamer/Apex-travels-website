import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The dashboard shares the website's data schema (../website/src/content, data, types)
// and its public folder, so image thumbnails and an existing content.json load as-is.
export default defineConfig({
  plugins: [react()],
  publicDir: '../website/public',
  resolve: {
    alias: { '@site': fileURLToPath(new URL('../website/src', import.meta.url)) },
    dedupe: ['react', 'react-dom']
  },
  server: { port: 5174, fs: { allow: ['..'] } }
});
