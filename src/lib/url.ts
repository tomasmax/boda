/*
 * Rutas internas que respetan la base del sitio (astro.config.mjs: BASE_PATH).
 * Con base "/boda" → withBase('rsvp/') devuelve "/boda/rsvp/"; con base "/" devuelve "/rsvp/".
 * Usa esto en lugar de escribir "/" a mano: una ruta absoluta sin base rompe el sitio en GitHub Pages.
 * Las anclas (#seccion) no pasan por aquí: son relativas al documento actual.
 */

/** Une la base del sitio con una ruta interna, tenga o no barras en los extremos. */
export function withBase(path: string, base: string = import.meta.env.BASE_URL): string {
  const trimmed = base.replace(/^\/+|\/+$/g, '');
  const prefix = trimmed ? `/${trimmed}/` : '/';
  return prefix + path.replace(/^\/+/, '');
}
