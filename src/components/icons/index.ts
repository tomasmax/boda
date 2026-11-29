/*
 * Icon set for the wedding site. Each icon is an Astro component that renders an inline <svg>.
 *
 * Usage:
 *   import { Llegada, Banquete } from '../components/icons';
 *   <Banquete height={110} title="Brindis" />
 *
 * Props (every icon):
 *   height?: number   rendered height in CSS px. Default 96.
 *   width?: number    rendered width in CSS px. Default: height times the icon's aspect ratio.
 *   title?: string    accessible name. Sets role="img" and a <title>. Without it the icon is aria-hidden.
 *   class?: string    extra classes on the root <svg>.
 *
 * Extra prop, new line icons only (Sol, Luna, Bus, Cama, Regalo, Zapato, Monograma):
 *   strokeWidth?: number   stroke width in CSS px, non-scaling. Default 1.5.
 *
 * Colour: strokes and fills use currentColor. Set `color` on the parent (for example var(--color-ink)).
 *
 * Animation hooks: every drawn path has class "icon-stroke" and pathLength="1". Groups are named
 * per part (Llegada .arch/.doors, Sol .rays, Luna .stars, Regalo .ribbon/.bow, Monograma .letters).
 * Llegada and the new line icons are real strokes, so stroke-dashoffset works. Ceremonia and Fiesta
 * are filled outlines (see their headers): draw them in with a mask reveal.
 * Banquete is an <img> (see its header), not inline SVG; it has no colour or stroke props.
 *
 * Sources: Llegada, Ceremonia and Fiesta are extracted from references/web-ui.svg (original
 * coordinates, tight viewBox). The rest are new drawings in the same style.
 */
export { default as Llegada } from './Llegada.astro';
export { default as Ceremonia } from './Ceremonia.astro';
export { default as Banquete } from './Banquete.astro';
export { default as Fiesta } from './Fiesta.astro';
export { default as Sol } from './Sol.astro';
export { default as Luna } from './Luna.astro';
export { default as Bus } from './Bus.astro';
export { default as Cama } from './Cama.astro';
export { default as Regalo } from './Regalo.astro';
export { default as Zapato } from './Zapato.astro';
export { default as Monograma } from './Monograma.astro';
