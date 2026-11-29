// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

/*
 * Dónde vive el sitio. Por defecto, la ruta /boda de www.tomasmadariaga.com (GitHub Pages).
 * Se pueden cambiar sin tocar el código, con variables de entorno (también en el workflow de despliegue,
 * donde las variables vacías caen al valor por defecto):
 *
 *   SITE_URL=https://www.tomasmadariaga.com   BASE_PATH=/boda   (por defecto)
 *
 * Para mover la web al subdominio boda.irlanda.tomasmadariaga.com:
 *   SITE_URL=https://boda.irlanda.tomasmadariaga.com   BASE_PATH=/
 *   y crear public/CNAME con una sola línea: boda.irlanda.tomasmadariaga.com
 *   (README, sección "Mover la web a su subdominio"). Sin CNAME, GitHub Pages pierde el dominio.
 */
const site = process.env.SITE_URL || 'https://www.tomasmadariaga.com';
const base = process.env.BASE_PATH || '/boda';

// https://astro.build/config
export default defineConfig({
  site,
  base,
  // Las URLs con y sin barra final sirven la misma página (GitHub Pages redirige según el caso).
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
