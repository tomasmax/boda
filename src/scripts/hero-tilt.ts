/*
 * Sway of the photo-booth strip following the pointer. Only with a fine pointer (hover: hover; pointer: fine)
 * and when motion is allowed. On touch or with reduced-motion there are no listeners or animation.
 * - Starts when the intro ends (INTRO_MS). Until then the entrance animation takes precedence.
 * - Listens to the pointer only while the cover is on screen (IntersectionObserver).
 * - Applied to the wrapper [data-hero-sway], not to the strip: the strip has its own animation with fill "both",
 *   which would override any transform on it.
 * - Smoothed with requestAnimationFrame; the loop stops once the strip reaches its position.
 * - When the pointer leaves the window it returns to rest, equally smoothly.
 */
import { onPage } from './page';
import { INTRO_MS, REST, approach, isSettled, pointerToTilt, tiltTransform, type Tilt } from './hero-tilt-core';

onPage(() => {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const sway = document.querySelector<HTMLElement>('[data-hero-sway]');
  if (!hero || !sway || !('IntersectionObserver' in window)) return;

  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)');
  if (!fine.matches || !motionOk.matches) return;

  let armed = false; // intro has finished
  let inView = false; // cover is on screen
  let listening = false;
  let target: Tilt = REST;
  let current: Tilt = REST;
  let frame = 0;
  let last = 0;

  const paint = () => {
    sway.style.transform = isSettled(current, REST) ? '' : tiltTransform(current);
  };

  const step = (now: number) => {
    const dt = now - last;
    last = now;
    current = {
      deg: approach(current.deg, target.deg, dt),
      px: approach(current.px, target.px, dt),
    };
    if (isSettled(current, target)) {
      current = target;
      paint();
      frame = 0;
      return;
    }
    paint();
    frame = requestAnimationFrame(step);
  };

  const kick = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };

  const onMove = (e: PointerEvent) => {
    target = pointerToTilt(e.clientX, window.innerWidth);
    kick();
  };

  // No relatedTarget means the pointer has left the window.
  const onOut = (e: PointerEvent) => {
    if (e.relatedTarget !== null) return;
    target = REST;
    kick();
  };

  const attach = () => {
    if (listening) return;
    listening = true;
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut);
  };

  const detach = () => {
    if (!listening) return;
    listening = false;
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerout', onOut);
  };

  // Listen only once the intro has finished and the cover is on screen. Otherwise return to rest.
  const sync = () => {
    if (armed && inView) {
      attach();
      return;
    }
    detach();
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    current = REST;
    target = REST;
    paint();
  };

  const io = new IntersectionObserver((entries) => {
    inView = entries.at(-1)?.isIntersecting ?? false;
    sync();
  });
  io.observe(hero);

  const introTimer = window.setTimeout(() => {
    armed = true;
    sync();
  }, INTRO_MS);

  return () => {
    window.clearTimeout(introTimer);
    io.disconnect();
    detach();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    sway.style.transform = '';
  };
});
