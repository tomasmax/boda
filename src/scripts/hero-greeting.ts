/*
 * Cover greeting for the personal link: "Hola, Familia García" over the names.
 * - Looks up the invitation with the API client. If it fails, does not answer in time (2.5 s) or there is no API:
 *   nothing is shown and nothing is written to the console.
 * - A hit is saved in sessionStorage (rsvp-invite-CODE): going back from /rsvp does not look it up again.
 * - The slot is already reserved by the inline script in Hero.astro (html[data-guest]). Here it is only filled.
 * - Mounts on astro:page-load and reads location.search inside init, so it works with View Transitions.
 */
import { fetchInvitation } from '../lib/rsvp-api';
import type { Invitation } from '../lib/rsvp-api';
import { onPage } from './page';
import {
  GREETING_TIMEOUT_MS,
  greetingText,
  readCachedInvitation,
  readGuestCode,
  writeCachedInvitation,
  type KeyValueStore,
} from './hero-greeting-core';

/** sessionStorage can throw (blocked data, strict private mode): then there is no cache. */
function session(): KeyValueStore | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Lookup with a time cap. Any error or delay returns null. */
async function lookup(code: string, deadline: string): Promise<Invitation | null> {
  let timer = 0;
  const timeout = new Promise<null>((resolve) => {
    timer = window.setTimeout(() => resolve(null), GREETING_TIMEOUT_MS);
  });
  const request = fetchInvitation(code, { deadline }).then(
    (res) => (res.ok && 'invitation' in res ? res.invitation : null),
    () => null,
  );
  try {
    return await Promise.race([request, timeout]);
  } finally {
    window.clearTimeout(timer);
  }
}

onPage(() => {
  const el = document.querySelector<HTMLElement>('[data-greeting]');
  if (!el) return;

  // Without a valid code there is nothing to do: the inline script already removed data-guest.
  const code = readGuestCode(window.location.search);
  if (!code) return;

  let alive = true;
  const store = session();

  // Without a greeting, data-guest is removed: the reserved slot disappears and the cover looks like a normal visit.
  const hide = () => document.documentElement.removeAttribute('data-guest');
  const show = (name: string) => {
    const text = greetingText(name);
    if (!text) {
      hide();
      return;
    }
    el.textContent = text;
    el.classList.add('is-in');
  };

  const cached = readCachedInvitation(store, code);
  if (cached) {
    show(cached.name);
  } else {
    void lookup(code, el.dataset.deadline ?? '').then((invitation) => {
      // If the page has already changed (View Transitions), the result arrives late and is not applied.
      if (!alive) return;
      if (!invitation) {
        hide();
        return;
      }
      writeCachedInvitation(store, code, invitation);
      show(invitation.name);
    });
  }

  return () => {
    alive = false;
  };
});
