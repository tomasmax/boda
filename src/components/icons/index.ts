/*
 * Icon set for the wedding site. Each icon is an Astro component that renders an inline <svg>.
 *
 * Usage:
 *   import { Arrival, Banquet } from '../components/icons';
 *   <Banquet height={110} title="Toast" />
 *
 * Props (every icon):
 *   height?: number   rendered height in CSS px. Default 96.
 *   width?: number    rendered width in CSS px. Default: height times the icon's aspect ratio.
 *   title?: string    accessible name. Sets role="img" and a <title>. Without it the icon is aria-hidden.
 *   class?: string    extra classes on the root <svg>.
 *
 * Extra prop, new line icons only (Sun, Moon, Bus, Bed, GiftIcon, Shoe, Monogram):
 *   strokeWidth?: number   stroke width in CSS px, non-scaling. Default 1.5.
 *
 * Colour: strokes and fills use currentColor. Set `color` on the parent (for example var(--color-ink)).
 *
 * Animation hooks: every drawn path has class "icon-stroke" and pathLength="1". Groups are named
 * per part (Arrival .arch/.doors, Sun .rays, Moon .stars, GiftIcon .ribbon/.bow, Monogram .letters).
 * Arrival and the new line icons are real strokes, so stroke-dashoffset works. Ceremony and Party
 * are filled outlines (see their headers): draw them in with a mask reveal.
 * Banquet is an <img> (see its header), not inline SVG; it has no colour or stroke props.
 *
 * Sources: Arrival, Ceremony and Party are extracted from references/web-ui.svg (original
 * coordinates, tight viewBox). The rest are new drawings in the same style.
 */
export { default as Arrival } from './Arrival.astro';
export { default as Ceremony } from './Ceremony.astro';
export { default as Banquet } from './Banquet.astro';
export { default as Party } from './Party.astro';
export { default as Sun } from './Sun.astro';
export { default as Moon } from './Moon.astro';
export { default as Bus } from './Bus.astro';
export { default as Bed } from './Bed.astro';
export { default as GiftIcon } from './GiftIcon.astro';
export { default as Shoe } from './Shoe.astro';
export { default as Monogram } from './Monogram.astro';
