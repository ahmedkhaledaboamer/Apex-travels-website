import { existsSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The dashboard shares the website's data schema (website/src/content, data, types)
// and its public folder, so image thumbnails and an existing content.json load as-is.
// In the monorepo the website is ../website; a standalone build fetches it into ./.site
// (see scripts/fetch-site.mjs).
const siteRoot = existsSync(fileURLToPath(new URL('../website/src', import.meta.url))) ? '../website' : './.site';
const site = (p: string) => fileURLToPath(new URL(`${siteRoot}/${p}`, import.meta.url));

export default defineConfig({
  plugins: [react()],
  publicDir: site('public'),
  resolve: {
    alias: { '@site': site('src') },
    dedupe: ['react', 'react-dom']
  },
  server: { port: 5174, fs: { allow: ['..'] } }
});
