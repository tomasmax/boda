/*
 * Balanceo de la tira del fotomatón con el puntero. Funciones puras, sin DOM: se prueban en Node.
 * La tira cuelga de su cinta: gira alrededor del punto superior central, como mucho 2° y 4 px.
 */

export const TILT_MAX_DEG = 2;
export const TILT_MAX_PX = 4;
/** Fin de la intro (nombres, tira, cinta y fotos). El balanceo empieza después. */
export const INTRO_MS = 2200;

/** Fracción del camino que se recorre por fotograma de 60 fps. */
const RATE_PER_FRAME = 0.12;
/** Por debajo de esta diferencia se considera llegado (grados o píxeles). */
const SETTLED_EPS = 0.01;
/** Un salto grande (pestaña en segundo plano) no debe dar un tirón: se limita el tiempo por paso. */
const MAX_STEP_MS = 100;

export interface Tilt {
  /** Grados sumados a la rotación de reposo. */
  deg: number;
  /** Desplazamiento horizontal en píxeles. */
  px: number;
}

export const REST: Tilt = { deg: 0, px: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Posición del puntero → inclinación. El centro de la ventana es reposo; los bordes, el máximo.
 * La parte inferior de la tira se acerca al puntero: una rotación negativa (antihoraria) la empuja a la derecha.
 * `|| 0` evita devolver -0 cuando el puntero está justo en el centro.
 */
export function pointerToTilt(clientX: number, viewportWidth: number): Tilt {
  if (!Number.isFinite(clientX) || !(viewportWidth > 0)) return REST;
  const nx = clamp((clientX - viewportWidth / 2) / (viewportWidth / 2), -1, 1);
  return { deg: -nx * TILT_MAX_DEG || 0, px: nx * TILT_MAX_PX || 0 };
}

/** Acerca `current` a `target` un paso de `dtMs` milisegundos. Independiente de los fotogramas por segundo. */
export function approach(current: number, target: number, dtMs: number): number {
  const dt = clamp(dtMs, 0, MAX_STEP_MS);
  const k = 1 - Math.pow(1 - RATE_PER_FRAME, dt / (1000 / 60));
  return current + (target - current) * k;
}

export function isSettled(a: Tilt, b: Tilt): boolean {
  return Math.abs(a.deg - b.deg) < SETTLED_EPS && Math.abs(a.px - b.px) < SETTLED_EPS;
}

export function tiltTransform(t: Tilt): string {
  return `translate3d(${t.px.toFixed(3)}px, 0, 0) rotate(${t.deg.toFixed(3)}deg)`;
}
