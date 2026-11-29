/*
 * Lógica del contador, compartida por el render en build (servidor) y por el script del cliente.
 * Sin DOM: solo funciones puras, así el valor inicial y el de cada actualización coinciden.
 *
 * Zona horaria: la boda es en Madrid. Las comparaciones de día se hacen con el calendario de Madrid.
 * La hora de la ceremonia usa el desfase +02:00 (horario de verano, válido para junio).
 */

export type CountdownState = 'normal' | 'soon' | 'today' | 'after';

export interface CountdownValue {
  state: CountdownState;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** false cuando ya no queda tiempo que mostrar (después de la ceremonia o días después). */
  showNumbers: boolean;
}

const TIME_ZONE = 'Europe/Madrid';
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const SECOND_MS = 1000;
/** A partir de cuántos días (incluido) cambia el titular a "¡Ya casi!". */
export const SOON_DAYS = 30;

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Fecha del calendario de Madrid como AAAA-MM-DD. */
export function madridDay(date: Date): string {
  return dayFormatter.format(date);
}

/** Instante de la ceremonia (Madrid) como milisegundos desde la época. */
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
 * Texto de cada cifra. Horas, minutos y segundos siempre con dos dígitos ("05"),
 * para que el número no cambie de longitud (y no salte) al pasar de 10 a 9.
 */
export function formatUnit(key: 'days' | 'hours' | 'minutes' | 'seconds', n: number): string {
  return key === 'days' ? String(n) : String(n).padStart(2, '0');
}

/** Palabra de cada unidad según su cantidad: "1 día", "2 días", "1 hora", "20 horas"… */
export function unitWords(v: Pick<CountdownValue, 'days' | 'hours' | 'minutes' | 'seconds'>) {
  const word = (n: number, one: string, many: string) => (n === 1 ? one : many);
  return {
    days: word(v.days, 'día', 'días'),
    hours: word(v.hours, 'hora', 'horas'),
    minutes: word(v.minutes, 'minuto', 'minutos'),
    seconds: word(v.seconds, 'segundo', 'segundos'),
  };
}
