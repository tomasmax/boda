# RSVP API contract (front ↔ Apps Script)

Single Apps Script web app URL → `PUBLIC_RSVP_API_URL`. Every response is JSON with HTTP 200, and errors go in the body. Dates are ISO 8601 with offset.

## GET `?code=CODE`

The parameter is `code`, not `c`: Apps Script reserves `c` and `sid` and drops requests that use them.
Look up an invitation. The code is case-insensitive and trimmed.

```json
// 200 OK, found
{
  "ok": true,
  "invitation": {
    "code": "A8F3K2",
    "name": "Familia García",          // nombre_invitacion (shown as "Hola, Familia García")
    "primaryGuest": "Juan García",     // invitado_principal (prefills person[0].fullName)
    "companions": ["Pablo García"],    // acompanantes: named companions, in sheet order (0..10, may be [])
    "maxCompanions": 3,                // effective companion slots: max(acompanantes_max, companions.length)
    "weekend": true                    // fin_de_semana → show link to private page on success
  },
  "closed": false,                     // true after 2027-04-30T23:59:00+02:00
  "deadline": "2027-04-30T23:59:00+02:00",
  "response": null                     // or the current (vigente) response, same shape as POST body minus code (email: "" when none)
}
// not found
{ "ok": false, "error": "not_found" }
// too many not-found lookups in an hour (backend protection)
{ "ok": false, "error": "rate_limited" }
// internal failure
{ "ok": false, "error": "server" }
```

## POST (body = JSON string, `Content-Type: text/plain;charset=utf-8`)
```json
{
  "code": "A8F3K2",
  "attending": true,
  "people": [                                   // attending=false → people may be [] 
    { "fullName": "Juan García López", "role": "principal",  "menu": "adulto",      "allergies": "" },
    { "fullName": "Ana Pérez Ruiz",    "role": "acompanante","menu": "vegetariano", "allergies": "frutos secos" }
  ],
  "transport": "ambos",                         // "ida" | "vuelta" | "ambos" | "no"   (required if attending)
  "lodging": "Hotel en Cardona",                // optional, ≤200 chars
  "song": "September - Earth, Wind & Fire",     // optional, ≤200 chars
  "message": "¡Qué ganas!",                     // optional, ≤1000 chars
  "email": "ana@ejemplo.com"                    // optional, ≤254 chars, see below
}
```
`companions` comes from the optional `acompanantes` column: names separated by commas, trimmed, empty items dropped, at most 10. `maxCompanions` is the effective number of companion slots, so it is never smaller than `companions.length`. The front uses `companions` to prefill the companion rows (a companion who is not coming is simply left out of `people`; the POST payload does not change).

Validation: the code must exist. If attending, `1 ≤ people.length ≤ 1 + maxCompanions`, `people[0].role = principal`, `fullName` is 2–120 chars, `menu ∈ {adulto, infantil, vegetariano}`, `allergies` ≤ 300 chars. `email` is optional: empty or absent is fine; otherwise it must be ≤254 chars and match `^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$` (no commas or semicolons, so it is always a single recipient) (invalid → `invalid` with `details: "email"`). The deadline must not have passed. Rate limit: 10 submissions per code per day.

### Guest confirmation email
After a successful save, if `email` is set, the API sends one email to it (`MailApp`, sender name "Irlanda & Tomas", `replyTo` = first address of `NOTIFY_TO`). It never affects the response: a failure, or no quota left (`MailApp.getRemainingDailyQuota() < 1`), is logged and skipped.
- Attending: subject "Confirmación de asistencia · Boda de Irlanda & Tomas", with the people, transport and the edit link, and `boda-irlanda-tomas.ics` attached (same event as the site's "Añadir al calendario").
- Not attending: subject "Hemos recibido su respuesta · Boda de Irlanda & Tomas", no attachment.
- A change (version > 1) says "Hemos recibido los cambios en su respuesta" instead.

```json
{ "ok": true, "savedAt": "2027-02-01T18:22:10+01:00", "weekend": true }
{ "ok": false, "error": "closed" | "not_found" | "invalid" | "rate_limited" | "busy" | "server", "details": "people[1].fullName" }
```

`server` means an internal failure on our side. The front shows the retry copy ("Algo ha fallado de nuestro lado. Vuelve a intentarlo en un momento.") with a retry button.

## Mock (frontend only)
Same contract, stored in localStorage. The mock is used only in `astro dev` when `PUBLIC_RSVP_API_URL` is empty, or when `PUBLIC_RSVP_MOCK=1`. A production build without the API URL (and without `PUBLIC_RSVP_MOCK=1`) returns `not_configured` without logging anything, and `/rsvp` shows the "Muy pronto" state instead of the form. The mock never runs in production by default.

- Codes: `TEST01` (0 companions, weekend:false), `TEST02` (1, weekend:true), `TEST03` (3, weekend:false), `CLOSED` (1, closed:true, forced). Any other code → not_found.
- The deadline is read from `site.md` (`rsvpDeadline`). After it, every code returns `closed:true` and POST returns `closed`.
- POST applies the same validation as above and returns `invalid` with `details` (e.g. `people[1].fullName`).
- GET does not return `savedAt`; only POST does.
- Simulated latency of ~600 ms, in dev only.

## Sheet
- **Invitaciones**: `codigo | nombre_invitacion | invitado_principal | acompanantes_max | acompanantes | fin_de_semana | grupo | notas | enlace (formula) | estado (formula)`
  - `acompanantes` is optional for the script: names separated by commas (`Pablo García, Marta López`). A sheet without this column works, with `companions: []`. Existing sheets get the header added by **Configurar hoja** (see `apps-script/README.md`).
- **Respuestas** (one row per person; a "no" answer = 1 row with an empty person): `fecha | codigo | nombre_invitacion | version | asiste | nombre_completo | rol | menu | alergias | transporte | alojamiento | cancion | mensaje | email | vigente`
  - `email` is optional for the script: a sheet without this column still saves responses (the email is not stored, the guest mail is still sent). Existing sheets get the header added by hand (see `apps-script/README.md`).
- **Resumen**: formulas only.
- **Invitados** (generated by the script, do not edit): one row per person of every invitation with a code. Headers: `invitación | código | nombre | rol | estado | menú | alergias | transporte | alojamiento | grupo`. `rol` is `principal` or `acompañante`; `estado` is `✅ Viene`, `❌ No viene` or `⏳ Pendiente`. Pending invitations show the principal, the named companions and one `(+1 sin nombre)` row per unnamed slot. A current "yes" shows each person of the response, then the named companions missing from it as `❌ No viene`. A "no" shows everyone as `❌ No viene`. Totals sit in `L:M` as COUNTIF(S) formulas. The tab is rebuilt after every saved RSVP (a failure there is logged and does not fail the save) and by **Boda → Actualizar invitados** or **Configurar hoja**.

Private page URL (for `weekend:true`): `/fds-jmv3bkvv`. The front adds it to the success view only after a POST with `weekend:true`; it does not appear in the HTML of `/rsvp`.
Links to the form: `<site>/rsvp/?c=CODE`, where `<site>` is `SITE_URL` + `BASE_PATH` (`https://boda.irlanda.tomasmadariaga.com`).
Notification recipients come from Script Property `NOTIFY_TO` (never committed).
