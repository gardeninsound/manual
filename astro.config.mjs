import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://vlandham.github.io',
  base: '/propaganda-manual/',
  integrations: [react(), mdx()],
  vite: { plugins: [tailwindcss()] },
});
