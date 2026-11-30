/*
 * Balanceo de la tira del fotomatón con el puntero. Solo con ratón fino (hover: hover; pointer: fine)
 * y con movimiento permitido. En táctil o con reduced-motion no hay listeners ni animación.
 * - Empieza cuando acaba la intro (INTRO_MS). Antes manda la animación de entrada.
 * - Escucha el puntero solo mientras la portada está en pantalla (IntersectionObserver).
 * - Se aplica al envoltorio [data-hero-sway], no a la tira: la tira tiene su propia animación con fill "both",
 *   que taparía cualquier transform suyo.
 * - Suavizado con requestAnimationFrame; el bucle se para cuando la tira llega a su sitio.
 * - Al salir el puntero de la ventana vuelve a reposo con la misma suavidad.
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

  let armed = false; // la intro ha terminado
  let inView = false; // la portada está en pantalla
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

  // Sin relatedTarget el puntero ha salido de la ventana.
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

  // Escucha solo si la intro ha terminado y la portada está en pantalla. Si no, vuelve a reposo.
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
