// Cliente del API de RSVP. Contrato: docs/rsvp-api.md.
// El mock (rsvp-mock.ts) solo se usa en `astro dev` sin PUBLIC_RSVP_API_URL, o con PUBLIC_RSVP_MOCK=1.
// En producción sin API URL no hay formulario todavía: el cliente devuelve 'not_configured' (nunca datos de prueba)
// y la página muestra el estado "Muy pronto".

export type Transport = 'ida' | 'vuelta' | 'ambos' | 'no';
export type Menu = 'adulto' | 'infantil' | 'vegetariano';

export interface Person {
  fullName: string;
  role: 'principal' | 'acompanante';
  menu: Menu;
  allergies: string;
}

export interface Invitation {
  code: string;
  name: string;
  primaryGuest: string;
  maxCompanions: number;
  weekend: boolean;
}

/** Cuerpo de la respuesta vigente: igual que el POST sin `code`. */
export interface ResponseBody {
  attending: boolean;
  people: Person[];
  transport?: Transport;
  lodging?: string;
  song?: string;
  message?: string;
}

export interface RsvpPayload extends ResponseBody {
  code: string;
}

export type ApiErrorCode =
  'not_found' | 'closed' | 'invalid' | 'rate_limited' | 'busy' | 'server' | 'network' | 'timeout' | 'not_configured';

export type ApiResponse =
  | {
      ok: true;
      invitation: Invitation;
      closed: boolean;
      deadline: string;
      response: ResponseBody | null;
    }
  | { ok: true; savedAt: string; weekend: boolean }
  | { ok: false; error: ApiErrorCode; details?: string };

/** Datos del contenido que necesita el cliente (y el mock para aplicar el plazo). */
export interface ApiContext {
  /** Fecha límite en ISO 8601, desde site.md (rsvpDeadline). */
  deadline: string;
}

const API_URL: string = (import.meta.env.PUBLIC_RSVP_API_URL as string | undefined) ?? '';
const TIMEOUT_MS = 15_000;

/** Mock solo si se fuerza con PUBLIC_RSVP_MOCK=1, o en desarrollo cuando no hay API. */
function useMock(): boolean {
  return import.meta.env.PUBLIC_RSVP_MOCK === '1' || (import.meta.env.DEV && !API_URL);
}

/** True en producción sin PUBLIC_RSVP_API_URL y sin mock: el RSVP todavía no está disponible ("Muy pronto"). */
export function rsvpNotConfigured(): boolean {
  return !useMock() && !API_URL;
}

function notConfigured(): ApiResponse {
  return { ok: false, error: 'not_configured' };
}

async function request(init: { url: string; method: 'GET' | 'POST'; body?: string }): Promise<ApiResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(init.url, {
      method: init.method,
      headers: init.method === 'POST' ? { 'Content-Type': 'text/plain;charset=utf-8' } : undefined,
      body: init.body,
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, error: 'network' };
    return (await res.json()) as ApiResponse;
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === 'AbortError';
    return { ok: false, error: aborted ? 'timeout' : 'network' };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchInvitation(code: string, ctx: ApiContext): Promise<ApiResponse> {
  if (useMock()) {
    const { mockGet } = await import('./rsvp-mock');
    return mockGet(code, ctx);
  }
  if (!API_URL) return notConfigured();
  return request({ url: `${API_URL}?c=${encodeURIComponent(code)}`, method: 'GET' });
}

export async function submitRsvp(payload: RsvpPayload, ctx: ApiContext): Promise<ApiResponse> {
  if (useMock()) {
    const { mockPost } = await import('./rsvp-mock');
    return mockPost(payload, ctx);
  }
  if (!API_URL) return notConfigured();
  return request({ url: API_URL, method: 'POST', body: JSON.stringify(payload) });
}
