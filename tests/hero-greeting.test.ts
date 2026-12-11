import { describe, expect, it } from 'vitest';
import {
  cacheKey,
  greetingText,
  readCachedInvitation,
  readGuestCode,
  writeCachedInvitation,
  type KeyValueStore,
} from '../src/scripts/hero-greeting-core';
import type { Invitation } from '../src/lib/rsvp-api';

const INVITATION: Invitation = {
  code: 'TEST02',
  name: 'Familia López',
  primaryGuest: 'Marta López',
  companions: ['Pablo Prueba'],
  maxCompanions: 1,
  weekend: true,
};

/** In-memory storage with the same shape as sessionStorage. */
function memoryStore(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('readGuestCode', () => {
  it('reads the code from ?c=, trimmed and upper-cased', () => {
    expect(readGuestCode('?c=test02')).toBe('TEST02');
    expect(readGuestCode('?c=%20TEST02%20')).toBe('TEST02');
  });

  it('ignores other parameters', () => {
    expect(readGuestCode('?utm=x&c=TEST01')).toBe('TEST01');
  });

  it('returns null without a usable code', () => {
    expect(readGuestCode('')).toBeNull();
    expect(readGuestCode('?c=')).toBeNull();
    expect(readGuestCode('?c=%20%20')).toBeNull();
    expect(readGuestCode('?x=TEST01')).toBeNull();
  });

  it('rejects codes with characters outside the expected shape', () => {
    expect(readGuestCode('?c=<script>')).toBeNull();
    expect(readGuestCode('?c=AB%20CD')).toBeNull();
    expect(readGuestCode(`?c=${'A'.repeat(41)}`)).toBeNull();
    expect(readGuestCode(`?c=${'A'.repeat(40)}`)).toBe('A'.repeat(40));
  });
});

describe('greetingText', () => {
  it('builds "Hola, <name>" from the invitation name', () => {
    expect(greetingText('Familia García')).toBe('Hola, Familia García');
  });

  it('trims the name', () => {
    expect(greetingText('  Familia Ruiz  ')).toBe('Hola, Familia Ruiz');
  });

  it('returns null when there is no usable name', () => {
    expect(greetingText('')).toBeNull();
    expect(greetingText('   ')).toBeNull();
    expect(greetingText(undefined)).toBeNull();
    expect(greetingText(42)).toBeNull();
  });

  it('keeps markup-like text as plain text (the caller inserts it with textContent)', () => {
    expect(greetingText('<b>Familia</b>')).toBe('Hola, <b>Familia</b>');
  });
});

describe('cacheKey', () => {
  it('uses the rsvp-invite-<code> shape, normalised to upper case', () => {
    expect(cacheKey('test02')).toBe('rsvp-invite-TEST02');
    expect(cacheKey(' TEST02 ')).toBe('rsvp-invite-TEST02');
  });
});

describe('invitation cache', () => {
  it('returns what was written for the same code', () => {
    const store = memoryStore();
    writeCachedInvitation(store, 'TEST02', INVITATION);
    expect(readCachedInvitation(store, 'test02')).toEqual(INVITATION);
  });

  it('keeps different codes apart', () => {
    const store = memoryStore();
    writeCachedInvitation(store, 'TEST02', INVITATION);
    expect(readCachedInvitation(store, 'TEST01')).toBeNull();
  });

  it('returns null when nothing is stored', () => {
    expect(readCachedInvitation(memoryStore(), 'TEST02')).toBeNull();
  });

  it('treats broken or incomplete JSON as a miss', () => {
    const store = memoryStore();
    store.setItem(cacheKey('TEST02'), '{not json');
    expect(readCachedInvitation(store, 'TEST02')).toBeNull();

    store.setItem(cacheKey('TEST02'), JSON.stringify({ name: 'Familia López' }));
    expect(readCachedInvitation(store, 'TEST02')).toBeNull();
  });

  it('works without storage (null store): no cache, no errors', () => {
    expect(readCachedInvitation(null, 'TEST02')).toBeNull();
    expect(() => writeCachedInvitation(null, 'TEST02', INVITATION)).not.toThrow();
  });

  it('swallows storage errors on read and write', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(readCachedInvitation(broken, 'TEST02')).toBeNull();
    expect(() => writeCachedInvitation(broken, 'TEST02', INVITATION)).not.toThrow();
  });
});
