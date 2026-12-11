// Mock of the RSVP API (contract in docs/rsvp-api.md). Only loaded in `astro dev` without
// PUBLIC_RSVP_API_URL, or with PUBLIC_RSVP_MOCK=1 (see rsvp-api.ts). Responses are stored in localStorage.
// Follows the same validation rules as the backend and applies the deadline from site.md (ctx.deadline).
import type { ApiContext, ApiResponse, Invitation, Menu, ResponseBody, RsvpPayload, Transport } from './rsvp-api';
import { isValidOptionalEmail } from './rsvp-email';

const STORAGE_KEY = 'rsvp-mock-responses';
/** Simulated latency: development only. A test build with PUBLIC_RSVP_MOCK=1 responds instantly. */
const LATENCY_MS = import.meta.env.DEV ? 600 : 0;

type MockInvitation = Omit<Invitation, 'code'> & {
  /** Test code that is closed even while the deadline is open (to exercise the "closed" view). */
  forceClosed: boolean;
};

const INVITATIONS: Record<string, MockInvitation> = {
  TEST01: {
    name: 'Familia García',
    primaryGuest: 'Juan García',
    companions: [],
    maxCompanions: 0,
    weekend: false,
    forceClosed: false,
  },
  TEST02: {
    name: 'Familia López',
    primaryGuest: 'Marta López',
    companions: ['Pablo Prueba'],
    maxCompanions: 1,
    weekend: true,
    forceClosed: false,
  },
  TEST03: {
    name: 'Familia Ruiz',
    primaryGuest: 'Pablo Ruiz',
    companions: ['Luis Prueba', 'Marta Prueba'],
    maxCompanions: 3,
    weekend: false,
    forceClosed: false,
  },
  CLOSED: {
    name: 'Familia Soto',
    primaryGuest: 'Lucía Soto',
    companions: [],
    maxCompanions: 1,
    weekend: false,
    forceClosed: true,
  },
};

const TRANSPORTS: readonly Transport[] = ['ida', 'vuelta', 'ambos', 'no'];
const MENUS: readonly Menu[] = ['adulto', 'infantil', 'vegetariano'];

type Stored = Record<string, { savedAt: string; response: ResponseBody }>;

function readStore(): Stored {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Stored;
  } catch {
    return {};
  }
}

function writeStore(store: Stored): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable: the mock keeps working, it just does not persist the response */
  }
}

const wait = () => (LATENCY_MS ? new Promise((r) => setTimeout(r, LATENCY_MS)) : Promise.resolve());

const findInvitation = (code: string): MockInvitation | undefined =>
  Object.hasOwn(INVITATIONS, code) ? INVITATIONS[code] : undefined;

const isClosed = (inv: MockInvitation, ctx: ApiContext) => inv.forceClosed || Date.now() > Date.parse(ctx.deadline);

/** Response body, without `code`: only the contract fields. */
function toBody(p: RsvpPayload): ResponseBody {
  const body: ResponseBody = { attending: p.attending, people: p.attending ? p.people : [] };
  if (p.attending) body.transport = p.transport;
  if (p.lodging !== undefined) body.lodging = p.lodging;
  if (p.song !== undefined) body.song = p.song;
  if (p.message !== undefined) body.message = p.message;
  if (p.email) body.email = p.email.trim();
  return body;
}

/** Same as the backend: returns the path of the failing field (e.g. "people[1].fullName") or null. */
function validate(p: RsvpPayload, inv: MockInvitation): string | null {
  if (p.attending) {
    const people = Array.isArray(p.people) ? p.people : [];
    if (people.length < 1 || people.length > 1 + inv.maxCompanions) return 'people';
    for (const [i, person] of people.entries()) {
      const name = typeof person?.fullName === 'string' ? person.fullName.trim() : '';
      if (name.length < 2 || name.length > 120) return `people[${i}].fullName`;
      if (person.role !== (i === 0 ? 'principal' : 'acompanante')) return `people[${i}].role`;
      if (!MENUS.includes(person.menu)) return `people[${i}].menu`;
      if (typeof person.allergies !== 'string' || person.allergies.length > 300) return `people[${i}].allergies`;
    }
    if (!TRANSPORTS.includes(p.transport as Transport)) return 'transport';
  }
  if (p.lodging !== undefined && p.lodging.length > 200) return 'lodging';
  if (p.song !== undefined && p.song.length > 200) return 'song';
  if (p.message !== undefined && p.message.length > 1000) return 'message';
  if (p.email !== undefined && !isValidOptionalEmail(p.email)) return 'email';
  return null;
}

export async function mockGet(rawCode: string, ctx: ApiContext): Promise<ApiResponse> {
  await wait();
  const code = rawCode.trim().toUpperCase();
  const inv = findInvitation(code);
  if (!inv) return { ok: false, error: 'not_found' };
  const stored = readStore()[code];
  return {
    ok: true,
    // Only the contract fields: forceClosed is internal to the mock.
    invitation: {
      code,
      name: inv.name,
      primaryGuest: inv.primaryGuest,
      companions: [...inv.companions],
      maxCompanions: inv.maxCompanions,
      weekend: inv.weekend,
    },
    closed: isClosed(inv, ctx),
    deadline: ctx.deadline,
    response: stored?.response ?? null,
  };
}

export async function mockPost(payload: RsvpPayload, ctx: ApiContext): Promise<ApiResponse> {
  await wait();
  const code = payload.code.trim().toUpperCase();
  const inv = findInvitation(code);
  if (!inv) return { ok: false, error: 'not_found' };
  if (isClosed(inv, ctx)) return { ok: false, error: 'closed' };
  const details = validate(payload, inv);
  if (details) return { ok: false, error: 'invalid', details };
  const store = readStore();
  const savedAt = new Date().toISOString();
  store[code] = { savedAt, response: toBody(payload) };
  writeStore(store);
  return { ok: true, savedAt, weekend: inv.weekend };
}
