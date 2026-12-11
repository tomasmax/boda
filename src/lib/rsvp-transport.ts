// Pure helpers for the bus questions of the RSVP form: "¿Necesitan autobús?" + trip → API transport.
// No DOM here, so they are covered by vitest (tests/rsvp-transport.test.ts).
import type { Transport } from './rsvp-api';

/** Answer to "¿Necesitan autobús?". */
export type BusChoice = 'si' | 'no' | '';
/** Answer to "Ida y vuelta / Solo ida / Solo vuelta" (only asked when the bus is needed). */
export type TripChoice = 'ambos' | 'ida' | 'vuelta';

/** Maps the two transport questions to the API value. "No" bus → "no". No answer yet → "". */
export function transportFrom(bus: BusChoice | string, trip: TripChoice | string): Transport | '' {
  if (bus === 'no') return 'no';
  if (bus !== 'si') return '';
  return trip === 'ida' || trip === 'vuelta' ? trip : 'ambos';
}

/** Inverse of transportFrom: the answers that give back a stored API transport value. */
export function busFrom(transport: string | undefined): { bus: BusChoice; trip: TripChoice } {
  if (transport === 'no') return { bus: 'no', trip: 'ambos' };
  if (transport === 'ida' || transport === 'vuelta' || transport === 'ambos') {
    return { bus: 'si', trip: transport };
  }
  return { bus: '', trip: 'ambos' };
}
