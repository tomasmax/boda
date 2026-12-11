// Controller for the RSVP flow (/rsvp?c=CODE). Vanilla TS.
// Mounted with onPage (scripts/page.ts) and reads location.search inside init.
import { fetchInvitation, rsvpNotConfigured, submitRsvp } from '../lib/rsvp-api';
import type { ApiContext, ApiResponse, Invitation, ResponseBody, RsvpPayload } from '../lib/rsvp-api';
import { isValidOptionalEmail } from '../lib/rsvp-email';
import { initialPeople, sentPeople } from '../lib/rsvp-people';
import { busFrom, transportFrom } from '../lib/rsvp-transport';
import type { PersonState } from '../lib/rsvp-people';
import { withBase } from '../lib/url';
import { onPage } from './page';

// Drafts saved before the companion toggle have no `coming` or `named`: coming defaults to true.
type PersonDraft = PersonState;
interface Draft {
  attending: string;
  people: PersonDraft[];
  transport: string;
  lodging: string;
  song: string;
  messageYes: string;
  messageNo: string;
  email: string;
  step: number;
}

/** Steps of the form. "No" skips Personas (see skipping()). */
const STEPS = ['Asistencia', 'Personas', 'Resumen'];
const LAST_STEP = 3;
const MENU: Record<string, string> = { adulto: 'Adulto', infantil: 'Infantil', vegetariano: 'Vegetariano' };
const TRANSPORT: Record<string, string> = {
  ida: 'Sí · Solo ida',
  vuelta: 'Sí · Solo vuelta',
  ambos: 'Sí · Ida y vuelta',
  no: 'No',
};
/** Private weekend page. Only linked after a submission with weekend:true (see send). */
const WEEKEND_HREF = withBase('fds-jmv3bkvv/');
const ERR_COPY: Record<string, string> = {
  not_found: 'No encontramos su invitación. Revisen el enlace que les enviamos.',
  invalid: 'Algún dato no encaja. Revisen los campos marcados.',
  rate_limited: 'Vuelvan a intentarlo en un momento.',
  busy: 'Vuelvan a intentarlo en un momento.',
  server: 'Algo ha fallado de nuestro lado. Vuelvan a intentarlo en un momento.',
  network: 'No hemos podido enviarlo. Sus respuestas siguen guardadas: inténtenlo de nuevo.',
  timeout: 'No hemos podido enviarlo. Sus respuestas siguen guardadas: inténtenlo de nuevo.',
};

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-rsvp]');
  if (!root) return;
  return mount(root);
});

const emptyDraft = (inv: Invitation): Draft => ({
  attending: '',
  people: initialPeople(inv, null),
  transport: '',
  lodging: '',
  song: '',
  messageYes: '',
  messageNo: '',
  email: '',
  step: 1,
});

function draftFrom(r: ResponseBody, inv: Invitation): Draft {
  return {
    ...emptyDraft(inv),
    attending: r.attending ? 'yes' : 'no',
    people: initialPeople(inv, r),
    transport: r.attending ? (r.transport ?? '') : '',
    lodging: r.lodging ?? '',
    song: r.song ?? '',
    messageYes: r.attending ? (r.message ?? '') : '',
    messageNo: r.attending ? '' : (r.message ?? ''),
    email: r.email ?? '',
    step: LAST_STEP,
  };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function mount(root: HTMLElement): () => void {
  const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = root) => r.querySelector<T>(s)!;
  const $$ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = root) =>
    Array.from(r.querySelectorAll<T>(s));
  const form = $<HTMLFormElement>('[data-form]');
  const lookupForm = $<HTMLFormElement>('[data-lookup]');
  const lookupInput = $<HTMLInputElement>('#rsvp-code');
  const personsEl = $('[data-persons]');
  const tpl = $<HTMLTemplateElement>('[data-person-tpl]');
  const addBtn = $<HTMLButtonElement>('[data-add]');
  const addNote = $('[data-add-note]');
  const submitBtn = $<HTMLButtonElement>('[data-submit]');
  const backBtn = $<HTMLButtonElement>('[data-back]');
  const homeLink = $('[data-home]');
  const bars = $$('.progress__bar li');
  const label = $('[data-progress-label]');
  const greeting = $('[data-greeting]');
  const existingNote = $('[data-existing-note]');
  const errSummary = $('[data-error-summary]');
  const errList = $('[data-error-list]');
  const alertBox = $('[data-form-alert]');
  const whenNo = $('[data-when-no]');
  const draftNote = $('[data-draft-note]');
  const summaryBox = $('[data-summary]');
  const status = $('[data-status]');
  const steps = $$('[data-step]', form);
  const code = (new URLSearchParams(location.search).get('c') ?? '').trim().toUpperCase();
  const draftKey = `rsvp-draft-${code}`;
  // Deadline from site.md, passed by rsvp.astro as data-deadline.
  const ctx: ApiContext = { deadline: root.dataset.deadline ?? '' };

  let alive = true;
  let uid = 0;
  let step = 1;
  let inv: Invitation | null = null;
  let existing = false;
  let lastResponse: ResponseBody | null = null;
  let busy = false;
  let lastPayload: RsvpPayload | null = null;
  let loaderTimer = 0;
  let saveTimer = 0;
  let loadToken = 0;

  const say = (msg: string) => {
    status.textContent = msg;
  };

  function setView(name: string, focus = false) {
    for (const v of $$('[data-view]')) v.hidden = v.dataset.view !== name;
    const target = $(`[data-view="${name}"]`);
    target.classList.remove('is-enter');
    void target.offsetWidth;
    target.classList.add('is-enter');
    if (focus) $('[data-focus-title]', target).focus();
  }

  // ----- People -----
  const cards = () => $$('[data-person]', personsEl);
  const attending = () => form.querySelector<HTMLInputElement>('input[name="attending"]:checked')?.value ?? '';
  // With "No" there are no people or logistics steps: only attendance and summary.
  const skipping = () => attending() === 'no';

  const checkedIn = (name: string) =>
    form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';

  /** The principal (first card) always comes; a companion comes unless marked "No viene". */
  const isComing = (card: HTMLElement, i: number) =>
    i === 0 || card.querySelector<HTMLInputElement>('[data-coming-field] input:checked')?.value !== 'no';

  function addCard(p: PersonDraft) {
    const frag = tpl.content.cloneNode(true) as DocumentFragment;
    const card = frag.querySelector<HTMLElement>('[data-person]')!;
    const id = ++uid;
    const name = card.querySelector<HTMLInputElement>('[data-name]')!;
    const allergies = card.querySelector<HTMLInputElement>('[data-allergies]')!;
    const allergiesHint = card.querySelector<HTMLElement>('[data-allergies-hint]')!;
    name.id = `n${id}`;
    name.value = p.fullName;
    card.querySelector<HTMLLabelElement>('[data-label-name]')!.htmlFor = name.id;
    allergies.id = `a${id}`;
    allergies.value = p.allergies;
    allergiesHint.id = `h${id}`;
    allergies.setAttribute('aria-describedby', allergiesHint.id);
    card.querySelector<HTMLLabelElement>('[data-label-allergies]')!.htmlFor = allergies.id;
    card.querySelectorAll<HTMLInputElement>('[data-field="menu"] input').forEach((r) => {
      r.name = `m${id}`;
      r.checked = r.value === p.menu;
    });
    card.querySelectorAll<HTMLInputElement>('[data-coming-field] input').forEach((r) => {
      r.name = `c${id}`;
      r.checked = r.value === (p.coming === false ? 'no' : 'si');
    });
    card.dataset.named = p.named ? '1' : '';
    personsEl.append(frag);
  }

  function updatePersons() {
    const list = cards();
    const max = inv?.maxCompanions ?? 0;
    const companions = list.length - 1;
    list.forEach((card, i) => {
      const coming = isComing(card, i);
      card.dataset.role = i ? 'acompanante' : 'principal';
      card.querySelector('[data-person-title]')!.textContent = i ? `Acompañante ${i}` : 'Invitado principal';
      card.querySelector<HTMLElement>('[data-coming-field]')!.hidden = i === 0;
      card.querySelector<HTMLElement>('[data-person-details]')!.hidden = !coming;
      const rm = card.querySelector<HTMLButtonElement>('[data-remove]')!;
      // Named companions are never removed: they can only be marked "No viene".
      rm.hidden = i === 0 || card.dataset.named === '1';
      const who = card.querySelector<HTMLInputElement>('[data-name]')!.value.trim() || `acompañante ${i}`;
      rm.setAttribute('aria-label', `Quitar a ${who}`);
    });
    // Every companion card counts against maxCompanions, coming or not.
    const left = max - companions;
    addBtn.hidden = max === 0 || left <= 0;
    addNote.textContent =
      max === 0
        ? ''
        : left <= 0
          ? 'Ya han añadido a todas las personas de su invitación.'
          : `Pueden añadir hasta ${left} ${left === 1 ? 'acompañante más' : 'acompañantes más'}.`;
  }

  function renderPersons(list: PersonDraft[]) {
    cards().forEach((c) => c.remove());
    const people = list.length
      ? list
      : [{ fullName: inv?.primaryGuest ?? '', menu: 'adulto', allergies: '', coming: true, named: false }];
    people.slice(0, (inv?.maxCompanions ?? 0) + 1).forEach(addCard);
    updatePersons();
  }

  /** Shows the trip question only when the bus is needed. */
  function syncTransport() {
    $('[data-trip]', form).hidden = checkedIn('bus') !== 'si';
  }

  // ----- Reading and writing the form -----
  function read(): Draft {
    return {
      attending: attending(),
      people: cards().map((c, i) => ({
        fullName: c.querySelector<HTMLInputElement>('[data-name]')!.value,
        menu: c.querySelector<HTMLInputElement>('[data-field="menu"] input:checked')?.value ?? 'adulto',
        allergies: c.querySelector<HTMLInputElement>('[data-allergies]')!.value,
        coming: isComing(c, i),
        named: c.dataset.named === '1',
      })),
      transport: transportFrom(checkedIn('bus'), checkedIn('trip')),
      lodging: $<HTMLInputElement>('#lodging').value,
      song: $<HTMLInputElement>('#song').value,
      messageYes: $<HTMLTextAreaElement>('#msg-yes').value,
      messageNo: $<HTMLTextAreaElement>('#msg-no').value,
      email: $<HTMLInputElement>('#email').value,
      step,
    };
  }

  function write(d: Draft) {
    form
      .querySelectorAll<HTMLInputElement>('input[name="attending"]')
      .forEach((r) => (r.checked = r.value === d.attending));
    renderPersons(d.people);
    const { bus, trip } = busFrom(d.transport);
    form.querySelectorAll<HTMLInputElement>('input[name="bus"]').forEach((r) => (r.checked = r.value === bus));
    form.querySelectorAll<HTMLInputElement>('input[name="trip"]').forEach((r) => (r.checked = r.value === trip));
    syncTransport();
    $<HTMLInputElement>('#lodging').value = d.lodging;
    $<HTMLInputElement>('#song').value = d.song;
    $<HTMLTextAreaElement>('#msg-yes').value = d.messageYes;
    $<HTMLTextAreaElement>('#msg-no').value = d.messageNo;
    $<HTMLInputElement>('#email').value = d.email ?? '';
    // The optional extras stay collapsed unless they already hold something or the bus is taken
    // (where they stay decides the stops).
    const takesBus = busFrom(d.transport).bus === 'si';
    $<HTMLDetailsElement>('[data-more]').open = !!(d.lodging || d.song || d.messageYes || takesBus);
  }

  // ----- Validation -----
  function msgFor(f: HTMLElement): string | null {
    const kind = f.dataset.field;
    if (kind === 'attending') return attending() ? null : 'Elijan una opción para seguir.';
    if (kind === 'transport') {
      return transportFrom(checkedIn('bus'), checkedIn('trip')) ? null : 'Elijan si necesitan autobús.';
    }
    // The "¿Viene?" choice always has a value (radio), so it never fails on its own.
    if (kind === 'coming') return null;
    if (kind === 'menu') return f.querySelector('input:checked') ? null : 'Elijan un menú para esta persona.';
    if (kind === 'email') {
      return isValidOptionalEmail(f.querySelector<HTMLInputElement>('input')!.value)
        ? null
        : 'Escriban un email válido, por ejemplo nombre@correo.com.';
    }
    const value = f.querySelector<HTMLInputElement>('input')!.value.trim();
    if (kind === 'code') return value.length === 6 ? null : 'Escriban los 6 caracteres de su código.';
    if (value.length >= 2) return null;
    return f.closest('[data-role="principal"]')
      ? 'Escriban nombre y apellidos.'
      : 'Escriban el nombre completo de esta persona.';
  }

  const hasErr = (f: HTMLElement) => !!f.querySelector(':scope > .error:not([hidden])');

  /**
   * Shows or hides a field's error. With announce, the message also goes to the aria-live region
   * (blur), so a screen reader announces it without moving focus.
   */
  let announceTimer: number | undefined;
  function setErr(f: HTMLElement, msg: string | null, announce = false) {
    const err = f.querySelector<HTMLElement>(':scope > .error')!;
    err.id ||= `e${++uid}`;
    err.textContent = msg ?? '';
    err.hidden = !msg;
    // A moment later, so it does not talk over the label of the field that just got focus.
    window.clearTimeout(announceTimer);
    if (announce && msg) announceTimer = window.setTimeout(() => say(`${contextOf(f)}. ${msg}`), 500);
    f.querySelectorAll<HTMLElement>('input, textarea').forEach((c) => {
      // The control's own description (e.g. its hint) is stored only once;
      // the error id is appended after it and removed without touching the rest.
      c.dataset.descBase ??= c.getAttribute('aria-describedby') ?? '';
      const base = c.dataset.descBase;
      if (msg) {
        c.setAttribute('aria-invalid', 'true');
        c.setAttribute('aria-describedby', [base, err.id].filter(Boolean).join(' '));
      } else {
        c.setAttribute('aria-invalid', 'false');
        if (base) c.setAttribute('aria-describedby', base);
        else c.removeAttribute('aria-describedby');
      }
    });
  }

  function contextOf(f: HTMLElement): string {
    const kind = f.dataset.field;
    if (kind === 'attending') return 'Asistencia';
    if (kind === 'transport') return 'Autobús';
    if (kind === 'code') return 'Código';
    if (kind === 'email') return 'Copia por email';
    const who = f.closest<HTMLElement>('[data-person]')!.querySelector('[data-person-title]')!.textContent;
    return `${who}: ${kind === 'name' ? 'nombre completo' : 'menú'}`;
  }

  /** Fields of one step that must pass before moving on. Cards marked "No viene" are not checked. */
  function validate(n: number): HTMLElement[] {
    const comingCards = cards().filter((c, i) => isComing(c, i));
    const fields =
      n === 1
        ? [$('[data-field="attending"]')]
        : n === 2
          ? [
              ...comingCards.flatMap((c) => $$('[data-field="name"], [data-field="menu"]', c)),
              $('[data-field="transport"]'),
            ]
          : n === 3
            ? [$('[data-field="email"]')]
            : [];
    const bad: HTMLElement[] = [];
    for (const f of fields) {
      const m = msgFor(f);
      setErr(f, m);
      if (m) bad.push(f);
    }
    return bad;
  }

  function showErrors(fields: HTMLElement[]) {
    errList.replaceChildren();
    for (const f of fields) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#';
      a.textContent = contextOf(f);
      a.addEventListener('click', (e) => {
        e.preventDefault();
        go(steps.findIndex((s) => s.contains(f)) + 1);
        f.querySelector<HTMLElement>('input, textarea')?.focus();
      });
      li.append(a);
      errList.append(li);
    }
    errSummary.hidden = fields.length === 0;
    if (fields.length) errSummary.focus();
  }

  // ----- Steps -----
  function renderProgress(n: number) {
    const order = skipping() ? [1, LAST_STEP] : [1, 2, LAST_STEP];
    bars.forEach((li, i) => {
      li.hidden = !order.includes(i + 1);
      li.classList.toggle('is-current', i === n - 1);
    });
    label.textContent = `Paso ${order.indexOf(n) + 1} de ${order.length} · ${STEPS[n - 1]}`;
  }

  function go(requested: number, opts: { focus?: boolean; back?: boolean } = {}) {
    // With "No" there is no Personas step: any jump to it lands on the summary.
    const n = skipping() && requested === 2 ? LAST_STEP : requested;
    step = n;
    steps.forEach((s, i) => (s.hidden = i !== n - 1));
    const cur = steps[n - 1];
    cur.classList.remove('is-enter-fwd', 'is-enter-back');
    void cur.offsetWidth;
    cur.classList.add(opts.back ? 'is-enter-back' : 'is-enter-fwd');
    renderProgress(n);
    homeLink.hidden = n !== 1;
    backBtn.hidden = n === 1;
    existingNote.hidden = !(existing && n === LAST_STEP);
    errSummary.hidden = true;
    alertBox.hidden = true;
    whenNo.hidden = attending() !== 'no';
    syncTransport();
    if (n === LAST_STEP) renderSummary(summaryBox, read(), true);
    actions();
    if (opts.focus !== false) $('.step__title', cur).focus();
    say(label.textContent!);
  }

  function actions() {
    submitBtn.textContent = busy
      ? 'Enviando…'
      : step === LAST_STEP
        ? existing
          ? 'Guardar cambios'
          : skipping()
            ? 'Enviar respuesta'
            : 'Confirmar asistencia'
        : 'Continuar';
    submitBtn.disabled = busy;
    submitBtn.setAttribute('aria-busy', String(busy));
    backBtn.disabled = busy;
  }

  // ----- Summary (template HTML with escaped values) -----
  function renderSummary(box: HTMLElement, d: Draft, editable: boolean) {
    const group = (title: string, n: number, rows: [string, string][], extra = '') => {
      const edit = editable
        ? `<button type="button" class="btn-text" data-goto="${n}">Editar<span class="visually-hidden"> ${title.toLowerCase()}</span></button>`
        : '';
      const dl = rows.map(([k, v]) => `<div class="summary__row"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
      return `<div class="summary__group"><div class="summary__head"><p class="summary__title">${title}</p>${edit}</div>${extra}<dl class="summary__list">${dl}</dl></div>`;
    };

    // On the editable summary the email has its own field right below, so it is not repeated here.
    const email = (d.email ?? '').trim();
    const emailRows: [string, string][] = !editable && email ? [['Email', email]] : [];
    if (d.attending !== 'yes') {
      const rows: [string, string][] = [['Respuesta', 'No podremos ir'], ...emailRows];
      if (d.messageNo.trim()) rows.push(['Mensaje', d.messageNo.trim()]);
      box.innerHTML = group('Asistencia', 1, rows);
      return;
    }
    const coming = sentPeople(d.people);
    const people = coming
      .map((p, i) => {
        const name = p.fullName.trim() || (i ? `Acompañante ${i}` : 'Invitado principal');
        const meta = `${MENU[p.menu]} · ${p.allergies.trim() ? `Alergias: ${p.allergies.trim()}` : 'Sin alergias'}`;
        return `<div class="summary__person"><p class="summary__person-name">${esc(name)}</p><p class="summary__person-meta">${esc(meta)}</p></div>`;
      })
      .join('');
    const notComing = d.people
      .filter((p) => !p.coming)
      .map((p) => p.fullName.trim() || 'Acompañante')
      .join(', ');
    const personRows: [string, string][] = notComing ? [['No vienen', notComing]] : [];
    const logistics: [string, string][] = [['Autobús', TRANSPORT[d.transport] ?? 'Sin indicar']];
    if (d.lodging.trim()) logistics.push(['Alojamiento', d.lodging.trim()]);
    if (d.song.trim()) logistics.push(['Canción', d.song.trim()]);
    if (d.messageYes.trim()) logistics.push(['Mensaje', d.messageYes.trim()]);
    box.innerHTML =
      group('Asistencia', 1, [['Respuesta', 'Sí, allí estaremos'], ...emailRows]) +
      group(coming.length > 1 ? 'Personas' : 'Persona', 2, personRows, people) +
      group('Logística', 2, logistics);
  }

  // ----- Draft -----
  function saveDraft() {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ v: 1, d: read() }));
      draftNote.hidden = false;
    } catch {
      /* no storage: the form keeps working */
    }
  }

  function queueSave() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveDraft, 400);
  }

  function loadDraft(): Draft | null {
    try {
      return (JSON.parse(localStorage.getItem(draftKey) ?? 'null') as { d?: Draft } | null)?.d ?? null;
    } catch {
      return null;
    }
  }

  function clearDraft() {
    window.clearTimeout(saveTimer);
    try {
      localStorage.removeItem(draftKey);
    } catch {
      /* nothing to clear */
    }
    draftNote.hidden = true;
  }

  // ----- Submission -----
  function payload(): RsvpPayload {
    const d = read();
    const yes = d.attending === 'yes';
    const p: RsvpPayload = {
      code,
      attending: yes,
      // Only the people who are coming (the principal first) are sent.
      people: yes
        ? sentPeople(d.people).map((x, i) => ({
            fullName: x.fullName.trim(),
            role: i ? 'acompanante' : 'principal',
            menu: x.menu as RsvpPayload['people'][number]['menu'],
            allergies: x.allergies.trim(),
          }))
        : [],
    };
    const opt = (k: 'lodging' | 'song' | 'message' | 'email', v: string) => {
      if (v.trim()) p[k] = v.trim();
    };
    opt('email', d.email ?? '');
    if (yes) {
      p.transport = d.transport as RsvpPayload['transport'];
      opt('lodging', d.lodging);
      opt('song', d.song);
      opt('message', d.messageYes);
    } else {
      opt('message', d.messageNo);
    }
    return p;
  }

  function showAlert(msg: string, retry?: () => void) {
    alertBox.replaceChildren();
    const p = document.createElement('p');
    p.textContent = msg;
    alertBox.append(p);
    if (retry) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn--secondary';
      b.textContent = 'Reintentar envío';
      b.addEventListener('click', retry);
      alertBox.append(b);
    }
    alertBox.hidden = false;
    alertBox.focus();
  }

  // Shown under the actions when a submission takes a while (Apps Script sometimes stalls for ~30 s).
  const slowHint = document.createElement('p');
  slowHint.className = 'slow-hint';
  slowHint.setAttribute('role', 'status');
  slowHint.hidden = true;
  slowHint.textContent = 'Puede tardar unos segundos. No cierren la página.';
  alertBox.before(slowHint);
  const SLOW_HINT_MS = 5000;
  const BUSY_RETRY_MS = 2000;

  const sameNames = (a: ResponseBody, b: ResponseBody) =>
    a.attending === b.attending &&
    a.people.map((x) => x.fullName.trim()).join('|') === b.people.map((x) => x.fullName.trim()).join('|');

  /**
   * After a network error or timeout the response may still have been saved (the request reached the
   * script and only the reply was lost). Look the invitation up again and treat a matching response as saved.
   */
  async function confirmSaved(p: RsvpPayload): Promise<boolean> {
    const res = await fetchInvitation(p.code, ctx);
    return 'invitation' in res && !!res.response && sameNames(res.response, p);
  }

  function onSaved(p: RsvpPayload, weekend: boolean) {
    clearDraft();
    renderSummary($('[data-success-summary]'), read(), false);
    $('[data-ics]').hidden = !p.attending;
    $('[data-weekend]').hidden = !weekend;
    // The link to the private page only exists after a submission with weekend:true.
    if (weekend) $<HTMLAnchorElement>('[data-weekend-link]').href = WEEKEND_HREF;
    existing = true;
    lastResponse = {
      attending: p.attending,
      people: p.people,
      transport: p.transport,
      lodging: p.lodging,
      song: p.song,
      message: p.message,
      email: p.email,
    };
    setView('success', true);
    say('Hemos recibido su respuesta.');
  }

  async function send(p: RsvpPayload) {
    if (busy) return;
    busy = true;
    lastPayload = p;
    actions();
    alertBox.hidden = true;
    const hintTimer = window.setTimeout(() => (slowHint.hidden = false), SLOW_HINT_MS);
    let res = await submitRsvp(p, ctx);
    // "busy": another submission held the sheet lock for 10 s. Nothing was saved, so retry once quietly.
    if (alive && !res.ok && res.error === 'busy') {
      await new Promise((r) => window.setTimeout(r, BUSY_RETRY_MS));
      if (alive) res = await submitRsvp(p, ctx);
    }
    if (alive && !res.ok && (res.error === 'network' || res.error === 'timeout') && (await confirmSaved(p))) {
      res = { ok: true, savedAt: new Date().toISOString(), weekend: !!inv?.weekend && p.attending };
    }
    window.clearTimeout(hintTimer);
    slowHint.hidden = true;
    if (!alive) return;
    busy = false;
    actions();

    if ('savedAt' in res) return onSaved(p, res.weekend);
    if (!res.ok) {
      if (res.error === 'closed') {
        $('[data-closed-summary]').hidden = true;
        return setView('closed', true);
      }
      const retryable =
        res.error === 'network' || res.error === 'timeout' || res.error === 'server' || res.error === 'busy';
      const retry = retryable ? () => lastPayload && send(lastPayload) : undefined;
      showAlert(ERR_COPY[res.error] ?? ERR_COPY.invalid, retry);
    }
  }

  // ----- Loading -----
  function applyInvitation(res: { invitation: Invitation; closed: boolean; response: ResponseBody | null }) {
    inv = res.invitation;
    lastResponse = res.response;
    greeting.textContent = `Hola, ${inv.name}`;
    $('[data-closed-greeting]').textContent = greeting.textContent;

    if (res.closed) {
      $('[data-closed-summary]').hidden = !res.response;
      if (res.response) renderSummary($('[data-closed-body]'), draftFrom(res.response, inv), false);
      setView('closed', true);
      return;
    }
    existing = !!res.response;
    write(res.response ? draftFrom(res.response, inv) : emptyDraft(inv));
    let start = existing ? LAST_STEP : 1;
    const saved = loadDraft();
    if (saved) {
      write(saved);
      draftNote.hidden = false;
      // Drafts saved with the old four steps (step 4 = summary) land on the last step.
      if (!existing) start = Math.min(Math.max(saved.step || 1, 1), LAST_STEP);
    }
    setView('form');
    go(start, { focus: false });
  }

  async function load() {
    const token = ++loadToken;
    // Production without an API yet: nothing to look up, "Muy pronto" is shown (with or without a code).
    if (rsvpNotConfigured()) return setView('soon', true);
    if (!code) {
      lookupInput.value = code;
      return setView('lookup');
    }
    window.clearTimeout(loaderTimer);
    loaderTimer = window.setTimeout(() => {
      if (alive && token === loadToken) setView('loading');
    }, 300);
    const res: ApiResponse = await fetchInvitation(code, ctx);
    if (!alive || token !== loadToken) return;
    window.clearTimeout(loaderTimer);
    if (res.ok && 'invitation' in res) return applyInvitation(res);
    if (!res.ok && res.error === 'not_found') {
      lookupInput.value = code;
      return setView('lookup');
    }
    setView('error', true);
  }

  // ----- Events -----
  const blurCheck = (e: FocusEvent) => {
    const f = (e.target as HTMLElement).closest<HTMLElement>('[data-field]');
    if (!f || (e.relatedTarget && f.contains(e.relatedTarget as Node))) return;
    setErr(f, msgFor(f), true);
  };
  const fixCheck = (e: Event) => {
    const f = (e.target as HTMLElement).closest<HTMLElement>('[data-field]');
    if (f && hasErr(f) && !msgFor(f)) setErr(f, null);
  };

  form.addEventListener('focusout', blurCheck);
  lookupForm.addEventListener('focusout', blurCheck);
  form.addEventListener('focusin', (e) => {
    const f = (e.target as HTMLElement).closest<HTMLElement>('[data-field]');
    if (f && hasErr(f)) setErr(f, null);
  });
  form.addEventListener('input', (e) => {
    fixCheck(e);
    if ((e.target as HTMLElement).matches('[data-name]')) updatePersons();
    queueSave();
  });
  form.addEventListener('change', (e) => {
    fixCheck(e);
    const target = e.target as HTMLElement;
    const name = target.getAttribute('name');
    if (name === 'attending') {
      whenNo.hidden = attending() !== 'no';
      renderProgress(step);
      actions();
    }
    if (name === 'bus') {
      syncTransport();
      // Taking the bus: open "¿Algo más?" so they can say where they stay (it decides the stops).
      if (checkedIn('bus') === 'si') $<HTMLDetailsElement>('[data-more]').open = true;
    }
    if (target.closest('[data-coming-field]')) updatePersons();
    queueSave();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) return;
    if (step < LAST_STEP) {
      const bad = validate(step);
      if (bad.length) return showErrors(bad);
      return go(step + 1);
    }
    // With "No" only attendance and the summary count; with "Sí" every step is checked.
    for (const n of skipping() ? [1, LAST_STEP] : [1, 2, LAST_STEP]) {
      const bad = validate(n);
      if (bad.length) {
        go(n);
        return showErrors(bad);
      }
    }
    void send(payload());
  });

  backBtn.addEventListener('click', () =>
    go(step === LAST_STEP && skipping() ? 1 : Math.max(1, step - 1), { back: true }),
  );

  addBtn.addEventListener('click', () => {
    addCard({ fullName: '', menu: 'adulto', allergies: '', coming: true, named: false });
    updatePersons();
    cards().at(-1)!.querySelector<HTMLInputElement>('[data-name]')!.focus();
    queueSave();
  });

  personsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-remove]');
    if (!btn) return;
    btn.closest('[data-person]')!.remove();
    updatePersons();
    (addBtn.hidden ? cards()[0].querySelector<HTMLInputElement>('[data-name]')! : addBtn).focus();
    say('Acompañante quitado.');
    queueSave();
  });

  form.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-goto]');
    if (b) go(Number(b.dataset.goto));
  });

  $('[data-discard]').addEventListener('click', () => {
    clearDraft();
    if (!inv) return;
    write(lastResponse ? draftFrom(lastResponse, inv) : emptyDraft(inv));
    go(existing ? LAST_STEP : 1, { focus: false });
    say('Borrador descartado.');
  });

  lookupForm.addEventListener('input', fixCheck);
  lookupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const lookupField = $('[data-field="code"]', lookupForm);
    const m = msgFor(lookupField);
    setErr(lookupField, m);
    if (m) return lookupInput.focus();
    location.assign(`${withBase('rsvp/')}?c=${encodeURIComponent(lookupInput.value.trim().toUpperCase())}`);
  });

  $('[data-retry]').addEventListener('click', () => void load());
  $('[data-edit]').addEventListener('click', () => {
    existing = true;
    setView('form');
    go(LAST_STEP);
  });
  $('[data-ics]').addEventListener('click', () => {
    void import('../lib/rsvp-ics').then((m) => m.downloadIcs(code));
  });

  void load();

  return () => {
    alive = false;
    window.clearTimeout(loaderTimer);
    window.clearTimeout(saveTimer);
  };
}
