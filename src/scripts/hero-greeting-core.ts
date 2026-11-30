/*
 * Saludo de la portada con el enlace personal (?c=CODIGO). Funciones puras, sin DOM: se prueban en Node.
 * Lo usa hero-greeting.ts. El texto se inserta siempre con textContent, nunca con innerHTML.
 */
import type { Invitation } from '../lib/rsvp-api';

/** Tiempo máximo de la consulta. Pasado este plazo no se muestra nada. */
export const GREETING_TIMEOUT_MS = 2500;

/** Forma admitida para un código. Si no encaja, no se consulta nada. Debe coincidir con el script inline de Hero.astro. */
const CODE_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

/** Código del enlace personal, recortado y en mayúsculas; null si la URL no trae uno válido. */
export function readGuestCode(search: string): string | null {
  const raw = new URLSearchParams(search).get('c')?.trim() ?? '';
  return CODE_PATTERN.test(raw) ? raw.toUpperCase() : null;
}

/** "Hola, Familia García". Null si no hay nombre utilizable. */
export function greetingText(name: unknown): string | null {
  if (typeof name !== 'string') return null;
  const clean = name.trim();
  return clean ? `Hola, ${clean}` : null;
}

/** Clave de sessionStorage para una invitación: rsvp-invite-CODIGO. */
export function cacheKey(code: string): string {
  return `rsvp-invite-${code.trim().toUpperCase()}`;
}

/** Lo mínimo de Storage que usamos. Permite probarlo con un mapa en memoria. */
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

/** Invitación guardada en esta pestaña. Cualquier dato roto o almacenamiento bloqueado cuenta como "no hay". */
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
    /* cuota llena o almacenamiento bloqueado: la próxima visita vuelve a consultar */
  }
}
