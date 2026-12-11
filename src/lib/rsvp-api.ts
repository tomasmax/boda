// RSVP API client. Contract: docs/rsvp-api.md.
// The mock (rsvp-mock.ts) is only used in `astro dev` without PUBLIC_RSVP_API_URL, or with PUBLIC_RSVP_MOCK=1.
// In production without an API URL there is no form yet: the client returns 'not_configured' (never test data)
// and the page shows the "Muy pronto" state.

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
  /** Named companions in order. Treat a missing value as [] (older API responses). */
  companions: string[];
  maxCompanions: number;
  weekend: boolean;
}

/** Body of the current response: same as the POST body without `code`. */
export interface ResponseBody {
  attending: boolean;
  people: Person[];
  transport?: Transport;
  lodging?: string;
  song?: string;
  message?: string;
  /** Optional: receives the guest confirmation email (and the .ics when attending). */
  email?: string;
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

/** Content data the client needs (and the mock, to apply the deadline). */
export interface ApiContext {
  /** Deadline in ISO 8601, from site.md (rsvpDeadline). */
  deadline: string;
}

const API_URL: string = (import.meta.env.PUBLIC_RSVP_API_URL as string | undefined) ?? '';
// Lookups are quick. A submission writes rows under a lock and sends the notification email,
// and a cold Apps Script can take well over 15 s, so POST waits longer before giving up.
const GET_TIMEOUT_MS = 15_000;
const POST_TIMEOUT_MS = 60_000;

/** Mock only when forced with PUBLIC_RSVP_MOCK=1, or in development when there is no API. */
function useMock(): boolean {
  return import.meta.env.PUBLIC_RSVP_MOCK === '1' || (import.meta.env.DEV && !API_URL);
}

/** True in production without PUBLIC_RSVP_API_URL and without the mock: RSVP is not available yet ("Muy pronto"). */
export function rsvpNotConfigured(): boolean {
  return !useMock() && !API_URL;
}

function notConfigured(): ApiResponse {
  return { ok: false, error: 'not_configured' };
}

async function request(init: { url: string; method: 'GET' | 'POST'; body?: string }): Promise<ApiResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), init.method === 'POST' ? POST_TIMEOUT_MS : GET_TIMEOUT_MS);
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
  return request({ url: `${API_URL}?code=${encodeURIComponent(code)}`, method: 'GET' });
}

export async function submitRsvp(payload: RsvpPayload, ctx: ApiContext): Promise<ApiResponse> {
  if (useMock()) {
    const { mockPost } = await import('./rsvp-mock');
    return mockPost(payload, ctx);
  }
  if (!API_URL) return notConfigured();
  return request({ url: API_URL, method: 'POST', body: JSON.stringify(payload) });
}
