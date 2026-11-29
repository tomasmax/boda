import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Producción sin PUBLIC_RSVP_API_URL: el cliente no tiene a dónde llamar y la página muestra "Muy pronto".
// Los módulos leen import.meta.env al cargarse, así que cada prueba lo carga de nuevo con el entorno fijado.
const CTX = { deadline: '2027-04-30T23:59:00+02:00' };

function production(env: Record<string, string>) {
  vi.stubEnv('DEV', false);
  vi.stubEnv('PROD', true);
  vi.stubEnv('PUBLIC_RSVP_API_URL', '');
  vi.stubEnv('PUBLIC_RSVP_MOCK', '');
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
}

describe('rsvp-api in production without API URL', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('reports the not-configured state and logs nothing', async () => {
    production({});
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const api = await import('../src/lib/rsvp-api');

    expect(api.rsvpNotConfigured()).toBe(true);
    expect(await api.fetchInvitation('TEST01', CTX)).toEqual({ ok: false, error: 'not_configured' });
    expect(await api.submitRsvp({ code: 'TEST01', attending: false, people: [] }, CTX)).toEqual({
      ok: false,
      error: 'not_configured',
    });
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('is not "not configured" when the mock is forced with PUBLIC_RSVP_MOCK=1', async () => {
    production({ PUBLIC_RSVP_MOCK: '1' });
    const api = await import('../src/lib/rsvp-api');
    expect(api.rsvpNotConfigured()).toBe(false);
  });

  it('is not "not configured" when an API URL is set', async () => {
    production({ PUBLIC_RSVP_API_URL: 'https://script.google.com/macros/s/TEST/exec' });
    const api = await import('../src/lib/rsvp-api');
    expect(api.rsvpNotConfigured()).toBe(false);
  });
});
