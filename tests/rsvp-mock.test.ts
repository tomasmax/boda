import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiContext, Person, RsvpPayload } from '../src/lib/rsvp-api';

// Mock validation against the contract in docs/rsvp-api.md (POST section).
// localStorage is replaced by a Map: the mock only uses it to store responses.
const OPEN: ApiContext = { deadline: '2027-04-30T23:59:00+02:00' };
const PAST: ApiContext = { deadline: '2020-01-01T00:00:00+01:00' };

const principal = (fullName = 'Juan García'): Person => ({
  fullName,
  role: 'principal',
  menu: 'adulto',
  allergies: '',
});
const companion = (fullName = 'Ana Pérez'): Person => ({
  fullName,
  role: 'acompanante',
  menu: 'vegetariano',
  allergies: 'frutos secos',
});

const yes = (code: string, people: Person[], extra: Partial<RsvpPayload> = {}): RsvpPayload => ({
  code,
  attending: true,
  people,
  transport: 'ambos',
  ...extra,
});

let mockGet: typeof import('../src/lib/rsvp-mock').mockGet;
let mockPost: typeof import('../src/lib/rsvp-mock').mockPost;

beforeAll(async () => {
  // No simulated latency (it only applies with import.meta.env.DEV).
  vi.stubEnv('DEV', false);
  vi.resetModules();
  ({ mockGet, mockPost } = await import('../src/lib/rsvp-mock'));
});

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('rsvp-mock POST validation (docs/rsvp-api.md)', () => {
  it('accepts a valid "yes" with one person', async () => {
    const res = await mockPost(yes('TEST01', [principal()]), OPEN);
    expect(res).toMatchObject({ ok: true, weekend: false });
    expect(res.ok && 'savedAt' in res).toBe(true);
  });

  it('accepts a valid "no" with an empty people list', async () => {
    const res = await mockPost({ code: 'TEST01', attending: false, people: [] }, OPEN);
    expect(res).toMatchObject({ ok: true });
  });

  it('returns weekend:true for invitations with the weekend', async () => {
    const res = await mockPost(yes('TEST02', [principal(), companion()]), OPEN);
    expect(res).toMatchObject({ ok: true, weekend: true });
  });

  it('rejects too many companions (1 + maxCompanions people at most)', async () => {
    // TEST01 has no companions: two people is too many.
    const res = await mockPost(yes('TEST01', [principal(), companion()]), OPEN);
    expect(res).toEqual({ ok: false, error: 'invalid', details: 'people' });
  });

  it('allows exactly 1 + maxCompanions people', async () => {
    // TEST03 allows 3 companions: four people in total.
    const people = [principal(), companion('Ana Pérez'), companion('Luis Ruiz'), companion('Eva Ruiz')];
    expect(await mockPost(yes('TEST03', people), OPEN)).toMatchObject({ ok: true });
    const tooMany = [...people, companion('Marta Ruiz')];
    expect(await mockPost(yes('TEST03', tooMany), OPEN)).toEqual({ ok: false, error: 'invalid', details: 'people' });
  });

  it('rejects an unknown menu with the field path', async () => {
    const bad = { ...companion(), menu: 'pescado' } as unknown as Person;
    const res = await mockPost(yes('TEST02', [principal(), bad]), OPEN);
    expect(res).toEqual({ ok: false, error: 'invalid', details: 'people[1].menu' });
  });

  it('rejects a full name shorter than 2 characters', async () => {
    const res = await mockPost(yes('TEST01', [principal('J')]), OPEN);
    expect(res).toEqual({ ok: false, error: 'invalid', details: 'people[0].fullName' });
  });

  it('rejects the wrong role order (the first person is the principal)', async () => {
    const res = await mockPost(yes('TEST02', [companion(), principal()]), OPEN);
    expect(res).toEqual({ ok: false, error: 'invalid', details: 'people[0].role' });
  });

  it('rejects transport values outside the contract', async () => {
    const res = await mockPost(yes('TEST01', [principal()], { transport: 'avion' as never }), OPEN);
    expect(res).toEqual({ ok: false, error: 'invalid', details: 'transport' });
  });

  it('rejects a message longer than 1000 characters', async () => {
    const res = await mockPost(yes('TEST01', [principal()], { message: 'x'.repeat(1001) }), OPEN);
    expect(res).toEqual({ ok: false, error: 'invalid', details: 'message' });
  });

  it('returns not_found for an unknown code', async () => {
    expect(await mockPost(yes('NOPE00', [principal()]), OPEN)).toEqual({ ok: false, error: 'not_found' });
  });
});

describe('rsvp-mock optional email', () => {
  it('accepts an absent or empty email', async () => {
    expect(await mockPost(yes('TEST01', [principal()]), OPEN)).toMatchObject({ ok: true });
    expect(await mockPost(yes('TEST01', [principal()], { email: '' }), OPEN)).toMatchObject({ ok: true });
  });

  it('accepts a well-formed email and returns it on GET', async () => {
    expect(await mockPost(yes('TEST02', [principal()], { email: 'juan@ejemplo.com' }), OPEN)).toMatchObject({
      ok: true,
    });
    const res = await mockGet('TEST02', OPEN);
    expect(res).toMatchObject({ ok: true, response: { email: 'juan@ejemplo.com' } });
  });

  it('rejects a malformed email with details "email"', async () => {
    for (const email of ['juan@ejemplo', 'juan ejemplo.com', 'juan@@ejemplo.com', 'x'.repeat(250) + '@a.es']) {
      expect(await mockPost(yes('TEST01', [principal()], { email }), OPEN)).toEqual({
        ok: false,
        error: 'invalid',
        details: 'email',
      });
    }
  });
});

describe('rsvp-mock closed states', () => {
  it('CLOSED is always closed, on GET and on POST', async () => {
    const get = await mockGet('closed', OPEN);
    expect(get).toMatchObject({ ok: true, closed: true });

    const post = await mockPost(yes('CLOSED', [principal('Lucía Soto')]), OPEN);
    expect(post).toEqual({ ok: false, error: 'closed' });
  });

  it('every code is closed after the deadline', async () => {
    expect(await mockGet('TEST01', PAST)).toMatchObject({ ok: true, closed: true });
    expect(await mockPost(yes('TEST01', [principal()]), PAST)).toEqual({ ok: false, error: 'closed' });
  });
});

describe('rsvp-mock named companions and max', () => {
  it('exposes the named companions per code (TEST01 none, TEST02 one, TEST03 two)', async () => {
    expect(await mockGet('TEST01', OPEN)).toMatchObject({ invitation: { companions: [] } });
    expect(await mockGet('TEST02', OPEN)).toMatchObject({ invitation: { companions: ['Pablo Prueba'] } });
    expect(await mockGet('TEST03', OPEN)).toMatchObject({
      invitation: { companions: ['Luis Prueba', 'Marta Prueba'], maxCompanions: 3 },
    });
  });

  it('keeps named companions within maxCompanions', async () => {
    for (const code of ['TEST01', 'TEST02', 'TEST03', 'CLOSED']) {
      const res = await mockGet(code, OPEN);
      if (!res.ok || !('invitation' in res)) throw new Error('expected an invitation');
      expect(res.invitation.companions.length).toBeLessThanOrEqual(res.invitation.maxCompanions);
    }
  });

  it('TEST03 leaves one unnamed +1 after the two named companions', async () => {
    const people = [
      principal('Pablo Ruiz'),
      companion('Luis Prueba'),
      companion('Marta Prueba'),
      companion('Eva Ruiz'),
    ];
    expect(await mockPost(yes('TEST03', people), OPEN)).toMatchObject({ ok: true });
    expect(await mockPost(yes('TEST03', [...people, companion('Iván Ruiz')]), OPEN)).toEqual({
      ok: false,
      error: 'invalid',
      details: 'people',
    });
  });
});

describe('rsvp-mock GET', () => {
  it('returns the invitation for a known code (trimmed, case-insensitive)', async () => {
    const res = await mockGet('  test02 ', OPEN);
    expect(res).toMatchObject({
      ok: true,
      closed: false,
      invitation: { code: 'TEST02', maxCompanions: 1, weekend: true },
      response: null,
    });
  });

  it('returns not_found for an unknown code', async () => {
    expect(await mockGet('ZZZZ99', OPEN)).toEqual({ ok: false, error: 'not_found' });
  });
});
