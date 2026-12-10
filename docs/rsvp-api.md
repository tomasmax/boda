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
    "maxCompanions": 3,                // acompanantes_max (0..n)
    "weekend": true                    // fin_de_semana → show link to private page on success
  },
  "closed": false,                     // true after 2027-04-30T23:59:00+02:00
  "deadline": "2027-04-30T23:59:00+02:00",
  "response": null                     // or the current (vigente) response, same shape as POST body minus code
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
  "message": "¡Qué ganas!"                      // optional, ≤1000 chars
}
```
Validation: the code must exist. If attending, `1 ≤ people.length ≤ 1 + maxCompanions`, `people[0].role = principal`, `fullName` is 2–120 chars, `menu ∈ {adulto, infantil, vegetariano}`, `allergies` ≤ 300 chars. The deadline must not have passed. Rate limit: 10 submissions per code per day.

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
- **Invitaciones**: `codigo | nombre_invitacion | invitado_principal | acompanantes_max | fin_de_semana | grupo | notas | enlace (formula) | estado (formula)`
- **Respuestas** (one row per person; a "no" answer = 1 row with an empty person): `fecha | codigo | nombre_invitacion | version | asiste | nombre_completo | rol | menu | alergias | transporte | alojamiento | cancion | mensaje | vigente`
- **Resumen**: formulas only.

Private page URL (for `weekend:true`): `/fds-jmv3bkvv`. The front adds it to the success view only after a POST with `weekend:true`; it does not appear in the HTML of `/rsvp`.
Links to the form: `<site>/rsvp/?c=CODE`, where `<site>` is `SITE_URL` + `BASE_PATH` (`https://boda.irlanda.tomasmadariaga.com`).
Notification recipients come from Script Property `NOTIFY_TO` (never committed).
