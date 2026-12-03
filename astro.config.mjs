// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

/*
 * Where the site lives. Default: the boda.irlanda.tomasmadariaga.com subdomain (GitHub Pages
 * custom domain, see public/CNAME). Override with the SITE_URL and BASE_PATH repository variables, e.g.
 *   SITE_URL=https://www.tomasmadariaga.com   BASE_PATH=/boda   (old sub-path setup, needs public/CNAME removed)
 */

const site = process.env.SITE_URL || 'https://boda.irlanda.tomasmadariaga.com';
const base = process.env.BASE_PATH || '/';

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
