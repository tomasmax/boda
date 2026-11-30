/*
 * Saludo de la portada con el enlace personal: "Hola, Familia García" sobre los nombres.
 * - Consulta la invitación con el cliente de la API. Si falla, no responde a tiempo (2,5 s) o no hay API:
 *   no se muestra nada y no se escribe nada en consola.
 * - El acierto se guarda en sessionStorage (rsvp-invite-CODIGO): volver desde /rsvp no vuelve a consultar.
 * - El hueco ya está reservado por el script inline de Hero.astro (html[data-guest]). Aquí solo se rellena.
 * - Se monta en astro:page-load y lee location.search dentro de init, para que funcione con View Transitions.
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

/** sessionStorage puede lanzar (datos bloqueados, modo privado estricto): entonces no hay caché. */
function session(): KeyValueStore | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Consulta con tope de tiempo. Cualquier error o retraso devuelve null. */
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

  // Sin código válido no hay nada que hacer: el script inline ya quitó data-guest.
  const code = readGuestCode(window.location.search);
  if (!code) return;

  let alive = true;
  const store = session();

  // Sin saludo se quita data-guest: el hueco reservado desaparece y la portada queda como en una visita normal.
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
      // Si la página ya cambió (View Transitions), el resultado llega tarde y no se aplica.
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
