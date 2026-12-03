/*
 * Sway of the photo-booth strip following the pointer. Pure functions, no DOM: tested in Node.
 * The strip hangs from its ribbon: it rotates around the top centre point, by at most 2° and 4 px.
 */

export const TILT_MAX_DEG = 2;
export const TILT_MAX_PX = 4;
/** End of the intro (names, strip, ribbon and photos). The sway starts after this. */
export const INTRO_MS = 2200;

/** Fraction of the remaining distance covered per 60 fps frame. */
const RATE_PER_FRAME = 0.12;
/** Below this difference the value counts as arrived (degrees or pixels). */
const SETTLED_EPS = 0.01;
/** A large jump (background tab) must not cause a jerk: the time per step is capped. */
const MAX_STEP_MS = 100;

export interface Tilt {
  /** Degrees added to the resting rotation. */
  deg: number;
  /** Horizontal offset in pixels. */
  px: number;
}

export const REST: Tilt = { deg: 0, px: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Pointer position → tilt. The window centre is rest; the edges are the maximum.
 * The bottom of the strip moves toward the pointer: a negative (counter-clockwise) rotation pushes it right.
 * `|| 0` avoids returning -0 when the pointer is exactly at the centre.
 */
export function pointerToTilt(clientX: number, viewportWidth: number): Tilt {
  if (!Number.isFinite(clientX) || !(viewportWidth > 0)) return REST;
  const nx = clamp((clientX - viewportWidth / 2) / (viewportWidth / 2), -1, 1);
  return { deg: -nx * TILT_MAX_DEG || 0, px: nx * TILT_MAX_PX || 0 };
}

/** Moves `current` toward `target` by one step of `dtMs` milliseconds. Independent of the frame rate. */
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
