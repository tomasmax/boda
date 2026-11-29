import { describe, expect, it, vi, afterEach } from 'vitest';
import { withBase } from '../src/lib/url';

describe('withBase', () => {
  it('joins a base with trailing slash and a path', () => {
    expect(withBase('rsvp/', '/boda/')).toBe('/boda/rsvp/');
  });

  it('joins a base without trailing slash and a path', () => {
    expect(withBase('rsvp/', '/boda')).toBe('/boda/rsvp/');
  });

  it('accepts a base without leading slash', () => {
    expect(withBase('rsvp/', 'boda/')).toBe('/boda/rsvp/');
  });

  it('strips leading slashes from the path so the result has exactly one separator', () => {
    expect(withBase('/og.jpg', '/boda/')).toBe('/boda/og.jpg');
    expect(withBase('//favicon.svg', '/boda')).toBe('/boda/favicon.svg');
  });

  it('returns the base itself for an empty path, with a trailing slash', () => {
    expect(withBase('', '/boda')).toBe('/boda/');
    expect(withBase('', '/boda/')).toBe('/boda/');
  });

  it('works at the domain root (base "/" or empty)', () => {
    expect(withBase('rsvp/', '/')).toBe('/rsvp/');
    expect(withBase('', '/')).toBe('/');
    expect(withBase('favicon.svg', '')).toBe('/favicon.svg');
  });

  it('keeps hash anchors relative to the base', () => {
    expect(withBase('#contacto', '/boda/')).toBe('/boda/#contacto');
  });

  describe('default base', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('reads import.meta.env.BASE_URL when no base is passed', () => {
      vi.stubEnv('BASE_URL', '/boda/');
      expect(withBase('rsvp/')).toBe('/boda/rsvp/');
    });
  });
});
