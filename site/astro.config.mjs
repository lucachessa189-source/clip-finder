import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

// Every page is prerendered to static HTML at build time ("static" output).
export default defineConfig({
  site: 'https://gen-studio.app',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' }, // /terms -> terms.html, so URLs have no trailing slash
  integrations: [
    react(),
    sitemap({ filter: (page) => !page.includes('/404') }),
  ],
});
