/**
 * RSVP for the Irlanda & Tomás wedding: Google Apps Script web app (runtime V8).
 *
 * Container-bound script: lives inside the Google Sheet (Extensions → Apps Script)
 * and uses SpreadsheetApp.getActiveSpreadsheet(). Contract: docs/rsvp-api.md.
 * Operations guide: apps-script/README.md.
 */

// ---------------------------------------------------------------- constants

var SHEET_INV = 'Invitaciones';
var SHEET_RESP = 'Respuestas';
var SHEET_SUM = 'Resumen';
var DEADLINE_ISO = '2027-04-30T23:59:00+02:00';
var DEADLINE = new Date(DEADLINE_ISO);
var TZ = 'Europe/Madrid';
// Public site root (no trailing slash).
var SITE = 'https://boda.irlanda.tomasmadariaga.com';
var PRIVATE_PATH = '/fds-jmv3bkvv';
var MAX_SUBMITS_PER_DAY = 10;
var MAX_NOT_FOUND_PER_HOUR = 300; // failed GET lookups per Madrid hour, all codes together
var CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var CODE_LENGTH = 6;
var MAX_ROWS = 2000; // rows covered by formulas, validation and Resumen lists
var MENUS = ['adulto', 'infantil', 'vegetariano'];
var TRANSPORTS = ['ida', 'vuelta', 'ambos', 'no'];
var ROLE_PRINCIPAL = 'principal';
var ROLE_COMPANION = 'acompanante';
var INV_HEADERS = ['codigo', 'nombre_invitacion', 'invitado_principal', 'acompanantes_max',
  'fin_de_semana', 'grupo', 'notas', 'enlace', 'estado'];
var RESP_HEADERS = ['fecha', 'codigo', 'nombre_invitacion', 'version', 'asiste', 'nombre_completo',
  'rol', 'menu', 'alergias', 'transporte', 'alojamiento', 'cancion', 'mensaje', 'email', 'vigente'];
// Sheets created before the email column existed lack it: the code skips it instead of failing.
var RESP_OPTIONAL_HEADERS = ['email'];
var RESP_REQUIRED_HEADERS = RESP_HEADERS.filter(function (h) { return RESP_OPTIONAL_HEADERS.indexOf(h) < 0; });
var LIMITS = { lodging: 200, song: 200, message: 1000, fullName: 120, allergies: 300, email: 254 };
// Same shape check as the form: something@something.something, no spaces.
var EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;
var MENU_LABEL = { adulto: 'Adulto', infantil: 'Infantil', vegetariano: 'Vegetariano' };
var TRANSPORT_LABEL = { ida: 'Ida', vuelta: 'Vuelta', ambos: 'Ambos', no: 'No' };
var GUEST_EDIT_UNTIL = '30 de abril de 2027';
// Control chars, bidi controls, zero-width chars and BOM: replaced by a space.
var INVISIBLE_CODES = [0x200B, 0x200C, 0x200D, 0x200E, 0x200F, 0x202A, 0x202B, 0x202C, 0x202D, 0x202E, 0x2028, 0x2029, 0x2066, 0x2067, 0x2068, 0x2069, 0xFEFF];
var CONTROL_RE = new RegExp('[\\x00-\\x1F\\x7F-\\x9F' + INVISIBLE_CODES.map(function (cp) { return String.fromCharCode(cp); }).join('') + ']', 'g');

// ---------------------------------------------------------------- web app entry points

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.ping !== undefined) return json_({ ok: true, now: formatIso_(new Date()) });
    // "code", not "c": Apps Script reserves the "c" and "sid" parameters and drops those requests.
    var code = normCode_(p.code);
    var inv = code ? findInvitation_(code) : null;
    if (!inv) {
      // Only failed lookups are counted, so found codes are never throttled.
      return countNotFound_() > MAX_NOT_FOUND_PER_HOUR ? fail_('rate_limited') : fail_('not_found');
    }
    return json_({
      ok: true,
      invitation: inv,
      closed: isClosed_(),
      deadline: DEADLINE_ISO,
      response: currentResponse_(code)
    });
  } catch (err) {
    console.error('doGet: ' + err);
    return fail_('server');
  }
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '');
  } catch (err) {
    return fail_('invalid');
  }
  try {
    var code = normCode_(body && body.code);
    var inv = code ? findInvitation_(code) : null;
    if (!inv) return fail_('not_found');
    if (isClosed_()) return fail_('closed');

    var v = validate_(body, inv);
    if (v.error) return fail_(v.error, v.details);

    if (isRateLimited_(code)) return fail_('rate_limited');

    var lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return fail_('busy');
    var saved;
    try {
      saved = writeResponse_(code, inv, v.data);
    } finally {
      lock.releaseLock();
    }

    notify_(code, inv, v.data, saved.version, saved.savedAt); // never throws
    confirmGuest_(code, inv, v.data, saved.version); // never throws
    return json_({ ok: true, savedAt: saved.savedAt, weekend: inv.weekend });
  } catch (err) {
    console.error('doPost: ' + err);
    return fail_('server');
  }
}

// ---------------------------------------------------------------- helpers

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function fail_(error, details) {
  var o = { ok: false, error: error };
  if (details) o.details = details;
  return json_(o);
}

function cellStr_(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}

// Comparison key: lowercase, no accents ("Sí" and "si" both become "si").
function key_(v) {
  return cellStr_(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function isYes_(v) {
  return key_(v) === 'si';
}

function normCode_(v) {
  return cellStr_(v).toUpperCase();
}

// Collapses whitespace and strips control characters.
function clean_(s) {
  return String(s).replace(CONTROL_RE, ' ').replace(/\s+/g, ' ').trim();
}

// Spreadsheet formula injection guard: a leading = + - @ becomes text.
function cell_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function esc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatIso_(d) {
  return Utilities.formatDate(d, TZ, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function isClosed_() {
  return new Date().getTime() > DEADLINE.getTime();
}

function colLetter_(idx) {
  return String.fromCharCode(65 + idx); // all sheets have fewer than 26 columns
}

function sheet_(name) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
}

// Header name → column index. Keys are normalized, so renamed accents still match.
function colMap_(headerRow) {
  var map = Object.create(null);
  headerRow.forEach(function (h, i) {
    var k = key_(h);
    if (k && map[k] === undefined) map[k] = i;
  });
  return map;
}

function need_(map, names) {
  names.forEach(function (n) {
    if (map[n] === undefined) throw new Error('Missing column "' + n + '"');
  });
}

function table_(name) {
  var sh = sheet_(name);
  if (!sh) throw new Error('Missing tab ' + name);
  var all = sh.getDataRange().getValues();
  return { sheet: sh, all: all, map: colMap_(all[0] || []), rows: all.slice(1) };
}

// ---------------------------------------------------------------- reads

function invitationFromRow_(m, row) {
  return {
    code: normCode_(row[m.codigo]),
    name: cellStr_(row[m.nombre_invitacion]),
    primaryGuest: cellStr_(row[m.invitado_principal]),
    maxCompanions: parseInt(row[m.acompanantes_max], 10) || 0,
    weekend: isYes_(row[m.fin_de_semana])
  };
}

function findInvitation_(code) {
  var t = table_(SHEET_INV);
  need_(t.map, ['codigo', 'nombre_invitacion', 'invitado_principal', 'acompanantes_max', 'fin_de_semana']);
  for (var i = 0; i < t.rows.length; i++) {
    if (normCode_(t.rows[i][t.map.codigo]) === code) {
      return invitationFromRow_(t.map, t.rows[i]);
    }
  }
  return null;
}

// Latest vigente response for a code, in the POST shape (without code).
function currentResponse_(code) {
  var t = table_(SHEET_RESP);
  need_(t.map, RESP_REQUIRED_HEADERS);
  var m = t.map;
  var rows = t.rows.filter(function (r) {
    return normCode_(r[m.codigo]) === code && isYes_(r[m.vigente]);
  });
  if (!rows.length) return null;
  // During a write, an old version can still be vigente for a moment: use the highest one only.
  var top = rows.reduce(function (max, r) {
    return Math.max(max, parseInt(r[m.version], 10) || 0);
  }, 0);
  rows = rows.filter(function (r) { return (parseInt(r[m.version], 10) || 0) === top; });
  var first = rows[0];
  var people = rows
    .filter(function (r) { return cellStr_(r[m.nombre_completo]) !== ''; })
    .map(function (r) {
      return {
        fullName: cellStr_(r[m.nombre_completo]),
        role: cellStr_(r[m.rol]),
        menu: cellStr_(r[m.menu]),
        allergies: cellStr_(r[m.alergias])
      };
    });
  return {
    attending: isYes_(first[m.asiste]),
    people: people,
    transport: cellStr_(first[m.transporte]),
    lodging: cellStr_(first[m.alojamiento]),
    song: cellStr_(first[m.cancion]),
    message: cellStr_(first[m.mensaje]),
    email: m.email === undefined ? '' : cellStr_(first[m.email])
  };
}

// ---------------------------------------------------------------- validation

function bad_(details) {
  return { error: 'invalid', details: details };
}

function optionalText_(v, max, field) {
  if (v === undefined || v === null) return { value: '' };
  if (typeof v !== 'string') return bad_(field);
  var c = clean_(v);
  if (c.length > max) return bad_(field);
  return { value: c };
}

// Returns { data } on success or { error, details } on failure.
function validate_(b, inv) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return bad_('body');
  if (typeof b.attending !== 'boolean') return bad_('attending');

  var lodging = optionalText_(b.lodging, LIMITS.lodging, 'lodging');
  if (lodging.error) return lodging;
  var song = optionalText_(b.song, LIMITS.song, 'song');
  if (song.error) return song;
  var message = optionalText_(b.message, LIMITS.message, 'message');
  if (message.error) return message;
  var email = optionalText_(b.email, LIMITS.email, 'email');
  if (email.error) return email;
  if (email.value && !EMAIL_RE.test(email.value)) return bad_('email');

  var data = {
    attending: b.attending,
    people: [],
    transport: 'no',
    lodging: lodging.value,
    song: song.value,
    message: message.value,
    email: email.value
  };

  if (!b.attending) return { data: data }; // "no" stores one row without person fields

  if (TRANSPORTS.indexOf(b.transport) < 0) return bad_('transport');
  data.transport = b.transport;

  var people = b.people;
  if (!Array.isArray(people) || people.length < 1 || people.length > 1 + inv.maxCompanions) {
    return bad_('people');
  }

  for (var i = 0; i < people.length; i++) {
    var p = people[i];
    var path = 'people[' + i + ']';
    if (!p || typeof p !== 'object' || Array.isArray(p)) return bad_(path);

    var fullName = typeof p.fullName === 'string' ? clean_(p.fullName) : null;
    if (fullName === null || fullName.length < 2 || fullName.length > LIMITS.fullName) {
      return bad_(path + '.fullName');
    }
    var expectedRole = i === 0 ? ROLE_PRINCIPAL : ROLE_COMPANION;
    if (p.role !== expectedRole) return bad_(path + '.role');
    if (MENUS.indexOf(p.menu) < 0) return bad_(path + '.menu');

    var allergies = optionalText_(p.allergies, LIMITS.allergies, path + '.allergies');
    if (allergies.error) return allergies;

    data.people.push({
      fullName: fullName,
      role: expectedRole,
      menu: p.menu,
      allergies: allergies.value
    });
  }
  return { data: data };
}

// ---------------------------------------------------------------- rate limit (best effort)

function isRateLimited_(code) {
  var key = 'rl:' + code + ':' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd');
  try {
    var cache = CacheService.getScriptCache();
    var n = parseInt(cache.get(key) || '0', 10) || 0;
    if (n >= MAX_SUBMITS_PER_DAY) return true;
    cache.put(key, String(n + 1), 21600);
  } catch (err) {
    console.error('rate limit cache: ' + err);
  }
  return false;
}

// Counts one failed GET lookup in the current Madrid hour and returns the new count.
// Not per code and not per client (Apps Script cannot see the IP), so it only slows a
// brute-force scan of codes. Read-then-write without a lock: best effort, may undercount.
function countNotFound_() {
  var key = 'nf:' + Utilities.formatDate(new Date(), TZ, 'yyyyMMddHH');
  try {
    var cache = CacheService.getScriptCache();
    var n = (parseInt(cache.get(key) || '0', 10) || 0) + 1;
    cache.put(key, String(n), 7200);
    return n;
  } catch (err) {
    console.error('lookup rate limit cache: ' + err);
    return 0; // fail open: a cache outage must not block lookups
  }
}

// ---------------------------------------------------------------- write (caller holds the lock)

function writeResponse_(code, inv, data) {
  var t = table_(SHEET_RESP);
  need_(t.map, RESP_REQUIRED_HEADERS);
  var m = t.map;
  var now = new Date();

  var version = 1;
  t.rows.forEach(function (r) {
    if (normCode_(r[m.codigo]) !== code) return;
    var v = parseInt(r[m.version], 10) || 0;
    if (v + 1 > version) version = v + 1;
  });

  var dateText = Utilities.formatDate(now, TZ, 'dd/MM/yyyy HH:mm');
  var savedAt = formatIso_(now);
  var people = data.attending ? data.people : [{}];
  var width = Math.max(t.all[0].length, RESP_HEADERS.length);
  var out = people.map(function (p) {
    var vals = {
      fecha: dateText,
      codigo: code,
      nombre_invitacion: cell_(inv.name),
      version: version,
      asiste: data.attending ? 'sí' : 'no',
      nombre_completo: p.fullName ? cell_(p.fullName) : '',
      rol: p.role || '',
      menu: p.menu || '',
      alergias: p.allergies ? cell_(p.allergies) : '',
      transporte: data.transport,
      alojamiento: data.lodging ? cell_(data.lodging) : '',
      cancion: data.song ? cell_(data.song) : '',
      mensaje: data.message ? cell_(data.message) : '',
      email: data.email ? cell_(data.email) : '',
      vigente: 'sí'
    };
    var row = new Array(width).fill('');
    // Optional columns missing from an older sheet are skipped.
    RESP_HEADERS.forEach(function (h) { if (m[h] !== undefined) row[m[h]] = vals[h]; });
    return row;
  });

  // Append first. If this throws, the previous version is untouched and still vigente.
  t.sheet.getRange(t.sheet.getLastRow() + 1, 1, out.length, width).setValues(out);

  // Then retire older versions of this code. Rows were appended below, so these row numbers
  // are still valid. If retiring fails the new answer is already saved: log it and keep
  // going. Readers use the highest version, so the guest still sees the new answer.
  try {
    t.rows.forEach(function (r, i) {
      if (normCode_(r[m.codigo]) !== code || !isYes_(r[m.vigente])) return;
      if ((parseInt(r[m.version], 10) || 0) < version) {
        t.sheet.getRange(i + 2, m.vigente + 1).setValue('no'); // sheet row number
      }
    });
  } catch (err) {
    console.error('writeResponse_ retire: ' + err);
  }
  return { version: version, savedAt: savedAt };
}

// ---------------------------------------------------------------- notification (never throws)

function recipients_() {
  var raw = PropertiesService.getScriptProperties().getProperty('NOTIFY_TO') || '';
  return raw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
}

function notify_(code, inv, data, version, savedAt) {
  try {
    var to = recipients_();
    if (!to.length) return;
    if (MailApp.getRemainingDailyQuota() < to.length) {
      console.error('notify: no email quota left');
      return;
    }
    var n = data.people.length;
    var subject = data.attending
      ? 'RSVP ✅ ' + inv.name + ' (' + n + ' personas)'
      : 'RSVP ❌ ' + inv.name;
    if (version > 1) subject += ' (modificación)';

    var lines = [
      'Respuesta RSVP' + (version > 1 ? ' (modificación, versión ' + version + ')' : ''),
      'Invitación: ' + inv.name + ' (código ' + code + ')',
      'Asiste: ' + (data.attending ? 'sí' : 'no')
    ];
    data.people.forEach(function (p) {
      lines.push('- ' + p.fullName + ' (' + p.role + ') · menú: ' + p.menu +
        (p.allergies ? ' · alergias: ' + p.allergies : ''));
    });
    if (data.attending) lines.push('Transporte: ' + data.transport);
    if (data.lodging) lines.push('Alojamiento: ' + data.lodging);
    if (inv.weekend) lines.push('Fin de semana: página privada ' + SITE + PRIVATE_PATH);
    if (data.song) lines.push('Canción: ' + data.song);
    if (data.message) lines.push('Mensaje: ' + data.message);
    lines.push('Guardado: ' + savedAt);
    lines.push('Hoja: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
    var body = lines.join('\n');

    var rowsHtml = [
      ['Invitación', esc_(inv.name) + ' (' + esc_(code) + ')'],
      ['Asiste', data.attending ? 'sí' : 'no'],
      ['Personas', data.people.map(function (p) {
        return esc_(p.fullName) + ' (' + esc_(p.role) + ')';
      }).join('<br>') || '-'],
      ['Menú', data.people.map(function (p) { return esc_(p.menu); }).join('<br>') || '-'],
      ['Alergias', data.people.map(function (p) { return esc_(p.allergies || '-'); }).join('<br>') || '-'],
      ['Transporte', data.attending ? esc_(data.transport) : '-'],
      ['Alojamiento', esc_(data.lodging || '-')],
      ['Canción', esc_(data.song || '-')],
      ['Mensaje', esc_(data.message || '-')],
      ['Guardado', esc_(savedAt) + (version > 1 ? ' · versión ' + version : '')]
    ].map(function (r) {
      return '<tr><th align="left" style="padding:4px 12px 4px 0;vertical-align:top">' + r[0] +
        '</th><td style="padding:4px 0">' + r[1] + '</td></tr>';
    }).join('');
    var htmlBody = '<div style="font-family:Arial,sans-serif;font-size:14px">' +
      '<p><strong>' + esc_(subject) + '</strong></p>' +
      '<table cellspacing="0">' + rowsHtml + '</table>' +
      '<p><a href="' + esc_(SpreadsheetApp.getActiveSpreadsheet().getUrl()) + '">Abrir la hoja</a></p></div>';

    MailApp.sendEmail({
      to: to.join(','),
      name: 'RSVP boda',
      subject: subject,
      body: body,
      htmlBody: htmlBody
    });
  } catch (err) {
    console.error('notify: ' + err);
  }
}

// ---------------------------------------------------------------- guest confirmation (never throws)

// Subject, plain body and HTML body of the guest email. Every guest value goes through esc_ in the HTML.
function guestMail_(code, inv, data, version) {
  var editUrl = SITE + '/rsvp?c=' + code;
  var lines = [];
  var html = [];
  var para = function (text, inner) {
    lines.push(text, '');
    html.push('<p style="margin:0 0 16px">' + (inner || esc_(text)) + '</p>');
  };
  var items = function (arr) {
    arr.forEach(function (s) { lines.push('- ' + s); });
    lines.push('');
    html.push('<ul style="margin:0 0 16px;padding-left:20px">' +
      arr.map(function (s) { return '<li>' + esc_(s) + '</li>'; }).join('') + '</ul>');
  };
  var editLink = '<a href="' + esc_(editUrl) + '" style="color:#49171D">' + esc_(editUrl) + '</a>';
  var editText = 'Si necesitan cambiar algo, pueden hacerlo hasta el ' + GUEST_EDIT_UNTIL + ' en: ';
  var editPara = function () { para(editText + editUrl, esc_(editText) + editLink); };
  var signOff = function () { para('Con cariño,'); para('Irlanda & Tomas'); };

  if (data.attending) {
    para('Hola, ' + inv.name);
    para(version > 1
      ? 'Hemos recibido los cambios en su respuesta.'
      : 'Hemos recibido su confirmación para nuestra boda el 26 de junio de 2027 en Casa Miralles, Cataluña.');
    para('Estas son las personas de su invitación:');
    items(data.people.map(function (p) {
      return p.fullName + ' · menú: ' + MENU_LABEL[p.menu] +
        (p.allergies ? ' · alergias: ' + p.allergies : '');
    }));
    para('Transporte: ' + TRANSPORT_LABEL[data.transport]);
    editPara();
    para('Les adjuntamos la invitación para su calendario.');
    signOff();
  } else {
    para('Hola, ' + inv.name);
    para('Gracias por su respuesta. Sentimos mucho que no puedan acompañarnos en nuestra boda.');
    editPara();
    signOff();
  }

  var heading = data.attending ? 'Confirmación de asistencia' : 'Hemos recibido su respuesta';
  return {
    subject: data.attending
      ? 'Confirmación de asistencia · Boda de Irlanda & Tomas'
      : 'Hemos recibido su respuesta · Boda de Irlanda & Tomas',
    body: lines.join('\n').trim(),
    htmlBody: '<div style="font-family:Georgia,serif;color:#49171D;background:#ffffff;font-size:16px;line-height:1.5;max-width:560px">' +
      '<h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;color:#49171D;margin:0 0 16px">' +
      esc_(heading) + '</h1>' + html.join('') + '</div>'
  };
}

// RFC 5545 text escaping for SUMMARY, LOCATION and DESCRIPTION.
function icsText_(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

// Calendar invitation: same event as src/lib/rsvp-ics.ts (the site's download). Times in UTC.
function icsFile_(code) {
  var stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Irlanda y Tomas//RSVP//ES',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    'UID:boda-' + code.toLowerCase() + '@boda.irlanda.tomasmadariaga.com',
    'DTSTAMP:' + stamp,
    'DTSTART:20270626T142000Z',
    'DTEND:20270627T000000Z',
    'SUMMARY:' + icsText_('Boda de Irlanda & Tomas'),
    'LOCATION:' + icsText_('Casa Miralles, Cataluña'),
    'DESCRIPTION:' + icsText_('Más información: ' + SITE),
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n') + '\r\n';
}

// Confirmation to the guest, only when they gave an email. Skipped when the daily quota is used up.
// The RSVP is already saved when this runs, so any failure is logged and swallowed.
function confirmGuest_(code, inv, data, version) {
  try {
    if (!data.email) return;
    if (MailApp.getRemainingDailyQuota() < 1) {
      console.error('confirmGuest: no email quota left');
      return;
    }
    var mail = guestMail_(code, inv, data, version);
    var to = recipients_();
    var msg = {
      to: data.email,
      name: 'Irlanda & Tomas',
      subject: mail.subject,
      body: mail.body,
      htmlBody: mail.htmlBody
    };
    if (to.length) msg.replyTo = to[0];
    if (data.attending) {
      msg.attachments = [Utilities.newBlob(icsFile_(code), 'text/calendar', 'boda-irlanda-tomas.ics')];
    }
    MailApp.sendEmail(msg);
  } catch (err) {
    console.error('confirmGuest: ' + err);
  }
}

// ---------------------------------------------------------------- spreadsheet menu actions

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Boda')
    .addItem('Generar códigos', 'generateCodes')
    .addItem('Rellenar enlaces', 'fillLinks')
    .addItem('Configurar hoja', 'setup')
    .addItem('Probar email', 'testEmail')
    .addToUi();
}

function randomCode_() {
  var s = '';
  for (var i = 0; i < CODE_LENGTH; i++) {
    s += CODE_ALPHABET.charAt(Math.floor(Math.random() * CODE_ALPHABET.length));
  }
  return s;
}

// Fills the codigo column for rows that have a nombre_invitacion but no code yet. Unique across the sheet.
function generateCodes() {
  var t = table_(SHEET_INV);
  need_(t.map, ['codigo', 'nombre_invitacion']);
  var used = Object.create(null);
  t.rows.forEach(function (r) {
    var c = normCode_(r[t.map.codigo]);
    if (c) used[c] = true;
  });
  var changed = 0;
  t.rows.forEach(function (r, i) {
    if (cellStr_(r[t.map.codigo]) !== '' || cellStr_(r[t.map.nombre_invitacion]) === '') return;
    var code;
    do { code = randomCode_(); } while (used[code]);
    used[code] = true;
    t.sheet.getRange(i + 2, t.map.codigo + 1).setValue(code);
    changed++;
  });
  SpreadsheetApp.getUi().alert(changed + ' códigos generados.');
}

// Writes the enlace column as a formula: SITE + /rsvp?c= + the codigo cell of the same row.
function fillLinks() {
  var t = table_(SHEET_INV);
  need_(t.map, ['codigo', 'enlace']);
  var codeCol = colLetter_(t.map.codigo);
  var filled = 0;
  t.rows.forEach(function (r, i) {
    if (cellStr_(r[t.map.codigo]) === '') return;
    var rowNum = i + 2;
    t.sheet.getRange(rowNum, t.map.enlace + 1)
      .setFormula('="' + SITE + '/rsvp?c="&' + codeCol + rowNum);
    filled++;
  });
  SpreadsheetApp.getUi().alert(filled + ' enlaces escritos.');
}

function ensureSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastColumn() === 0 || cellStr_(sh.getRange(1, 1).getValue()) === '') {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else {
    // Existing sheet: append any header added in a later version (e.g. email). Columns are found by name.
    var have = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(key_);
    var missing = headers.filter(function (h) { return have.indexOf(key_(h)) < 0; });
    if (missing.length) sh.getRange(1, sh.getLastColumn() + 1, 1, missing.length).setValues([missing]);
  }
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold');
  return sh;
}

function listRule_(values) {
  return SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(false).build();
}

function setColumnRule_(sh, map, name, rule) {
  if (map[name] === undefined) return;
  sh.getRange(2, map[name] + 1, MAX_ROWS - 1, 1).setDataValidation(rule);
}

function headerMap_(sh) {
  return colMap_(sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]);
}

// Creates tabs and headers if missing, validation, estado formulas, and the Resumen block.
function setup() {
  var inv = ensureSheet_(SHEET_INV, INV_HEADERS);
  var resp = ensureSheet_(SHEET_RESP, RESP_HEADERS);
  var sum = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_SUM) ||
    SpreadsheetApp.getActiveSpreadsheet().insertSheet(SHEET_SUM);

  var im = headerMap_(inv);
  need_(im, ['codigo', 'acompanantes_max', 'fin_de_semana', 'estado']);
  setColumnRule_(inv, im, 'acompanantes_max',
    SpreadsheetApp.newDataValidation().requireNumberBetween(0, 10).setAllowInvalid(false).build());
  setColumnRule_(inv, im, 'fin_de_semana', listRule_(['sí', 'no']));

  var rm = headerMap_(resp);
  need_(rm, RESP_REQUIRED_HEADERS);
  setColumnRule_(resp, rm, 'asiste', listRule_(['sí', 'no']));
  setColumnRule_(resp, rm, 'vigente', listRule_(['sí', 'no']));
  setColumnRule_(resp, rm, 'menu', listRule_(MENUS));
  setColumnRule_(resp, rm, 'transporte', listRule_(TRANSPORTS));
  setColumnRule_(resp, rm, 'rol', listRule_([ROLE_PRINCIPAL, ROLE_COMPANION]));

  // estado: "respondida" when the code has a vigente row with asiste sí/no, else "pendiente".
  var codeCol = colLetter_(im.codigo);
  var respCode = 'Respuestas!' + absRange_(rm.codigo);
  var respCurrent = 'Respuestas!' + absRange_(rm.vigente);
  var statusFormulas = [];
  for (var r = 2; r <= MAX_ROWS; r++) {
    statusFormulas.push(['=IF(' + codeCol + r + '="","",IF(COUNTIFS(' + respCode + ',' + codeCol + r +
      ',' + respCurrent + ',"sí")>0,"respondida","pendiente"))']);
  }
  inv.getRange(2, im.estado + 1, MAX_ROWS - 1, 1).setFormulas(statusFormulas);

  writeResumen_(sum, headerMap_(inv), rm);
  SpreadsheetApp.getUi().alert('Hoja configurada.');
}

// "$B$2:$B$2000" for the column at the given index.
function absRange_(idx) {
  var L = colLetter_(idx);
  return '$' + L + '$2:$' + L + '$' + MAX_ROWS;
}

// "DATE(2027,4,30)" for DEADLINE, read in TZ so the Resumen agrees with the API's cut-off.
function deadlineFormula_() {
  var ymd = Utilities.formatDate(DEADLINE, TZ, 'yyyy-MM-dd').split('-').map(Number);
  return 'DATE(' + ymd.join(',') + ')';
}

// Resumen: every formula is built from header positions (absRange_), never from fixed letters.
// COUNTIFS takes criteria pairs (range, "value"). FILTER takes boolean arrays (range="value").
// Keep the two forms apart: mixing them is what broke the FILTER formulas before.
function writeResumen_(sum, im, rm) {
  need_(im, ['codigo', 'nombre_invitacion', 'estado']);
  need_(rm, RESP_REQUIRED_HEADERS);
  var I = function (name) { return 'Invitaciones!' + absRange_(im[name]); };
  var R = function (name) { return 'Respuestas!' + absRange_(rm[name]); };
  // COUNTIFS criteria pairs: people attending in the current (vigente) version.
  var ATTENDING = R('asiste') + ',"sí",' + R('vigente') + ',"sí"';
  // FILTER condition: current version only.
  var CURRENT = R('vigente') + '="sí"';
  var ifEmpty = function (f) { return '=IFERROR(' + f + ',"—")'; }; // FILTER with no matches is #N/A

  sum.clear();
  var rows = [
    ['Invitaciones totales', '=COUNTA(' + I('codigo') + ')'],
    ['Invitaciones respondidas', '=COUNTIF(' + I('estado') + ',"respondida")'],
    ['Invitaciones pendientes', '=COUNTIF(' + I('estado') + ',"pendiente")'],
    ['Personas que asisten', '=COUNTIFS(' + ATTENDING + ')'],
    ['Menú adulto', '=COUNTIFS(' + R('menu') + ',"adulto",' + ATTENDING + ')'],
    ['Menú infantil', '=COUNTIFS(' + R('menu') + ',"infantil",' + ATTENDING + ')'],
    ['Menú vegetariano', '=COUNTIFS(' + R('menu') + ',"vegetariano",' + ATTENDING + ')'],
    ['Transporte ida (personas)', '=COUNTIFS(' + R('transporte') + ',"ida",' + ATTENDING + ')'],
    ['Transporte vuelta (personas)', '=COUNTIFS(' + R('transporte') + ',"vuelta",' + ATTENDING + ')'],
    ['Transporte ambos (personas)', '=COUNTIFS(' + R('transporte') + ',"ambos",' + ATTENDING + ')'],
    ['Días hasta la fecha límite', '=MAX(0,' + deadlineFormula_() + '-TODAY())']
  ];
  sum.getRange(1, 1, 1, 2).setValues([['Concepto', 'Valor']]);
  sum.getRange(2, 1, rows.length, 1).setValues(rows.map(function (r) { return [r[0]]; }));
  sum.getRange(2, 2, rows.length, 1).setFormulas(rows.map(function (r) { return [r[1]]; }));
  
  sum.getRange(1, 4, 1, 3).setValues([['Alergias (personas)', 'Canciones', 'Invitaciones pendientes']]);
  sum.getRange(2, 4).setFormula(ifEmpty('FILTER(' + R('nombre_completo') + '&": "&' + R('alergias') + ',' +
    R('alergias') + '<>"",' + CURRENT + ')'));
  sum.getRange(2, 5).setFormula(ifEmpty('UNIQUE(FILTER(' + R('cancion') + ',' + R('cancion') + '<>"",' + CURRENT + '))'));
  sum.getRange(2, 6).setFormula(ifEmpty('FILTER(' + I('codigo') + '&" · "&' + I('nombre_invitacion') + ',' +
    I('estado') + '="pendiente")'));
  sum.getRange(1, 1, 1, 6).setFontWeight('bold');
}

// Sends a test email to NOTIFY_TO. Surfaces errors (unlike the RSVP notification).
function testEmail() {
  var ui = SpreadsheetApp.getUi();
  var to = recipients_();
  if (!to.length) {
    ui.alert('Falta la propiedad de script NOTIFY_TO (Configuración del proyecto → Propiedades del script).');
    return;
  }
  try {
    MailApp.sendEmail({
      to: to.join(','),
      name: 'RSVP boda',
      subject: 'RSVP [prueba] correo de prueba',
      body: 'Si recibes este correo, el aviso de nuevas respuestas funciona.',
      htmlBody: '<p>Si recibes este correo, el aviso de nuevas respuestas funciona.</p>'
    });
    ui.alert('Correo de prueba enviado a ' + to.length + ' destinatario(s).');
  } catch (err) {
    ui.alert('No se pudo enviar: ' + err);
  }
}
