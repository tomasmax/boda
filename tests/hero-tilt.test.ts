import { describe, expect, it } from 'vitest';
import {
  REST,
  TILT_MAX_DEG,
  TILT_MAX_PX,
  approach,
  isSettled,
  pointerToTilt,
  tiltTransform,
} from '../src/scripts/hero-tilt-core';

describe('pointerToTilt', () => {
  const W = 1440;

  it('rests at the centre of the window, with no negative zero', () => {
    const t = pointerToTilt(W / 2, W);
    expect(t).toEqual({ deg: 0, px: 0 });
    expect(Object.is(t.deg, -0)).toBe(false);
    expect(Object.is(t.px, -0)).toBe(false);
  });

  it('reaches the maximum at the left and right edges', () => {
    expect(pointerToTilt(W, W)).toEqual({ deg: -TILT_MAX_DEG, px: TILT_MAX_PX });
    expect(pointerToTilt(0, W)).toEqual({ deg: TILT_MAX_DEG, px: -TILT_MAX_PX });
  });

  it('scales linearly between the centre and the edge', () => {
    const quarter = pointerToTilt(W * 0.75, W);
    expect(quarter.deg).toBeCloseTo(-TILT_MAX_DEG / 2, 10);
    expect(quarter.px).toBeCloseTo(TILT_MAX_PX / 2, 10);
  });

  it('clamps pointers outside the window to the maximum', () => {
    expect(pointerToTilt(W * 3, W)).toEqual({ deg: -TILT_MAX_DEG, px: TILT_MAX_PX });
    expect(pointerToTilt(-500, W)).toEqual({ deg: TILT_MAX_DEG, px: -TILT_MAX_PX });
  });

  it('moves the strip toward the cursor: right pointer pushes the bottom right (negative rotation)', () => {
    const right = pointerToTilt(W * 0.9, W);
    expect(right.px).toBeGreaterThan(0);
    expect(right.deg).toBeLessThan(0);
  });

  it('never exceeds the 2 degree / 4 px limits', () => {
    for (let x = -200; x <= W + 200; x += 7) {
      const t = pointerToTilt(x, W);
      expect(Math.abs(t.deg)).toBeLessThanOrEqual(TILT_MAX_DEG + 1e-9);
      expect(Math.abs(t.px)).toBeLessThanOrEqual(TILT_MAX_PX + 1e-9);
    }
  });

  it('returns rest for invalid input instead of NaN', () => {
    expect(pointerToTilt(Number.NaN, W)).toEqual(REST);
    expect(pointerToTilt(100, 0)).toEqual(REST);
    expect(pointerToTilt(100, Number.NaN)).toEqual(REST);
  });
});

describe('approach', () => {
  it('moves toward the target without overshooting', () => {
    let v = 0;
    for (let i = 0; i < 300; i++) {
      const next = approach(v, 2, 16.7);
      expect(next).toBeGreaterThanOrEqual(v);
      expect(next).toBeLessThanOrEqual(2);
      v = next;
    }
    expect(v).toBeCloseTo(2, 3);
  });

  it('does nothing when the time step is zero', () => {
    expect(approach(1, 2, 0)).toBe(1);
  });

  it('is roughly frame-rate independent: two 8 ms steps ≈ one 16 ms step', () => {
    const twice = approach(approach(0, 1, 8), 1, 8);
    const once = approach(0, 1, 16);
    expect(twice).toBeCloseTo(once, 6);
  });

  it('caps very large steps so a background tab does not jump', () => {
    expect(approach(0, 1, 5000)).toBeCloseTo(approach(0, 1, 100), 10);
  });
});

describe('isSettled and tiltTransform', () => {
  it('detects when the strip has arrived', () => {
    expect(isSettled({ deg: 0.001, px: 0 }, REST)).toBe(true);
    expect(isSettled({ deg: 0.5, px: 0 }, REST)).toBe(false);
    expect(isSettled({ deg: 0, px: 1 }, REST)).toBe(false);
  });

  it('formats a translate and a rotation around the transform origin', () => {
    expect(tiltTransform({ deg: -1.5, px: 2 })).toBe('translate3d(2.000px, 0, 0) rotate(-1.500deg)');
    expect(tiltTransform(REST)).toBe('translate3d(0.000px, 0, 0) rotate(0.000deg)');
  });
});
