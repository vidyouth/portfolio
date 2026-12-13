// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// Static output: Cloudflare serves dist/ as assets, and worker/index.ts
// handles /api/* in front of it.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://example.com',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [
    react(),
    mdx(),
    sitemap({ filter: (page) => !page.includes('/resume/print/') }),
  ],
});
