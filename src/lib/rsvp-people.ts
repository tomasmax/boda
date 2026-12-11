// Pure helpers for the RSVP form: companion prefill and who is sent to the API (transport: rsvp-transport.ts).
// No DOM here, so they are covered by vitest (tests/rsvp-people.test.ts).
import type { Menu, ResponseBody } from './rsvp-api';

/**
 * One person card in the form. `coming` is false for a companion marked "No viene".
 * `named` is true for companions listed on the invitation (they cannot be removed, only marked "No viene").
 */
export interface PersonState {
  fullName: string;
  menu: string;
  allergies: string;
  coming: boolean;
  named: boolean;
}

/** Only the people who are coming are sent in `people` (the principal is always coming). */
export function sentPeople<T extends { coming: boolean }>(people: T[]): T[] {
  return people.filter((p) => p.coming);
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Cards for the Personas step, before any draft is applied.
 * - No response (or a "no" response): the principal plus one card per named companion, all "Viene".
 * - Existing "yes" response: the principal from the response, the named companions that are in it
 *   (with their saved menu and allergies), named companions missing from it as "No viene", and any
 *   other companion from the response (unnamed +1s) at the end.
 */
export function initialPeople(
  invitation: { primaryGuest: string; companions: string[] },
  response: ResponseBody | null,
): PersonState[] {
  const named = invitation.companions ?? [];
  const blank = (fullName: string, coming = true, isNamed = false): PersonState => ({
    fullName,
    menu: 'adulto',
    allergies: '',
    coming,
    named: isNamed,
  });
  if (!response?.attending) {
    return [blank(invitation.primaryGuest), ...named.map((name) => blank(name, true, true))];
  }

  const fromResponse = (p: ResponseBody['people'][number], isNamed = false): PersonState => ({
    fullName: p.fullName,
    menu: p.menu as Menu,
    allergies: p.allergies,
    coming: true,
    named: isNamed,
  });
  const principal = response.people.find((p) => p.role === 'principal') ?? response.people[0];
  const companions = response.people.filter((p) => p !== principal);
  const used = new Set<number>();
  const cards: PersonState[] = [principal ? fromResponse(principal) : blank(invitation.primaryGuest)];

  for (const name of named) {
    const i = companions.findIndex((p, j) => !used.has(j) && sameName(p.fullName, name));
    if (i >= 0) {
      used.add(i);
      cards.push(fromResponse(companions[i], true));
    } else {
      cards.push(blank(name, false, true));
    }
  }
  companions.forEach((p, j) => {
    if (!used.has(j)) cards.push(fromResponse(p));
  });
  return cards;
}
