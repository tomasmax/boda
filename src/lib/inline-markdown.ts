/*
 * Convierte texto con **negrita** en HTML seguro para respuestas de la FAQ y textos cortos.
 * Escapa primero todo el HTML, así que el contenido de src/content nunca inyecta marcado.
 */
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function renderMarkdownInline(text: string): string {
  return escapeHtml(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}
