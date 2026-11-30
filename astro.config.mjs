// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

/*
 * Where the site lives. Default: the /boda path of www.tomasmadariaga.com (GitHub Pages).
 * It can be changed without touching the code, with environment variables (also in the deploy workflow,
 * where empty variables fall back to the default):
 *
 *   SITE_URL=https://www.tomasmadariaga.com   BASE_PATH=/boda   (default)
 *
 * To move the site to the boda.irlanda.tomasmadariaga.com subdomain:
 *   SITE_URL=https://boda.irlanda.tomasmadariaga.com   BASE_PATH=/
 *   and create public/CNAME with a single line: boda.irlanda.tomasmadariaga.com
 *   (README, section "Mover la web a su subdominio"). Without CNAME, GitHub Pages loses the domain.
 */
const site = process.env.SITE_URL || 'https://www.tomasmadariaga.com';
const base = process.env.BASE_PATH || '/boda';

// https://astro.build/config
export default defineConfig({
  site,
  base,
  // URLs with and without a trailing slash serve the same page (GitHub Pages redirects depending on the case).
  trailingSlash: 'ignore',
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Pinyon Script',
      cssVariable: '--font-script',
      fallbacks: ['Brush Script MT', 'Segoe Script', 'cursive'],
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Cormorant Garamond',
      cssVariable: '--font-serif',
      fallbacks: ['EB Garamond', 'Garamond', 'Times New Roman', 'serif'],
      weights: [400],
      styles: ['italic'],
      subsets: ['latin'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Instrument Sans',
      cssVariable: '--font-sans',
      fallbacks: ['Helvetica Neue', 'Arial', 'system-ui', 'sans-serif'],
      weights: [400, 500],
      styles: ['normal'],
      subsets: ['latin'],
    },
  ],
});
