/*
 * Internal paths that respect the site base (astro.config.mjs: BASE_PATH).
 * With base "/boda", withBase('rsvp/') returns "/boda/rsvp/"; with base "/" it returns "/rsvp/".
 * Use this instead of writing "/" by hand: an absolute path without the base breaks the site on GitHub Pages.
 * Hash anchors (#section) do not go through here: they are relative to the current document.
 */

/** Joins the site base with an internal path, whether or not either side has slashes at the ends. */
export function withBase(path: string, base: string = import.meta.env.BASE_URL): string {
  const trimmed = base.replace(/^\/+|\/+$/g, '');
  const prefix = trimmed ? `/${trimmed}/` : '/';
  return prefix + path.replace(/^\/+/, '');
}
