import { describe, expect, it } from 'vitest';
import { busFrom, transportFrom } from '../src/lib/rsvp-transport';

describe('transportFrom (bus question + trip question → API transport)', () => {
  it('maps "No" to "no" whatever the trip answer', () => {
    expect(transportFrom('no', '')).toBe('no');
    expect(transportFrom('no', 'ida')).toBe('no');
  });

  it('maps "Sí" with each trip option', () => {
    expect(transportFrom('si', 'ambos')).toBe('ambos');
    expect(transportFrom('si', 'ida')).toBe('ida');
    expect(transportFrom('si', 'vuelta')).toBe('vuelta');
  });

  it('defaults to "ambos" when "Sí" has no trip answer yet', () => {
    expect(transportFrom('si', '')).toBe('ambos');
  });

  it('returns "" while the bus question is unanswered', () => {
    expect(transportFrom('', 'ida')).toBe('');
  });
});

describe('busFrom (API transport → form answers)', () => {
  it('reads "no" as no bus', () => {
    expect(busFrom('no')).toEqual({ bus: 'no', trip: 'ambos' });
  });

  it('reads ida, vuelta and ambos as a bus with that trip', () => {
    expect(busFrom('ida')).toEqual({ bus: 'si', trip: 'ida' });
    expect(busFrom('vuelta')).toEqual({ bus: 'si', trip: 'vuelta' });
    expect(busFrom('ambos')).toEqual({ bus: 'si', trip: 'ambos' });
  });

  it('leaves both questions unanswered for a missing value', () => {
    expect(busFrom(undefined)).toEqual({ bus: '', trip: 'ambos' });
    expect(busFrom('')).toEqual({ bus: '', trip: 'ambos' });
  });

  it('round-trips through transportFrom', () => {
    for (const t of ['ida', 'vuelta', 'ambos', 'no'] as const) {
      const { bus, trip } = busFrom(t);
      expect(transportFrom(bus, trip)).toBe(t);
    }
  });
});
