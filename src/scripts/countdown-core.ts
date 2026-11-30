/*
 * Countdown logic, shared by the build-time render (server) and the client script.
 * No DOM: pure functions only, so the initial value and every update match.
 *
 * Time zone: the wedding is in Madrid. Day comparisons use the Madrid calendar.
 * The ceremony time uses the +02:00 offset (summer time, valid for June).
 */

export type CountdownState = 'normal' | 'soon' | 'today' | 'after';

export interface CountdownValue {
  state: CountdownState;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** false when there is no time left to show (after the ceremony or days later). */
  showNumbers: boolean;
}

const TIME_ZONE = 'Europe/Madrid';
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const SECOND_MS = 1000;
/** From how many days (inclusive) the heading switches to "¡Ya casi!". */
export const SOON_DAYS = 30;

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Madrid calendar date as YYYY-MM-DD. */
export function madridDay(date: Date): string {
  return dayFormatter.format(date);
}

/** Ceremony instant (Madrid) as milliseconds since the epoch. */
export function ceremonyInstant(weddingDay: string, ceremonyTime: string): number {
  return Date.parse(`${weddingDay}T${ceremonyTime}:00+02:00`);
}

function split(ms: number) {
  const total = Math.max(ms, 0);
  return {
    days: Math.floor(total / DAY_MS),
    hours: Math.floor((total % DAY_MS) / HOUR_MS),
    minutes: Math.floor((total % HOUR_MS) / MINUTE_MS),
    seconds: Math.floor((total % MINUTE_MS) / SECOND_MS),
  };
}

export function countdownValue(now: Date, weddingDay: string, ceremonyTime: string): CountdownValue {
  const target = ceremonyInstant(weddingDay, ceremonyTime);
  const today = madridDay(now);
  const remaining = target - now.getTime();

  if (today < weddingDay) {
    const parts = split(remaining);
    return {
      ...parts,
      state: parts.days > SOON_DAYS ? 'normal' : 'soon',
      showNumbers: true,
    };
  }

  if (today === weddingDay) {
    const showNumbers = remaining > 0;
    return { ...split(remaining), state: 'today', showNumbers };
  }

  return { ...split(0), state: 'after', showNumbers: false };
}

/**
 * Text of each figure. Hours, minutes and seconds always use two digits ("05"),
 * so the number does not change length (and jump) when going from 10 to 9.
 */
export function formatUnit(key: 'days' | 'hours' | 'minutes' | 'seconds', n: number): string {
  return key === 'days' ? String(n) : String(n).padStart(2, '0');
}

/** Unit word for each quantity (singular for 1, plural otherwise), e.g. "1 día", "2 días", "1 hora", "20 horas". */
export function unitWords(v: Pick<CountdownValue, 'days' | 'hours' | 'minutes' | 'seconds'>) {
  const word = (n: number, one: string, many: string) => (n === 1 ? one : many);
  return {
    days: word(v.days, 'día', 'días'),
    hours: word(v.hours, 'hora', 'horas'),
    minutes: word(v.minutes, 'minuto', 'minutos'),
    seconds: word(v.seconds, 'segundo', 'segundos'),
  };
}
