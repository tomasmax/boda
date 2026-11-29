/*
 * Contador del cliente. Actualiza las cifras cada segundo.
 * - Solo cambia el titular cuando cambia el estado. Las cifras NO son aria-live: los segundos no se anuncian.
 * - Solo ruedan los dígitos que cambian (con 58 → 59 rueda el 9, no el 5). Con reduced-motion el cambio es instantáneo.
 * - Se detiene mientras la pestaña está oculta y se reanuda al volver. La limpieza la hace onPage (antes de cada cambio de página).
 */
import { onPage } from './page';
import { countdownValue, formatUnit, unitWords, type CountdownState } from './countdown-core';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const TICK_MS = 1000;
const ROLL_MS = 380;

type Key = 'days' | 'hours' | 'minutes' | 'seconds';
const KEYS: Key[] = ['days', 'hours', 'minutes', 'seconds'];

/** Un dígito: un span con su valor. El fantasma (cd-ghost) solo existe durante el fundido. */
function makeDigit(ch: string): HTMLElement {
  const digit = document.createElement('span');
  digit.className = 'cd-digit';
  const value = document.createElement('span');
  value.className = 'cd-val';
  value.textContent = ch;
  digit.append(value);
  return digit;
}

/**
 * Cambia un dígito con un pequeño rodillo: el antiguo sube y se apaga, el nuevo entra desde abajo.
 * Cada dígito tiene ancho fijo (CSS), así que ambos ocupan exactamente el mismo hueco.
 */
function setDigit(digit: HTMLElement, ch: string) {
  const value = digit.querySelector<HTMLElement>(':scope > .cd-val:not(.cd-ghost)');
  if (!value || value.textContent === ch) return;
  // Si llega un tick con un rodillo aún en marcha, se retira el fantasma anterior.
  digit.querySelectorAll('.cd-ghost').forEach((g) => g.remove());
  if (reduceMotion.matches || typeof value.animate !== 'function') {
    value.textContent = ch;
    return;
  }
  const ghost = value.cloneNode(true) as HTMLElement;
  ghost.classList.add('cd-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  digit.append(ghost);
  value.textContent = ch;
  const timing = { duration: ROLL_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
  value.animate(
    [
      { transform: 'translateY(45%)', opacity: 0 },
      { transform: 'translateY(0)', opacity: 1 },
    ],
    timing,
  );
  const out = ghost.animate(
    [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-45%)', opacity: 0 },
    ],
    { ...timing, fill: 'forwards' },
  );
  out.onfinish = () => ghost.remove();
}

/** Escribe el número: cambia solo los dígitos que cambian; si cambia la cantidad de dígitos, lo rehace. */
function setNumber(el: HTMLElement, text: string) {
  const digits = Array.from(el.querySelectorAll<HTMLElement>(':scope > .cd-digit'));
  if (digits.length !== text.length) {
    el.replaceChildren(...Array.from(text, (ch) => makeDigit(ch)));
    return;
  }
  Array.from(text).forEach((ch, i) => setDigit(digits[i], ch));
}

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-countdown]');
  if (!root) return;

  const weddingDay = root.dataset.wedding ?? '';
  const ceremonyTime = root.dataset.ceremony ?? '';
  const labels = JSON.parse(root.dataset.labels ?? '{}') as Record<CountdownState, string>;
  const heading = root.querySelector<HTMLElement>('[data-cd-heading]');
  const grid = root.querySelector<HTMLElement>('[data-cd-grid]');
  if (!heading || !grid || !weddingDay || !ceremonyTime) return;

  const nums = Object.fromEntries(
    KEYS.map((k) => [k, root.querySelector<HTMLElement>(`[data-cd-num="${k}"]`)]),
  ) as Record<Key, HTMLElement | null>;
  const units = Object.fromEntries(
    KEYS.map((k) => [k, root.querySelector<HTMLElement>(`[data-cd-unit="${k}"]`)]),
  ) as Record<Key, HTMLElement | null>;

  let state = root.dataset.state as CountdownState;
  let timer: number | undefined;

  const tick = () => {
    const v = countdownValue(new Date(), weddingDay, ceremonyTime);

    if (v.state !== state) {
      state = v.state;
      root.dataset.state = v.state;
      heading.textContent = labels[v.state];
    }

    grid.hidden = !v.showNumbers;

    const words = unitWords(v);
    for (const key of KEYS) {
      const el = nums[key];
      const unit = units[key];
      if (el) setNumber(el, formatUnit(key, v[key]));
      if (unit) unit.textContent = words[key];
    }
  };

  const start = () => {
    if (timer === undefined) timer = window.setInterval(tick, TICK_MS);
  };
  const stop = () => {
    if (timer !== undefined) window.clearInterval(timer);
    timer = undefined;
  };
  const onVisibility = () => {
    if (document.hidden) {
      stop();
    } else {
      tick();
      start();
    }
  };

  tick();
  if (!document.hidden) start();
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    stop();
    document.removeEventListener('visibilitychange', onVisibility);
  };
});
