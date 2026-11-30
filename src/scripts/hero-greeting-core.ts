/*
 * Cover greeting for the personal link (?c=CODE). Pure functions, no DOM: tested in Node.
 * Used by hero-greeting.ts. The text is always inserted with textContent, never with innerHTML.
 */
import type { Invitation } from '../lib/rsvp-api';

/** Maximum lookup time. After this delay nothing is shown. */
export const GREETING_TIMEOUT_MS = 2500;

/** Accepted shape for a code. If it does not match, nothing is looked up. Must match the inline script in Hero.astro. */
const CODE_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

/** Code from the personal link, trimmed and upper-cased; null if the URL does not carry a valid one. */
export function readGuestCode(search: string): string | null {
  const raw = new URLSearchParams(search).get('c')?.trim() ?? '';
  return CODE_PATTERN.test(raw) ? raw.toUpperCase() : null;
}

/** "Hola, Familia García". Null if there is no usable name. */
export function greetingText(name: unknown): string | null {
  if (typeof name !== 'string') return null;
  const clean = name.trim();
  return clean ? `Hola, ${clean}` : null;
}

/** sessionStorage key for an invitation: rsvp-invite-CODE. */
export function cacheKey(code: string): string {
  return `rsvp-invite-${code.trim().toUpperCase()}`;
}

/** The minimal Storage surface we use. Lets tests run it with an in-memory map. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function isInvitation(value: unknown): value is Invitation {
  if (typeof value !== 'object' || value === null) return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o.code === 'string' &&
    typeof o.name === 'string' &&
    typeof o.primaryGuest === 'string' &&
    typeof o.maxCompanions === 'number' &&
    typeof o.weekend === 'boolean'
  );
}

/** Invitation saved in this tab. Any broken data or blocked storage counts as "none". */
export function readCachedInvitation(store: KeyValueStore | null, code: string): Invitation | null {
  if (!store) return null;
  try {
    const raw = store.getItem(cacheKey(code));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isInvitation(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeCachedInvitation(store: KeyValueStore | null, code: string, invitation: Invitation): void {
  if (!store) return;
  try {
    store.setItem(cacheKey(code), JSON.stringify(invitation));
  } catch {
    /* quota full or storage blocked: the next visit looks it up again */
  }
}
