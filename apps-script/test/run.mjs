// Local tests for apps-script/Code.gs. Run: node apps-script/test/run.mjs
// Loads Code.gs into a vm context with in-memory mocks of the Apps Script globals.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = path.dirname(fileURLToPath(import.meta.url));
const CODE = fs.readFileSync(path.join(here, '..', 'Code.gs'), 'utf8');
const TEMPLATE = path.join(here, '..', '..', 'sheet-template');

// ------------------------------------------------------------------ mocks

class Range {
  constructor(sh, r, c, nr = 1, nc = 1) {
    Object.assign(this, { sh, r, c, nr, nc });
  }
  _cell(i, j) {
    const row = this.sh.grid[this.r + i - 1];
    const v = row ? row[this.c + j - 1] : undefined;
    return v === undefined ? '' : v;
  }
  getValues() {
    return Array.from({ length: this.nr }, (_, i) => Array.from({ length: this.nc }, (_, j) => this._cell(i, j)));
  }
  getValue() {
    return this.getValues()[0][0];
  }
  _write(arr) {
    arr.forEach((row, i) =>
      row.forEach((v, j) => {
        const r = this.r + i - 1,
          c = this.c + j - 1;
        while (this.sh.grid.length <= r) this.sh.grid.push([]);
        const line = this.sh.grid[r];
        while (line.length <= c) line.push('');
        line[c] = v;
      }),
    );
    return this;
  }
  setValue(v) {
    if (this.sh.failRetire && v === 'no') throw new Error('retire failed'); // test hook
    return this._write([[v]]);
  }
  setValues(a) {
    if (this.sh.failAppend) throw new Error('append failed'); // test hook
    return this._write(a);
  }
  clearContent() {
    for (let i = 0; i < this.nr; i++)
      for (let j = 0; j < this.nc; j++) {
        const row = this.sh.grid[this.r + i - 1];
        if (row && this.c + j - 1 < row.length) row[this.c + j - 1] = '';
      }
    return this;
  }
  setFormula(f) {
    return this._write([[f]]);
  }
  setFormulas(a) {
    return this._write(a);
  }
  setDataValidation(rule) {
    this.sh.validations.push({ r: this.r, c: this.c, nr: this.nr, rule });
    return this;
  }
  setFontWeight() {
    return this;
  }
}

class Sheet {
  constructor(name, rows = []) {
    this.name = name;
    this.grid = rows.map((r) => r.slice());
    this.validations = [];
    this.frozen = 0;
  }
  getRange(r, c, nr = 1, nc = 1) {
    return new Range(this, r, c, nr, nc);
  }
  getLastRow() {
    let last = 0;
    this.grid.forEach((row, i) => {
      if (row.some((v) => v !== '' && v != null)) last = i + 1;
    });
    return last;
  }
  getLastColumn() {
    let w = 0;
    this.grid.forEach((row) => {
      for (let j = row.length - 1; j >= 0; j--)
        if (row[j] !== '') {
          w = Math.max(w, j + 1);
          break;
        }
    });
    return w;
  }
  getDataRange() {
    return new Range(this, 1, 1, this.getLastRow() || 1, this.getLastColumn() || 1);
  }
  setFrozenRows(n) {
    this.frozen = n;
  }
  clear() {
    this.grid = [];
  }
}

class Spreadsheet {
  constructor() {
    this.sheets = new Map();
  }
  getSheetByName(n) {
    return this.sheets.get(n) || null;
  }
  getUrl() {
    return 'https://docs.google.com/spreadsheets/d/TEST';
  }
  insertSheet(n) {
    const s = new Sheet(n);
    this.sheets.set(n, s);
    return s;
  }
}

function tzOffsetMinutes(d, tz) {
  const p = partsIn(d, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return (asUtc - Math.floor(d.getTime() / 1000) * 1000) / 60000;
}

function partsIn(d, tz) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const out = {};
  for (const part of f.formatToParts(d)) out[part.type] = Number(part.value);
  return out;
}

function formatDate(d, tz, pattern) {
  const p = partsIn(d, tz);
  const off = tzOffsetMinutes(d, tz);
  const sign = off >= 0 ? '+' : '-';
  const abs = Math.abs(off);
  const two = (n) => String(n).padStart(2, '0');
  const tokens = {
    yyyy: String(p.year),
    MM: two(p.month),
    dd: two(p.day),
    HH: two(p.hour),
    mm: two(p.minute),
    ss: two(p.second),
    XXX: `${sign}${two(Math.floor(abs / 60))}:${two(abs % 60)}`,
  };
  return pattern.replace(/'([^']*)'|yyyy|MM|dd|HH|mm|ss|XXX/g, (m, lit) => (lit !== undefined ? lit : tokens[m]));
}

function makeDate(state) {
  const Real = Date;
  return class FakeDate extends Real {
    constructor(...args) {
      if (args.length === 0) super(state.now);
      else super(...args);
    }
    static now() {
      return state.now;
    }
  };
}

// Splits one CSV line; double-quoted fields may contain commas ("Luis Prueba, Marta Prueba").
function splitCsv(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

function parseCsv(file) {
  return fs
    .readFileSync(path.join(TEMPLATE, file), 'utf8')
    .trim()
    .split('\n')
    .map((line) => splitCsv(line).map((v) => (/^\d+$/.test(v) ? Number(v) : v)));
}

function makeEnv(opts = {}) {
  const state = {
    now: Date.parse('2027-02-01T18:00:00+01:00'),
    props: { NOTIFY_TO: 'a@x.com, b@y.com' },
    quota: 100,
    mailFail: false,
    outbox: [],
    lockAvailable: true,
    locks: 0,
    released: 0,
    alerts: [],
    errors: [],
    cache: new Map(),
    menu: [], // [label, function] pairs added through the Boda menu
    ...opts,
  };
  const ss = new Spreadsheet();
  ss.insertSheet('Invitaciones').grid = parseCsv('invitaciones.csv');
  ss.insertSheet('Respuestas').grid = parseCsv('respuestas.csv');
  if (opts.noEmailColumn) {
    // Sheet created before the email column existed: drop that column from every row.
    const g = ss.getSheetByName('Respuestas').grid;
    const idx = g[0].indexOf('email');
    g.forEach((r) => r.splice(idx, 1));
  }
  if (opts.noCompanionsColumn) {
    // Sheet created before named companions existed: drop the acompanantes column from Invitaciones.
    const g = ss.getSheetByName('Invitaciones').grid;
    const idx = g[0].indexOf('acompanantes');
    g.forEach((r) => r.splice(idx, 1));
  }
  if (opts.reverseHeaders) {
    ss.getSheetByName('Invitaciones').grid.forEach((r) => r.reverse());
    ss.getSheetByName('Respuestas').grid.forEach((r) => r.reverse());
  }
  const DateClass = makeDate(state);
  const builder = {
    requireValueInList() {
      return this;
    },
    requireNumberBetween() {
      return this;
    },
    setAllowInvalid() {
      return this;
    },
    build() {
      return {};
    },
  };
  const uiChain = {
    addItem(label, fn) {
      state.menu.push([label, fn]);
      return uiChain;
    },
    addToUi() {},
  };
  const ctx = {
    console: { log() {}, warn() {}, error: (...a) => state.errors.push(a.join(' ')) },
    Date: DateClass,
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss,
      getUi: () => ({ alert: (m) => state.alerts.push(m), createMenu: () => uiChain }),
      newDataValidation: () => builder,
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput(text) {
        return {
          setMimeType() {
            return this;
          },
          getContent: () => text,
        };
      },
    },
    LockService: {
      getScriptLock: () => ({
        tryLock() {
          state.locks++;
          return state.lockAvailable;
        },
        releaseLock() {
          state.released++;
        },
      }),
    },
    CacheService: {
      getScriptCache: () => {
        if (state.cacheFail) throw new Error('cache down');
        return {
          get: (k) => (state.cache.has(k) ? state.cache.get(k) : null),
          put: (k, v) => state.cache.set(k, String(v)),
        };
      },
    },
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: (k) => (k in state.props ? state.props[k] : null) }),
    },
    MailApp: {
      sendEmail(o) {
        if (state.mailFail) throw new Error('boom');
        state.outbox.push(o);
      },
      getRemainingDailyQuota: () => state.quota,
    },
    Utilities: {
      formatDate,
      newBlob: (content, type, name) => ({ content, type, name }),
    },
    Session: { getScriptTimeZone: () => 'Europe/Madrid' },
  };
  vm.createContext(ctx);
  vm.runInContext(opts.source || CODE, ctx, { filename: 'Code.gs' });
  return { ctx, ss, state };
}

// ------------------------------------------------------------------ helpers

const json = (out) => JSON.parse(out.getContent());
const get = (env, code) => json(env.ctx.doGet({ parameter: { code: code } }));
const post = (env, body) =>
  json(
    env.ctx.doPost({
      postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) },
    }),
  );
function rows(env, name) {
  const g = env.ss.getSheetByName(name).grid;
  const head = g[0];
  return g
    .slice(1)
    .filter((r) => r.some((v) => v !== ''))
    .map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] === undefined ? '' : r[i]])));
}
const yes2 = (code = 'TEST02') => ({
  code,
  attending: true,
  people: [
    { fullName: 'Ana Pérez Ruiz', role: 'principal', menu: 'adulto', allergies: '' },
    { fullName: 'Pablo Ruiz', role: 'acompanante', menu: 'vegetariano', allergies: 'frutos secos' },
  ],
  transport: 'ambos',
  lodging: 'Hotel en Cardona',
  song: 'September - Earth, Wind & Fire',
  message: '¡Qué ganas!',
});
const yes1 = (code = 'TEST02') => ({
  code,
  attending: true,
  people: [{ fullName: 'Ana Pérez Ruiz', role: 'principal', menu: 'adulto', allergies: '' }],
  transport: 'ida',
});
const no3 = (code = 'TEST03') => ({ code, attending: false, people: [], transport: 'no', message: 'Lo sentimos' });

// ------------------------------------------------------------------ tests

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

test('GET found: invitation shape, closed=false, response=null', () => {
  const env = makeEnv();
  const r = get(env, 'TEST01');
  assert.equal(r.ok, true);
  assert.deepEqual(r.invitation, {
    code: 'TEST01',
    name: 'Familia de prueba 0',
    primaryGuest: 'Juan García',
    companions: [],
    maxCompanions: 0,
    weekend: false,
  });
  assert.equal(r.closed, false);
  assert.equal(r.deadline, '2027-04-30T23:59:00+02:00');
  assert.equal(r.response, null);
});

test('GET is case-insensitive and trims; weekend and maxCompanions parsed', () => {
  const env = makeEnv();
  const r = get(env, '  test02 ');
  assert.equal(r.ok, true);
  assert.equal(r.invitation.code, 'TEST02');
  assert.equal(r.invitation.maxCompanions, 1);
  assert.equal(r.invitation.weekend, true);
});

test('GET unknown or missing code: not_found', () => {
  const env = makeEnv();
  assert.deepEqual(get(env, 'NOPE00'), { ok: false, error: 'not_found' });
  assert.deepEqual(json(env.ctx.doGet({ parameter: {} })), { ok: false, error: 'not_found' });
});

test('GET ?ping=1 returns ok and now in Madrid offset', () => {
  const env = makeEnv();
  const r = json(env.ctx.doGet({ parameter: { ping: '1' } }));
  assert.equal(r.ok, true);
  assert.equal(r.now, '2027-02-01T18:00:00+01:00');
});

test('POST valid yes with 2 people: saved, two rows, Madrid timestamp, weekend', () => {
  const env = makeEnv();
  const r = post(env, yes2());
  assert.equal(r.ok, true);
  assert.equal(r.savedAt, '2027-02-01T18:00:00+01:00');
  assert.equal(r.weekend, true);
  const resp = rows(env, 'Respuestas');
  assert.equal(resp.length, 2);
  assert.equal(resp[0].codigo, 'TEST02');
  assert.equal(resp[0].version, 1);
  assert.equal(resp[0].asiste, 'sí');
  assert.equal(resp[0].rol, 'principal');
  assert.equal(resp[1].rol, 'acompanante');
  assert.equal(resp[1].menu, 'vegetariano');
  assert.equal(resp[1].vigente, 'sí');
  assert.equal(resp[0].fecha, '01/02/2027 18:00');
  assert.equal(resp[0].transporte, 'ambos');
});

test('POST no: one row with empty person fields, transport no', () => {
  const env = makeEnv();
  const r = post(env, no3());
  assert.equal(r.ok, true);
  const resp = rows(env, 'Respuestas');
  assert.equal(resp.length, 1);
  assert.equal(resp[0].asiste, 'no');
  assert.equal(resp[0].nombre_completo, '');
  assert.equal(resp[0].transporte, 'no');
  assert.equal(resp[0].mensaje, 'Lo sentimos');
  const g = get(env, 'TEST03');
  assert.equal(g.response.attending, false);
  assert.deepEqual(g.response.people, []);
});

test('POST too many companions (TEST02 allows 1): invalid, details people', () => {
  const env = makeEnv();
  const body = yes2();
  body.people.push({ fullName: 'Tercera Persona', role: 'acompanante', menu: 'infantil', allergies: '' });
  assert.deepEqual(post(env, body), { ok: false, error: 'invalid', details: 'people' });
  assert.equal(rows(env, 'Respuestas').length, 0);
});

test('POST bad menu: invalid, details people[1].menu', () => {
  const env = makeEnv();
  const body = yes2();
  body.people[1].menu = 'pescado';
  assert.deepEqual(post(env, body), { ok: false, error: 'invalid', details: 'people[1].menu' });
});

test('POST validation: missing transport, wrong role, short name, long lodging, bad JSON', () => {
  const env = makeEnv();
  let b = yes2();
  delete b.transport;
  assert.equal(post(env, b).details, 'transport');
  b = yes2();
  b.people[1].role = 'principal';
  assert.equal(post(env, b).details, 'people[1].role');
  b = yes2();
  b.people[0].fullName = 'A';
  assert.equal(post(env, b).details, 'people[0].fullName');
  b = yes2();
  b.lodging = 'x'.repeat(201);
  assert.equal(post(env, b).details, 'lodging');
  assert.deepEqual(post(env, '{not json'), { ok: false, error: 'invalid' });
});

test('POST unknown code: not_found', () => {
  const env = makeEnv();
  assert.deepEqual(post(env, { ...yes2(), code: 'ZZZZ99' }), { ok: false, error: 'not_found' });
});

test('POST formula injection: leading = + - @ are stored with a leading apostrophe', () => {
  const env = makeEnv();
  const body = yes2();
  body.people[0].fullName = '=HYPERLINK("http://evil.example","clic aqui")';
  body.song = '+34 600 000';
  body.message = '@SUM(1+1)';
  assert.equal(post(env, body).ok, true);
  const r = rows(env, 'Respuestas')[0];
  assert.equal(r.nombre_completo, `'=HYPERLINK("http://evil.example","clic aqui")`);
  assert.equal(r.cancion, "'+34 600 000");
  assert.equal(r.mensaje, "'@SUM(1+1)");
});

test('POST sanitizes: control chars removed, whitespace collapsed and trimmed', () => {
  const env = makeEnv();
  const body = yes2();
  body.people[0].fullName = '  Ana\t\x07  Pérez' + String.fromCharCode(0x200b) + '   Ruiz  ';
  assert.equal(post(env, body).ok, true);
  assert.equal(rows(env, 'Respuestas')[0].nombre_completo, 'Ana Pérez Ruiz');
});

test('append throws: the previous version stays vigente and is what GET shows', () => {
  const env = makeEnv();
  assert.equal(post(env, yes2()).ok, true);
  env.ss.getSheetByName('Respuestas').failAppend = true;
  assert.deepEqual(post(env, yes1()), { ok: false, error: 'server' });
  const resp = rows(env, 'Respuestas');
  assert.equal(resp.length, 2);
  assert.deepEqual(
    resp.map((r) => r.vigente),
    ['sí', 'sí'],
  );
  assert.deepEqual(
    resp.map((r) => r.version),
    [1, 1],
  );
  const g = get(env, 'TEST02');
  assert.equal(g.response.people.length, 2);
  assert.equal(g.response.transport, 'ambos');
  assert.equal(env.state.outbox.length, 1); // no email for the failed write
});

test('retire fails after append: new version is saved and shown, double vigente is resolved by version', () => {
  const env = makeEnv();
  assert.equal(post(env, yes2()).ok, true);
  env.ss.getSheetByName('Respuestas').failRetire = true;
  assert.equal(post(env, yes1()).ok, true); // the answer is saved, so it is a success
  const resp = rows(env, 'Respuestas');
  assert.equal(resp.length, 3);
  assert.deepEqual(
    resp.map((r) => r.version),
    [1, 1, 2],
  );
  assert.deepEqual(
    resp.map((r) => r.vigente),
    ['sí', 'sí', 'sí'],
  ); // transient double vigente
  const g = get(env, 'TEST02');
  assert.equal(g.response.people.length, 1); // highest version only, not merged
  assert.equal(g.response.transport, 'ida');
  assert.ok(env.state.errors.some((e) => e.startsWith('writeResponse_')));
});

test('second POST increments version, marks previous rows vigente=no, GET shows latest', () => {
  const env = makeEnv();
  assert.equal(post(env, yes2()).ok, true);
  const second = post(env, yes1());
  assert.equal(second.ok, true);
  const resp = rows(env, 'Respuestas');
  assert.equal(resp.length, 3);
  assert.deepEqual(
    resp.map((r) => r.vigente),
    ['no', 'no', 'sí'],
  );
  assert.deepEqual(
    resp.map((r) => r.version),
    [1, 1, 2],
  );
  const g = get(env, 'TEST02');
  assert.equal(g.response.people.length, 1);
  assert.equal(g.response.transport, 'ida');
});

test('GET reassembles the latest response in POST shape', () => {
  const env = makeEnv();
  post(env, yes2());
  assert.deepEqual(get(env, 'TEST02').response, {
    attending: true,
    people: [
      { fullName: 'Ana Pérez Ruiz', role: 'principal', menu: 'adulto', allergies: '' },
      { fullName: 'Pablo Ruiz', role: 'acompanante', menu: 'vegetariano', allergies: 'frutos secos' },
    ],
    transport: 'ambos',
    lodging: 'Hotel en Cardona',
    song: 'September - Earth, Wind & Fire',
    message: '¡Qué ganas!',
    email: '',
  });
});

test('closed after deadline: GET closed=true and POST closed; 23:59:00 exactly is still open', () => {
  const env = makeEnv();
  env.state.now = Date.parse('2027-04-30T23:59:00+02:00');
  assert.equal(get(env, 'TEST01').closed, false);
  assert.equal(post(env, { ...yes2(), code: 'TEST02' }).ok, true);
  env.state.now = Date.parse('2027-04-30T23:59:01+02:00');
  assert.equal(get(env, 'TEST01').closed, true);
  assert.deepEqual(post(env, yes2()), { ok: false, error: 'closed' });
  assert.equal(rows(env, 'Respuestas').length, 2); // only the pre-deadline write
});

test('rate limit: 10 submissions per code per day, 11th refused; other codes unaffected', () => {
  const env = makeEnv();
  for (let i = 0; i < 10; i++) assert.equal(post(env, no3()).ok, true, `submission ${i + 1}`);
  assert.deepEqual(post(env, no3()), { ok: false, error: 'rate_limited' });
  assert.equal(post(env, yes1()).ok, true);
  env.state.now = Date.parse('2027-02-02T09:00:00+01:00'); // next Madrid day: new key
  assert.equal(post(env, no3()).ok, true);
});

test('email failure does not break the save and is logged', () => {
  const env = makeEnv({ mailFail: true });
  const r = post(env, yes2());
  assert.equal(r.ok, true);
  assert.equal(rows(env, 'Respuestas').length, 2);
  assert.ok(env.state.errors.some((e) => e.startsWith('notify')));
});

test('email subject format: yes with count, no, modification suffix', () => {
  const env = makeEnv();
  post(env, yes2());
  assert.equal(env.state.outbox.length, 1);
  assert.equal(env.state.outbox[0].to, 'a@x.com, b@y.com'.replace(', ', ','));
  assert.equal(env.state.outbox[0].subject, 'RSVP ✅ Familia de prueba 1 (2 personas)');
  post(env, no3());
  assert.equal(env.state.outbox[1].subject, 'RSVP ❌ Familia de prueba 3');
  post(env, yes1());
  assert.equal(env.state.outbox[2].subject, 'RSVP ✅ Familia de prueba 1 (1 personas) (modificación)');
  assert.match(env.state.outbox[2].body, /versión 2/);
});

test('email htmlBody escapes user text', () => {
  const env = makeEnv();
  const body = yes2();
  body.message = '<b>hola</b> & "adiós"';
  post(env, body);
  const html = env.state.outbox[0].htmlBody;
  assert.ok(!html.includes('<b>hola</b>'));
  assert.ok(html.includes('&lt;b&gt;hola&lt;/b&gt; &amp; &quot;adiós&quot;'));
});

test('no email when NOTIFY_TO is missing or quota below recipient count', () => {
  const noProp = makeEnv({ props: {} });
  assert.equal(post(noProp, yes2()).ok, true);
  assert.equal(noProp.state.outbox.length, 0);
  const lowQuota = makeEnv({ quota: 1 });
  assert.equal(post(lowQuota, yes2()).ok, true);
  assert.equal(lowQuota.state.outbox.length, 0);
  assert.equal(rows(lowQuota, 'Respuestas').length, 2);
});

test('busy when the script lock is held: no write, no release', () => {
  const env = makeEnv({ lockAvailable: false });
  assert.deepEqual(post(env, yes2()), { ok: false, error: 'busy' });
  assert.equal(rows(env, 'Respuestas').length, 0);
  assert.equal(env.state.released, 0);
});

test('lock is released after a successful write', () => {
  const env = makeEnv();
  post(env, no3());
  assert.equal(env.state.locks, 1);
  assert.equal(env.state.released, 1);
});

test('header-driven lookup survives reordered columns', () => {
  const env = makeEnv({ reverseHeaders: true });
  assert.equal(get(env, 'TEST02').invitation.maxCompanions, 1);
  assert.equal(post(env, yes2()).ok, true);
  const g = get(env, 'TEST02');
  assert.equal(g.response.people.length, 2);
  assert.equal(g.response.people[1].allergies, 'frutos secos');
});

// Exact Resumen formulas for the default headers. cell(row, col) is 1-based.
const SUMMARY_DEFAULT = {
  B2: '=COUNTA(Invitaciones!$A$2:$A$2000)',
  B3: '=COUNTIF(Invitaciones!$J$2:$J$2000,"respondida")',
  B4: '=COUNTIF(Invitaciones!$J$2:$J$2000,"pendiente")',
  B5: '=COUNTIFS(Respuestas!$E$2:$E$2000,"sí",Respuestas!$O$2:$O$2000,"sí")',
  B6: '=COUNTIFS(Respuestas!$H$2:$H$2000,"adulto",Respuestas!$E$2:$E$2000,"sí",Respuestas!$O$2:$O$2000,"sí")',
  B7: '=COUNTIFS(Respuestas!$H$2:$H$2000,"infantil",Respuestas!$E$2:$E$2000,"sí",Respuestas!$O$2:$O$2000,"sí")',
  B8: '=COUNTIFS(Respuestas!$H$2:$H$2000,"vegetariano",Respuestas!$E$2:$E$2000,"sí",Respuestas!$O$2:$O$2000,"sí")',
  B9: '=COUNTIFS(Respuestas!$J$2:$J$2000,"ida",Respuestas!$E$2:$E$2000,"sí",Respuestas!$O$2:$O$2000,"sí")',
  B10: '=COUNTIFS(Respuestas!$J$2:$J$2000,"vuelta",Respuestas!$E$2:$E$2000,"sí",Respuestas!$O$2:$O$2000,"sí")',
  B11: '=COUNTIFS(Respuestas!$J$2:$J$2000,"ambos",Respuestas!$E$2:$E$2000,"sí",Respuestas!$O$2:$O$2000,"sí")',
  B12: '=MAX(0,DATE(2027,4,30)-TODAY())',
  D2: '=IFERROR(FILTER(Respuestas!$F$2:$F$2000&": "&Respuestas!$I$2:$I$2000,Respuestas!$I$2:$I$2000<>"",Respuestas!$O$2:$O$2000="sí"),"—")',
  E2: '=IFERROR(UNIQUE(FILTER(Respuestas!$L$2:$L$2000,Respuestas!$L$2:$L$2000<>"",Respuestas!$O$2:$O$2000="sí")),"—")',
  F2: '=IFERROR(FILTER(Invitaciones!$A$2:$A$2000&" · "&Invitaciones!$B$2:$B$2000,Invitaciones!$J$2:$J$2000="pendiente"),"—")',
};
const summaryCell = (sum, ref) => {
  const m = /^([A-Z])(\d+)$/.exec(ref);
  return sum.grid[Number(m[2]) - 1][m[1].charCodeAt(0) - 65];
};

test('setup(): tabs, estado formula, exact Resumen formulas, validation', () => {
  const env = makeEnv();
  env.ctx.setup();
  assert.equal(
    env.ss.getSheetByName('Invitaciones').grid[1][9],
    '=IF(A2="","",IF(COUNTIFS(Respuestas!$B$2:$B$2000,A2,Respuestas!$O$2:$O$2000,"sí")>0,"respondida","pendiente"))',
  );
  const sum = env.ss.getSheetByName('Resumen');
  assert.ok(sum, 'Resumen sheet created');
  for (const [ref, formula] of Object.entries(SUMMARY_DEFAULT)) {
    assert.equal(summaryCell(sum, ref), formula, `Resumen ${ref}`);
  }
  assert.ok(env.ss.getSheetByName('Invitaciones').validations.length >= 2);
  assert.equal(env.ss.getSheetByName('Respuestas').frozen, 1);
});

test('setup(): Resumen letters follow header positions when columns are reversed', () => {
  const env = makeEnv({ reverseHeaders: true });
  env.ctx.setup();
  const sum = env.ss.getSheetByName('Resumen');
  // Respuestas (15 cols reversed): nombre_completo=J, alergias=G, cancion=D, asiste=K, vigente=A.
  // Invitaciones (10 cols reversed): codigo=J, nombre_invitacion=I, estado=A.
  assert.equal(
    summaryCell(sum, 'D2'),
    '=IFERROR(FILTER(Respuestas!$J$2:$J$2000&": "&Respuestas!$G$2:$G$2000,Respuestas!$G$2:$G$2000<>"",Respuestas!$A$2:$A$2000="sí"),"—")',
  );
  assert.equal(
    summaryCell(sum, 'E2'),
    '=IFERROR(UNIQUE(FILTER(Respuestas!$D$2:$D$2000,Respuestas!$D$2:$D$2000<>"",Respuestas!$A$2:$A$2000="sí")),"—")',
  );
  assert.equal(
    summaryCell(sum, 'F2'),
    '=IFERROR(FILTER(Invitaciones!$J$2:$J$2000&" · "&Invitaciones!$I$2:$I$2000,Invitaciones!$A$2:$A$2000="pendiente"),"—")',
  );
  assert.equal(summaryCell(sum, 'B5'), '=COUNTIFS(Respuestas!$K$2:$K$2000,"sí",Respuestas!$A$2:$A$2000,"sí")');
});

test('Resumen deadline is derived from DEADLINE_ISO, not hard-coded', () => {
  const src = CODE.replace(
    "var DEADLINE_ISO = '2027-04-30T23:59:00+02:00';",
    "var DEADLINE_ISO = '2028-01-05T23:59:00+01:00';",
  );
  assert.notEqual(src, CODE, 'constant replaced');
  const env = makeEnv({ source: src });
  assert.equal(env.ctx.deadlineFormula_(), 'DATE(2028,1,5)');
  env.ctx.setup();
  assert.equal(summaryCell(env.ss.getSheetByName('Resumen'), 'B12'), '=MAX(0,DATE(2028,1,5)-TODAY())');
  assert.equal(get(env, 'TEST01').deadline, '2028-01-05T23:59:00+01:00');
});

test('server: internal exceptions return error "server" (never "invalid")', () => {
  const env = makeEnv();
  env.ss.sheets.delete('Invitaciones'); // table_ throws "Missing tab"
  assert.deepEqual(get(env, 'TEST01'), { ok: false, error: 'server' });
  assert.deepEqual(post(env, yes2()), { ok: false, error: 'server' });
  assert.ok(env.state.errors.some((e) => e.startsWith('doGet')));
  assert.ok(env.state.errors.some((e) => e.startsWith('doPost')));
  // Malformed JSON is still a client error.
  assert.deepEqual(post(env, '{nope'), { ok: false, error: 'invalid' });
});

test('lookup rate limit: 300 failed GETs per hour, the 301st is rate_limited; found codes unaffected', () => {
  const env = makeEnv();
  for (let i = 1; i <= 300; i++) {
    assert.deepEqual(get(env, 'X' + i), { ok: false, error: 'not_found' }, `lookup ${i}`);
  }
  assert.deepEqual(get(env, 'X301'), { ok: false, error: 'rate_limited' });
  assert.deepEqual(get(env, ''), { ok: false, error: 'rate_limited' }); // missing code is a failed lookup too
  assert.equal(get(env, 'TEST01').ok, true);
  assert.equal(get(env, 'test02').invitation.code, 'TEST02');
  env.state.now = Date.parse('2027-02-01T18:59:59+01:00'); // same Madrid hour
  assert.deepEqual(get(env, 'X302'), { ok: false, error: 'rate_limited' });
  env.state.now = Date.parse('2027-02-01T19:00:00+01:00'); // next hour: new key
  assert.deepEqual(get(env, 'X303'), { ok: false, error: 'not_found' });
  assert.ok([...env.state.cache.keys()].includes('nf:2027020118'));
});

test('lookup rate limit fails open when the cache is unavailable', () => {
  const env = makeEnv({ cacheFail: true });
  for (let i = 1; i <= 305; i++) assert.deepEqual(get(env, 'X' + i), { ok: false, error: 'not_found' });
  assert.equal(get(env, 'TEST01').ok, true);
});

test('fillLinks writes the link formula for each code', () => {
  const env = makeEnv();
  env.ctx.fillLinks();
  assert.equal(
    env.ss.getSheetByName('Invitaciones').grid[1][8], // enlace is column I
    '="https://boda.irlanda.tomasmadariaga.com/rsvp?c="&A2',
  );
});

test('generateCodes fills only named rows without code, unique, from the safe alphabet', () => {
  const env = makeEnv();
  const inv = env.ss.getSheetByName('Invitaciones');
  for (let i = 0; i < 40; i++) inv.grid.push(['', `Familia ${i}`, '', 2, 'no', '', '', '', '']);
  inv.grid.push(['', '', 'sin nombre', 0, 'no', '', '', '', '']);
  env.ctx.generateCodes();
  const all = inv.grid
    .slice(1)
    .map((r) => r[0])
    .filter((c) => c !== '');
  assert.equal(all.length, 3 + 40);
  assert.equal(new Set(all).size, all.length);
  const codes = inv.grid.slice(4, 44).map((r) => r[0]);
  for (const c of codes) assert.match(c, /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/);
  assert.equal(inv.grid[inv.grid.length - 1][0], '');
});

// Guest confirmation: the emails addressed to the guest (not to NOTIFY_TO).
const GUEST = 'invitado@ejemplo.com';
const guestMails = (env) => env.state.outbox.filter((o) => o.to === GUEST);

test('guest email: attending sends a confirmation with the .ics attached and the edit link', () => {
  const env = makeEnv();
  assert.equal(post(env, { ...yes2(), email: GUEST }).ok, true);
  const mails = guestMails(env);
  assert.equal(mails.length, 1);
  const m = mails[0];
  assert.equal(m.subject, 'Confirmación de asistencia · Boda de Irlanda & Tomas');
  assert.equal(m.name, 'Irlanda & Tomas');
  assert.equal(m.replyTo, 'a@x.com'); // first NOTIFY_TO recipient
  assert.match(m.body, /^Hola, Familia de prueba 1/);
  assert.match(m.body, /26 de junio de 2027 en Casa Miralles, Cataluña/);
  assert.match(m.body, /Ana Pérez Ruiz · menú: Adulto/);
  assert.match(m.body, /Pablo Ruiz · menú: Vegetariano · alergias: frutos secos/);
  assert.match(m.body, /hasta el 30 de abril de 2027 en: https:\/\/boda\.irlanda\.tomasmadariaga\.com\/rsvp\?c=TEST02/);
  assert.match(m.htmlBody, /<a href="https:\/\/boda\.irlanda\.tomasmadariaga\.com\/rsvp\?c=TEST02"/);
  assert.equal(m.attachments.length, 1);
  const ics = m.attachments[0];
  assert.equal(ics.name, 'boda-irlanda-tomas.ics');
  assert.equal(ics.type, 'text/calendar');
  assert.match(ics.content, /^BEGIN:VCALENDAR\r\n/);
  assert.ok(ics.content.includes('\r\nDTSTART:20270626T142000Z\r\n'));
  assert.ok(ics.content.includes('\r\nLOCATION:Casa Miralles\\, Cataluña\r\n'));
  assert.ok(ics.content.includes('\r\nUID:boda-test02@boda.irlanda.tomasmadariaga.com\r\n'));
  assert.ok(ics.content.includes('\r\nMETHOD:PUBLISH\r\n'));
  assert.ok(ics.content.endsWith('END:VCALENDAR\r\n'));
  assert.ok(!/[^\r]\n/.test(ics.content), 'CRLF line endings only');
});

test('guest email: not attending sends a short reply without attachment', () => {
  const env = makeEnv();
  assert.equal(post(env, { ...no3(), email: GUEST }).ok, true);
  const mails = guestMails(env);
  assert.equal(mails.length, 1);
  assert.equal(mails[0].subject, 'Hemos recibido su respuesta · Boda de Irlanda & Tomas');
  assert.match(mails[0].body, /Sentimos mucho que no puedan acompañarnos/);
  assert.equal(mails[0].attachments, undefined);
});

test('guest email: a modification says the changes were received', () => {
  const env = makeEnv();
  post(env, { ...yes2(), email: GUEST });
  post(env, { ...yes1(), email: GUEST });
  const second = guestMails(env)[1];
  assert.match(second.body, /Hemos recibido los cambios en su respuesta\./);
  assert.ok(!second.body.includes('Hemos recibido su confirmación'));
});

test('guest email: not sent when the email is absent or empty', () => {
  const env = makeEnv();
  post(env, yes2());
  post(env, { ...yes2(), email: '' });
  assert.equal(guestMails(env).length, 0);
  assert.equal(env.state.outbox.length, 2); // only the NOTIFY_TO mails
});

test('guest email: values are HTML-escaped in htmlBody', () => {
  const env = makeEnv();
  const body = yes2();
  body.people[0].fullName = 'Ana <img src=x onerror=alert(1)>';
  body.people[0].allergies = 'nueces & "miel"';
  post(env, { ...body, email: GUEST });
  const html = guestMails(env)[0].htmlBody;
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('Ana &lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(html.includes('nueces &amp; &quot;miel&quot;'));
});

test('invalid email: invalid with details "email", nothing saved, no mail', () => {
  const env = makeEnv();
  assert.deepEqual(post(env, { ...yes2(), email: 'no-es-un-email' }), {
    ok: false,
    error: 'invalid',
    details: 'email',
  });
  assert.deepEqual(post(env, { ...yes2(), email: 'a b@x.com' }), { ok: false, error: 'invalid', details: 'email' });
  assert.deepEqual(post(env, { ...no3(), email: 'x@y' }), { ok: false, error: 'invalid', details: 'email' });
  // A comma or semicolon would turn it into a recipient list.
  assert.deepEqual(post(env, { ...yes2(), email: 'ana@x.com,otro@y.com' }), {
    ok: false,
    error: 'invalid',
    details: 'email',
  });
  assert.deepEqual(post(env, { ...yes2(), email: 'ana@x.com;otro' }), {
    ok: false,
    error: 'invalid',
    details: 'email',
  });
  assert.deepEqual(post(env, { ...yes2(), email: 'x'.repeat(250) + '@a.es' }), {
    ok: false,
    error: 'invalid',
    details: 'email',
  });
  assert.equal(rows(env, 'Respuestas').length, 0);
  assert.equal(env.state.outbox.length, 0);
});

test('email is stored on every row of the version and returned by GET', () => {
  const env = makeEnv();
  assert.equal(post(env, { ...yes2(), email: GUEST }).ok, true);
  const resp = rows(env, 'Respuestas');
  assert.equal(resp.length, 2);
  assert.deepEqual(
    resp.map((r) => r.email),
    [GUEST, GUEST],
  );
  assert.equal(get(env, 'TEST02').response.email, GUEST);
});

test('old sheet without the email column: the RSVP still saves and the guest still gets the mail', () => {
  const env = makeEnv({ noEmailColumn: true });
  assert.equal(env.ss.getSheetByName('Respuestas').grid[0].includes('email'), false);
  assert.deepEqual(post(env, { ...yes2(), email: GUEST }), {
    ok: true,
    savedAt: '2027-02-01T18:00:00+01:00',
    weekend: true,
  });
  const resp = rows(env, 'Respuestas');
  assert.equal(resp.length, 2);
  assert.equal(resp[0].nombre_completo, 'Ana Pérez Ruiz');
  assert.equal(resp[0].email, undefined);
  assert.equal(get(env, 'TEST02').response.email, '');
  assert.equal(guestMails(env).length, 1);
  assert.equal(post(env, no3()).ok, true);
  assert.equal(rows(env, 'Respuestas').length, 3);
});

test('setup() on an old sheet appends the missing email header and then stores emails', () => {
  const env = makeEnv({ noEmailColumn: true });
  env.ctx.setup();
  const head = env.ss.getSheetByName('Respuestas').grid[0];
  assert.equal(head.filter((h) => h === 'email').length, 1);
  assert.equal(head[head.length - 1], 'email');
  env.ctx.setup(); // idempotent
  assert.equal(env.ss.getSheetByName('Respuestas').grid[0].filter((h) => h === 'email').length, 1);
  assert.equal(post(env, { ...yes2(), email: GUEST }).ok, true);
  assert.equal(rows(env, 'Respuestas')[0].email, GUEST);
});

test('quota 0: the RSVP is saved, but no guest mail is sent', () => {
  const env = makeEnv({ quota: 0 });
  assert.deepEqual(post(env, { ...yes2(), email: GUEST }), {
    ok: true,
    savedAt: '2027-02-01T18:00:00+01:00',
    weekend: true,
  });
  assert.equal(rows(env, 'Respuestas').length, 2);
  assert.equal(env.state.outbox.length, 0);
  assert.ok(env.state.errors.some((e) => e.startsWith('confirmGuest: no email quota')));
});

test('guest mail failure does not break the save', () => {
  const env = makeEnv();
  env.state.mailFail = true;
  assert.deepEqual(post(env, { ...no3(), email: GUEST }), {
    ok: true,
    savedAt: '2027-02-01T18:00:00+01:00',
    weekend: false,
  });
  assert.equal(rows(env, 'Respuestas').length, 1);
  assert.ok(env.state.errors.some((e) => e.startsWith('confirmGuest')));
});

// Named companions (acompanantes) and the Invitados tab.

test('GET: named companions in order; maxCompanions is the larger of acompanantes_max and the names', () => {
  const env = makeEnv();
  const t2 = get(env, 'TEST02').invitation;
  assert.deepEqual(t2.companions, ['Pablo Prueba']);
  assert.equal(t2.maxCompanions, 1);
  const t3 = get(env, 'TEST03').invitation;
  assert.deepEqual(t3.companions, ['Luis Prueba', 'Marta Prueba']);
  assert.equal(t3.maxCompanions, 3);
  // Names beyond acompanantes_max raise the effective max (TEST01 declares 0).
  env.ss.getSheetByName('Invitaciones').grid[1][4] = 'Ana Test, Luis Test';
  const t1 = get(env, 'TEST01').invitation;
  assert.deepEqual(t1.companions, ['Ana Test', 'Luis Test']);
  assert.equal(t1.maxCompanions, 2);
});

test('GET: at most 10 named companions; empty items dropped', () => {
  const env = makeEnv();
  const names = ['  ', 'Ana Uno', ''].concat(Array.from({ length: 11 }, (_, i) => `Persona ${i}`));
  env.ss.getSheetByName('Invitaciones').grid[2][4] = names.join(','); // row 2 is TEST02
  const t = get(env, 'TEST02').invitation;
  assert.equal(t.companions.length, 10);
  assert.equal(t.companions[0], 'Ana Uno');
  assert.equal(t.companions[9], 'Persona 8');
  assert.equal(t.maxCompanions, 10);
});

test('sheet without the acompanantes column: still works, companions empty, setup() appends the header', () => {
  const env = makeEnv({ noCompanionsColumn: true });
  const t2 = get(env, 'TEST02').invitation;
  assert.deepEqual(t2.companions, []);
  assert.equal(t2.maxCompanions, 1);
  assert.equal(post(env, yes2()).ok, true);
  assert.equal(post(env, no3()).ok, true);
  env.ctx.setup();
  const head = env.ss.getSheetByName('Invitaciones').grid[0];
  assert.equal(head[head.length - 1], 'acompanantes');
  assert.deepEqual(get(env, 'TEST02').invitation.companions, []);
});

test('setup(): Invitados lists everyone as pending, incl. the unnamed "(+1 sin nombre)" slot', () => {
  const env = makeEnv();
  env.ctx.setup();
  const g = rows(env, 'Invitados');
  assert.equal(g[0].invitación, 'Familia de prueba 0');
  assert.equal(g[0].grupo, 'Prueba');
  assert.deepEqual(
    g.map((r) => [r.código, r.nombre, r.rol, r.estado]),
    [
      ['TEST01', 'Juan García', 'principal', '⏳ Pendiente'],
      ['TEST02', 'Ana Pérez', 'principal', '⏳ Pendiente'],
      ['TEST02', 'Pablo Prueba', 'acompañante', '⏳ Pendiente'],
      ['TEST03', 'Luis Martín', 'principal', '⏳ Pendiente'],
      ['TEST03', 'Luis Prueba', 'acompañante', '⏳ Pendiente'],
      ['TEST03', 'Marta Prueba', 'acompañante', '⏳ Pendiente'],
      ['TEST03', '(+1 sin nombre)', 'acompañante', '⏳ Pendiente'],
    ],
  );
});

test('Invitados totals (L:M) are COUNTIF(S) formulas over the tab, not numbers', () => {
  const env = makeEnv();
  env.ctx.setup();
  const g = env.ss.getSheetByName('Invitados').grid;
  assert.deepEqual(
    g.slice(0, 7).map((r) => [r[11], r[12]]),
    [
      ['Asistentes confirmados', '=COUNTIF($E$2:$E$2000,"✅ Viene")'],
      ['No vienen', '=COUNTIF($E$2:$E$2000,"❌ No viene")'],
      ['Pendientes', '=COUNTIF($E$2:$E$2000,"⏳ Pendiente")'],
      ['Menú adulto', '=COUNTIFS($E$2:$E$2000,"✅ Viene",$F$2:$F$2000,"Adulto")'],
      ['Menú infantil', '=COUNTIFS($E$2:$E$2000,"✅ Viene",$F$2:$F$2000,"Infantil")'],
      ['Menú vegetariano', '=COUNTIFS($E$2:$E$2000,"✅ Viene",$F$2:$F$2000,"Vegetariano")'],
      ['Necesitan autobús', '=COUNTIFS($E$2:$E$2000,"✅ Viene",$H$2:$H$2000,"<>No")'],
    ],
  );
});

test('Invitados after a yes: people with menu, transport and lodging; companion not in the response is "No viene"', () => {
  const env = makeEnv();
  assert.equal(post(env, yes1()).ok, true);
  const all = rows(env, 'Invitados');
  const g = all.filter((r) => r.código === 'TEST02');
  assert.deepEqual(
    g.map((r) => [r.nombre, r.rol, r.estado, r['menú'], r.transporte]),
    [
      ['Ana Pérez Ruiz', 'principal', '✅ Viene', 'Adulto', 'Solo ida'],
      ['Pablo Prueba', 'acompañante', '❌ No viene', '', ''],
    ],
  );
  assert.equal(all.find((r) => r.código === 'TEST01').estado, '⏳ Pendiente');
  // Full response: lodging is shown on the person rows.
  assert.equal(post(env, yes2()).ok, true);
  const again = rows(env, 'Invitados').filter((r) => r.código === 'TEST02');
  assert.deepEqual(
    again.map((r) => [r.nombre, r.estado, r['menú'], r.alergias, r.transporte, r.alojamiento]),
    [
      ['Ana Pérez Ruiz', '✅ Viene', 'Adulto', '', 'Ida y vuelta', 'Hotel en Cardona'],
      ['Pablo Ruiz', '✅ Viene', 'Vegetariano', 'frutos secos', 'Ida y vuelta', 'Hotel en Cardona'],
      ['Pablo Prueba', '❌ No viene', '', '', '', ''],
    ],
  );
});

test('Invitados: a named companion who is in the response is matched without accents or case', () => {
  const env = makeEnv();
  const body = yes2();
  body.people[1].fullName = 'PABLO prueba';
  assert.equal(post(env, body).ok, true);
  const g = rows(env, 'Invitados').filter((r) => r.código === 'TEST02');
  assert.deepEqual(
    g.map((r) => [r.nombre, r.estado]),
    [
      ['Ana Pérez Ruiz', '✅ Viene'],
      ['PABLO prueba', '✅ Viene'],
    ],
  );
});

test('Invitados after a no: principal and named companions "No viene"; unnamed slots omitted', () => {
  const env = makeEnv();
  assert.equal(post(env, no3()).ok, true);
  const g = rows(env, 'Invitados').filter((r) => r.código === 'TEST03');
  assert.deepEqual(
    g.map((r) => [r.nombre, r.rol, r.estado]),
    [
      ['Luis Martín', 'principal', '❌ No viene'],
      ['Luis Prueba', 'acompañante', '❌ No viene'],
      ['Marta Prueba', 'acompañante', '❌ No viene'],
    ],
  );
});

test('Invitados rebuild failure: the POST still succeeds, the failure is logged, the lock is released', () => {
  const env = makeEnv();
  env.ctx.setup();
  env.ss.getSheetByName('Invitados').failAppend = true; // test hook: the next setValues on the tab throws
  assert.deepEqual(post(env, yes2()), {
    ok: true,
    savedAt: '2027-02-01T18:00:00+01:00',
    weekend: true,
  });
  assert.equal(rows(env, 'Respuestas').length, 2);
  assert.ok(env.state.errors.some((e) => e.startsWith('rebuildGuests')));
  assert.equal(env.state.released, 1);
});

test('menu: "Actualizar invitados" is registered and updateGuests rebuilds the tab from scratch', () => {
  const env = makeEnv();
  env.ctx.onOpen();
  const item = env.state.menu.find(([label]) => label === 'Actualizar invitados');
  assert.ok(item, 'menu item present');
  assert.equal(item[1], 'updateGuests');
  env.ctx.setup();
  env.ss.getSheetByName('Invitados').grid = []; // wiped by hand
  env.ctx.updateGuests();
  assert.equal(rows(env, 'Invitados').length, 7);
  assert.equal(env.state.alerts[env.state.alerts.length - 1], 'Invitados actualizados.');
});

// ------------------------------------------------------------------ runner

let failed = 0;
for (const t of tests) {
  try {
    t.fn();
    console.log(`PASS ${t.name}`);
  } catch (err) {
    failed++;
    console.log(`FAIL ${t.name}\n     ${String(err.message).split('\n').join('\n     ')}`);
  }
}
const passed = tests.length - failed;
console.log(`\n${passed} passed, ${failed} failed, ${tests.length} total`);
process.exitCode = failed ? 1 : 0;
