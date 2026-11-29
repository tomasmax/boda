/*
 * La boda (línea de tiempo):
 * - Con animation-timeline: view() el CSS dibuja la línea y sube los pasos ligado al scroll.
 * - Sin ese soporte, este script añade .is-in al verla (data-anim="io" activa las reglas de respaldo).
 * Sin reduced-motion: nada de esto se activa; el contenido se ve completo desde el inicio.
 */
import { onPage } from './page';

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-timeline]');
  if (!root) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  const cleanups: Array<() => void> = [];
  const supportsScrollTimeline = CSS.supports('animation-timeline', 'view()');

  if (!supportsScrollTimeline) {
    root.dataset.anim = 'io';
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          root.classList.add('is-in');
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(root);
    cleanups.push(() => io.disconnect());
  }

  return () => cleanups.forEach((fn) => fn());
});
