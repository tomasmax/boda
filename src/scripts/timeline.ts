/*
 * Wedding timeline:
 * - With animation-timeline: view(), CSS draws the line and raises the steps, tied to scroll.
 * - Without that support, this script adds .is-in when it comes into view (data-anim="io" enables the fallback rules).
 * Without reduced-motion none of this is enabled; the content is fully visible from the start.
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
