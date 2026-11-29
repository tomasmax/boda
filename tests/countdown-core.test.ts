import { describe, expect, it } from 'vitest';
import { countdownValue, formatUnit, unitWords } from '../src/scripts/countdown-core';

// La boda: 26 de junio de 2027, ceremonia a las 17:00 (Madrid, +02:00 en verano).
const WEDDING_DAY = '2027-06-26';
const CEREMONY = '17:00';
const at = (iso: string) => new Date(iso);

describe('countdownValue', () => {
  it('is "normal" with more than 30 days left', () => {
    // 2027-05-01 12:00 → 2027-06-26 17:00 = 56 días y 5 horas.
    const v = countdownValue(at('2027-05-01T12:00:00+02:00'), WEDDING_DAY, CEREMONY);
    expect(v).toMatchObject({ state: 'normal', days: 56, hours: 5, minutes: 0, seconds: 0, showNumbers: true });
  });

  it('is "normal" at exactly 31 days', () => {
    const v = countdownValue(at('2027-05-26T17:00:00+02:00'), WEDDING_DAY, CEREMONY);
    expect(v).toMatchObject({ state: 'normal', days: 31 });
  });

  it('is "soon" at exactly 30 days (the threshold is inclusive)', () => {
    const v = countdownValue(at('2027-05-27T17:00:00+02:00'), WEDDING_DAY, CEREMONY);
    expect(v).toMatchObject({ state: 'soon', days: 30, showNumbers: true });
  });

  it('is "soon" a few days before the wedding', () => {
    const v = countdownValue(at('2027-06-20T17:00:00+02:00'), WEDDING_DAY, CEREMONY);
    expect(v).toMatchObject({ state: 'soon', days: 6, hours: 0 });
  });

  it('is "today" before the ceremony, with the time left', () => {
    const v = countdownValue(at('2027-06-26T10:00:00+02:00'), WEDDING_DAY, CEREMONY);
    expect(v).toMatchObject({ state: 'today', days: 0, hours: 7, minutes: 0, showNumbers: true });
  });

  it('is "today" after the ceremony, without numbers to show', () => {
    const v = countdownValue(at('2027-06-26T18:00:00+02:00'), WEDDING_DAY, CEREMONY);
    expect(v).toMatchObject({ state: 'today', days: 0, hours: 0, minutes: 0, seconds: 0, showNumbers: false });
  });

  it('is "after" the wedding day, with zeros and no numbers', () => {
    const v = countdownValue(at('2027-06-27T10:00:00+02:00'), WEDDING_DAY, CEREMONY);
    expect(v).toEqual({ state: 'after', days: 0, hours: 0, minutes: 0, seconds: 0, showNumbers: false });
  });

  it('counts the calendar day in Madrid, not in UTC', () => {
    // 2027-06-25 23:30 en UTC ya es 26 de junio en Madrid: el día de la boda empieza ahí.
    const v = countdownValue(at('2027-06-25T23:30:00Z'), WEDDING_DAY, CEREMONY);
    expect(v.state).toBe('today');
  });
});

describe('formatUnit', () => {
  it('pads hours, minutes and seconds to two digits', () => {
    expect(formatUnit('hours', 5)).toBe('05');
    expect(formatUnit('minutes', 0)).toBe('00');
    expect(formatUnit('seconds', 9)).toBe('09');
    expect(formatUnit('seconds', 42)).toBe('42');
  });

  it('does not pad days', () => {
    expect(formatUnit('days', 5)).toBe('5');
    expect(formatUnit('days', 120)).toBe('120');
  });
});

describe('unitWords', () => {
  it('uses singular for exactly one', () => {
    expect(unitWords({ days: 1, hours: 1, minutes: 1, seconds: 1 })).toEqual({
      days: 'día',
      hours: 'hora',
      minutes: 'minuto',
      seconds: 'segundo',
    });
  });

  it('uses plural for everything else, including zero', () => {
    expect(unitWords({ days: 2, hours: 0, minutes: 20, seconds: 0 })).toEqual({
      days: 'días',
      hours: 'horas',
      minutes: 'minutos',
      seconds: 'segundos',
    });
  });
});
