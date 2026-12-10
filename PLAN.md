# Web de la boda de Irlanda y Tomás: plan de ejecución con un equipo de agentes

> **Objetivo:** una web de boda espectacular, elegante, rápida y accesible, que se vea perfecta en el móvil y no tenga el típico aspecto de web hecha por IA.
> **URL:** https://boda.irlanda.tomasmadariaga.com · **Repo:** `boda-irlanda-tomas` (público) · **Fecha de la boda:** 26/06/2027 · **Fecha límite del RSVP:** 30/04/2027 · **Invitaciones:** unas 150

---

## 0. Entradas

| Archivo                                     | Qué es                                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `references/content.md`                     | Textos de referencia, organizados en 11 secciones (es la fuente de verdad para los textos) |
| `references/web-ui.svg`                     | Diseño de escritorio de 1440×5473 px. Los textos están convertidos a trazados (paths)      |
| `src/assets/hero-photobooth.png`            | Tira de fotomatón del hero (1148×1318)                                                     |
| `references/assets/hero-cinta.png`          | Trozo de cinta adhesiva de papel que va sobre la tira (2172×724, PNG con transparencia)    |
| `references/assets/lugar-casa-miralles.png` | Foto aérea de Casa Miralles (1280×853)                                                     |
| `references/assets/_render-completo.png`    | El SVG renderizado a PNG, para comparar visualmente                                        |

### Lenguaje visual extraído del SVG

- **Fondo:** burdeos `#49171D` en toda la página. **Texto y trazos:** marfil `#F9F6EE`.
- **Tres tipografías:**
  - **Script caligráfica** para los nombres, las etiquetas del horario y "Catalunya". Candidatas: _Pinyon Script_, _Great Vibes_ o _Italianno_.
  - **Serif itálica de alto contraste** para las cifras del contador, las horas y "días/horas/minutos". Candidatas: _Cormorant Garamond Italic_ o _Playfair Display Italic_.
  - **Sans neutra** para los títulos en mayúsculas ("LUGAR & FECHA") y el texto de lectura. Se parece a _Inter_.
- **Iconos de línea fina** dibujados a mano: un arco con puerta (Llegada), dos meñiques entrelazados (Ceremonia) y una bola de discoteca con destellos (Fiesta). **Falta el icono del Banquete**, hay que crearlo con el mismo estilo (por ejemplo, copas brindando).
- **Composición editorial:** los títulos de sección van alternando entre la izquierda, el centro y la derecha, con mucho aire. El hero tiene la tira de fotomatón ligeramente girada y la cinta encima.
- **Navegación:** LA BODA · FAQs · RSVP · CONTACTO.
- **Secciones que en el SVG están vacías** (hay que diseñarlas con el mismo lenguaje): Dress code, RSVP, FAQ, Regalos, Contacto y la parte privada.

### Diferencias entre el diseño y el contenido (confirmar con la pareja)

| Tema                  | SVG                                             | content.md                                             | Propuesta                                                   |
| --------------------- | ----------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- |
| Nombres               | Irlanda & Tomas                                 | Irlanda & Tomy                                         | Usar lo que diga `content.md`                               |
| Año                   | 26.06.2026                                      | 26 · 06 · 2027                                         | **2027**                                                    |
| Horario               | 16:20 / 17:00 / 18:00 / 18:00 (4 pasos)         | 16:30 / 17:00 / 18:15 / 20:30 / 23:00 (5 pasos)        | Usar lo que diga `content.md` (se añade el icono de Cóctel) |
| Viaje                 | "Cómo llegar" + "Alojamiento" (texto duplicado) | Alojamiento en Cardona/Solsona + Transporte            | Usar lo que diga `content.md`                               |
| RSVP en el formulario | —                                               | transporte (Ida/Vuelta/Ambos/No), alojamiento previsto | Añadir esos campos a la Sheet                               |

---

## 1. Arquitectura

```
boda-irlanda-tomas/
├─ src/
│  ├─ content/                  ← textos editables (Content Collections + Zod)
│  │  ├─ site.md                (frontmatter: nombres, fecha, lugar, rsvpDeadline, email, teléfono)
│  │  ├─ sections/
│  │  │  ├─ 01-hero.md  02-lugar.md  03-boda.md  04-dress-code.md
│  │  │  ├─ 05-alojamiento.md  06-transporte.md  07-rsvp.md
│  │  │  ├─ 08-faq.md  09-regalos.md (IBAN + titular)  10-contacto.md
│  │  └─ private/
│  │     └─ fin-de-semana.md    (viernes + domingo)
│  ├─ content.config.ts         ← esquemas (horario[], faq[], alojamientos[]...)
│  ├─ components/
│  │  ├─ Nav.astro  Hero.astro  Countdown.astro (isla JS mínima)
│  │  ├─ Section.astro (alineación left|center|right)  Timeline.astro
│  │  ├─ Weather.astro  StayCard.astro  Faq.astro (<details>)  Gift.astro (copiar IBAN)
│  │  ├─ icons/ (Llegada, Ceremonia, Coctel, Banquete, Fiesta, Sol, Luna, Bus… SVG inline)
│  │  └─ rsvp/RsvpForm.astro + rsvp.ts (vanilla TS)
│  ├─ layouts/Base.astro        ← noindex, fuentes, tokens, View Transitions
│  ├─ pages/
│  │  ├─ index.astro            (parte pública, scroll de una sola página)
│  │  ├─ rsvp.astro             (/rsvp?c=CODIGO)
│  │  ├─ [privateSlug].astro    (/fds-<slug-aleatorio>, fin de semana)
│  │  └─ 404.astro
│  └─ styles/ tokens.css  global.css
├─ public/ robots.txt (Disallow: /)  CNAME  favicon.svg  og.jpg
├─ apps-script/ Code.gs  appsscript.json  README.md (cómo desplegarlo)
├─ sheet-template/ invitaciones.csv  (cabeceras + 3 filas de prueba)
├─ references/  (diseño y contenido de partida, no se publica)
└─ .github/workflows/deploy.yml
```

**Stack:** Astro 5 (estático), CSS nativo con custom properties (sin Tailwind, así controlamos al 100% la estética), TypeScript, `astro:assets` para imágenes AVIF/WebP responsive y fuentes autoalojadas con `@fontsource` (sin peticiones a Google).
**JS en el cliente:** solo el contador, el formulario del RSVP, el botón de copiar IBAN y las animaciones al hacer scroll (`IntersectionObserver` o CSS `animation-timeline: view()` con fallback). Objetivo: **< 15 KB de JS**.

---

## 2. Equipo de agentes

| #   | Agente                                   | Tipo                                               | Skills y herramientas                                                                                                           | Responsabilidad                                                                                                                                                                                                  |
| --- | ---------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A0  | **Orquestador** (sesión principal)       | —                                                  | `fe-rail:fe-analyst`, `mattpocock-skills:grilling`                                                                              | Reparte el trabajo, resuelve dudas con la pareja, integra y valida las puertas de calidad                                                                                                                        |
| A1  | **Analista de diseño**                   | `fe-rail:fe-vision`                                | modo extracción sobre `_render-completo.png` y el SVG                                                                           | Sacar `design-tokens.md`: colores, escala tipográfica, espaciados, posiciones y estilo de los iconos                                                                                                             |
| A2  | **Director de arte / sistema de diseño** | general-purpose                                    | `frontend-design`, `superdesign`, `vectorlab: typography · colour-palette · spacing · anti-slop · motion`                       | Elegir las fuentes definitivas, los tokens (`tokens.css`), la escala fluida con `clamp()` y diseñar las secciones vacías. Proponer 2 o 3 variantes de las secciones vacías en Superdesign                        |
| A3  | **Investigador técnico**                 | `fe-rail:fe-researcher`                            | `context7`, `modern-web-guidance`                                                                                               | Repasar lo último de Astro 5 (Content Layer, `astro:assets`, View Transitions, fuentes) y las restricciones de Apps Script (CORS, redirecciones 302, cuotas de MailApp)                                          |
| A4  | **Ingeniero base**                       | general-purpose                                    | `modern-web-guidance`, context7                                                                                                 | Montar Astro 5, las colecciones con Zod, `Base.astro`, `noindex`, `robots.txt`, CNAME, el workflow de deploy y la canalización de fuentes e imágenes                                                             |
| A5  | **Ingeniero UI (sección pública)**       | general-purpose                                    | `frontend-design`, `vectorlab: spacing · typography · viewports · motion · transitions · reduced-motion`, `modern-web-guidance` | Programar Nav, Hero, Countdown, Lugar, Timeline, Dress code y clima, Alojamiento, Transporte, FAQ, Regalos, Contacto y Footer                                                                                    |
| A6  | **Ilustrador de iconos**                 | general-purpose                                    | `frontend-design`, `figma:generate_vector_illustration` (opcional)                                                              | Extraer del SVG los iconos que ya existen como componentes inline y crear con el mismo trazo **Cóctel, Banquete, Sol, Luna, Bus, Cama y Regalo**                                                                 |
| A7  | **Ingeniero RSVP (frontend)**            | general-purpose                                    | `vectorlab: forms · labels · errors · verbs · loaders · empty-states · defaults · keyboard`                                     | Programar `/rsvp`: buscar por código, formulario dinámico por persona, estados (carga, error, cerrado, enviado), guardar borrador en `localStorage` y editar la respuesta                                        |
| A8  | **Ingeniero RSVP (Apps Script + Sheet)** | general-purpose                                    | `fe-rail:fe-researcher` para dudas                                                                                              | Escribir `Code.gs` (doGet/doPost, LockService, deduplicación, email con MailApp, comprobación de la fecha límite), la plantilla de la Sheet, la pestaña Resumen con fórmulas y un generador de códigos y enlaces |
| A9  | **Auditor de accesibilidad**             | `fe-rail:fe-a11y-auditor --live`                   | chrome-devtools-mcp, `vectorlab:keyboard`                                                                                       | WCAG 2.1 AA: contraste del marfil sobre burdeos y de la script en tamaños pequeños, foco, lectores de pantalla y formulario                                                                                      |
| A10 | **Auditor de rendimiento**               | `fe-rail:fe-perf-auditor --live`                   | chrome-devtools-mcp                                                                                                             | LCP, CLS, peso de las imágenes, subconjuntos de fuentes y JS                                                                                                                                                     |
| A11 | **QA visual**                            | `fe-rail:fe-vision` (modo comparación)             | chrome-devtools-mcp (capturas a 375, 768 y 1440)                                                                                | Comparar la implementación con `_render-completo.png` y dar un veredicto en JSON por sección                                                                                                                     |
| A12 | **Revisor de código y UX**               | `fe-rail:fe-reviewer`                              | `vectorlab:ux-audit`, `code-review`                                                                                             | Revisión final en 4 ejes y auditoría UX con todas las skills de vectorlab                                                                                                                                        |
| A13 | **Git y PR**                             | `fe-rail:fe-git-operator` y `fe-rail:fe-pr-author` | —                                                                                                                               | Commits convencionales por fase y PR por fase                                                                                                                                                                    |

---

## 3. Fases y dependencias

```
F0 Descubrimiento ──┬─► F1 Base ─┬─► F3 UI pública ──┐
  (A1, A2, A3 en    │            ├─► F4 RSVP front ──┼─► F6 Calidad ─► F7 Lanzamiento
   paralelo)        └─► F2 Iconos┘   F5 Apps Script ─┘   (A9–A12 en paralelo)
                                     (A8, paralelo a F1–F4)
```

### F0 · Descubrimiento (en paralelo: A1, A2 y A3)

- **A1** → `docs/design-tokens.md`: los hex exactos, las medidas del layout a 1440, la posición y alineación de cada título, el grosor del trazo de los iconos y la rotación de la tira de fotomatón.
- **A2** → `docs/art-direction.md`:
  - Fuentes definitivas con su licencia. La script tiene que tener los acentos y la "ñ" de "días" y "Banquete".
  - Escala tipográfica fluida.
  - **Concepto de animaciones**, con criterio: la tira de fotomatón entra con un ligero giro y la cinta "se pega"; las cifras del contador cambian con un fundido; la línea del horario se va dibujando con el scroll (trazo SVG); los títulos aparecen escalonados. Todo respetando `prefers-reduced-motion`.
  - Diseño de las secciones vacías (Dress code con la paleta "summer colorful" y el clima de tarde y madrugada, RSVP, FAQ con acordeón, Regalos con tarjeta e IBAN y botón de copiar, Contacto, Footer con monograma) y de la página privada del fin de semana. Como el resto de la web es burdeos, aquí se podría usar marfil de fondo para que se note que es un "pase VIP".
  - 2 o 3 variantes en Superdesign de las secciones vacías y del layout móvil del hero.
- **A3** → `docs/tech-notes.md`: el esquema de Content Collections con el Content Layer de Astro 5, `astro:assets` con `<Picture>` en AVIF, View Transitions (`<ClientRouter />`), el envío a Apps Script como `text/plain` para evitar el preflight y cómo seguir la redirección, la cuota de MailApp (100 al día con Gmail) y LockService.
- **Puerta de paso:** el orquestador revisa los tres documentos y **se hacen 3 preguntas a la pareja** (diferencias de la tabla de arriba, elección entre las variantes y email que recibe los avisos).

### F1 · Base (A4)

1. `npm create astro@latest` (Astro 5, TS strict), `@fontsource/*`, `astro-icon` no hace falta.
2. `content.config.ts` con los esquemas Zod: `site`, `sections` (frontmatter estructurado: `timeline[]`, `faq[]`, `stays[]`, `weather{}`, `gift{iban, holder, concept}`) y `private`.
3. **Pasar `content.md` a los `.md` de `src/content/`**. Los datos estructurados van al frontmatter y la prosa al cuerpo. Los huecos `[...]` se marcan con `TODO:` y se sacan en un aviso de desarrollo.
4. `Base.astro`: `<meta name="robots" content="noindex,nofollow,noarchive">`, `lang="es"`, `theme-color` `#49171D`, Open Graph con og.jpg para que el enlace quede bonito en WhatsApp, `<ClientRouter />` y la precarga de 2 fuentes.
5. `tokens.css` (los de A2) y `global.css` (reset, `text-wrap: balance/pretty`, `::selection`, `scroll-behavior` y `scroll-margin-top` para la navegación).
6. `public/robots.txt` con `Disallow: /`, sin sitemap. `public/CNAME`.
7. `.github/workflows/deploy.yml` con `withastro/action` y `actions/deploy-pages`.
8. Optimizar las imágenes de `references/assets` → `src/assets/` (el PNG de la cinta, sin que pierda la transparencia).

- **Puerta de paso:** `astro check` y `astro build` sin errores ni avisos; `dist/` < 1 MB sin contar imágenes.

### F2 · Iconos (A6, paralelo a F1)

- Sacar del SVG los trazos de los 3 iconos que ya existen y convertirlos en componentes `.astro` con `viewBox` limpio y `stroke="currentColor"`.
- Crear Cóctel, Banquete, Sol, Luna, Bus, Cama, Regalo y Corazón/Monograma con el mismo trazo y el mismo estilo de dibujo a mano.
- **Puerta de paso:** hoja de contacto (`/dev/icons` en desarrollo) revisada por A2 para comprobar que son coherentes entre sí.

### F3 · UI pública (A5, después de F1 y F2)

Cada sección es un componente que lee su `.md`. Se hace en este orden y con una captura a 375 y a 1440 tras cada una:

1. **Nav**: fija, con fondo transparente que se vuelve burdeos con desenfoque al hacer scroll. En el móvil, menú a pantalla completa con la script grande. Marca la sección activa con `IntersectionObserver`.
2. **Hero**: nombres en script grande, la tira de fotomatón girada unos -4° con la cinta encima y una sombra suave, la fecha en sans ligera y "Catalunya" en script. Entrada animada.
3. **Countdown**: días, horas y minutos con separadores verticales (y segundos sutiles solo en escritorio). Se pinta en el servidor con un valor aproximado para que no salte el layout. Cuando llegue el día muestra "¡Hoy nos casamos!" y después, "¡Gracias por venir!".
4. **Lugar y fecha**: foto aérea con un ligero efecto Ken Burns o parallax al scroll y bloque de texto (FECHA / EL LUGAR / descripción / "Ver en Google Maps" y "Cómo llegar").
5. **La boda (Timeline)**: 5 pasos con icono, hora en serif itálica y nombre en script. En escritorio va en horizontal y en el móvil en vertical, con la línea dibujándose con el scroll.
6. **Dress code y clima**: el titular "Formal & colorful — think summer", una paleta de muestras de color sugeridas (para inspirar, sin obligar), aviso sobre el calzado y tarjetas de tarde (sol, 25–28 °C) y madrugada (luna, 15–18 °C).
7. **Viaje y alojamiento**: tarjetas para Cardona, Solsona y Otros, que se ven en estado "Próximamente" mientras tengan `TODO`.
8. **Transporte**: texto e icono de bus, y una lista de "lo que compartiremos" en estado pendiente.
9. **RSVP (en la home)**: texto y fecha límite y un botón que indica "usa el enlace de tu invitación". Si se entra con `?c=` en la URL, lleva directamente a `/rsvp?c=`.
10. **FAQ**: acordeón con `<details>`/`<summary>` (accesible sin JS), con un icono que gira y animación de altura usando `interpolate-size` y fallback.
11. **Regalos**: texto, tarjeta con titular e IBAN con espacios cada 4 cifras y botón "Copiar IBAN" con confirmación accesible (`aria-live`).
12. **Contacto y footer**: email, teléfono o enlace de WhatsApp y el monograma "I & T" con la fecha.

- **Detalles que marcan la diferencia:** grano de papel muy sutil en el fondo (SVG `feTurbulence` con opacidad del 3–4%), `::selection` en marfil y burdeos, cursor normal y no personalizado (para no caer en lo cutre), transiciones entre `/` y `/rsvp` con View Transitions y el nombre del invitado "volando".
- **Puerta de paso:** QA visual (A11) para cada sección con una puntuación de al menos 8/10, cero scroll horizontal a 375 px y Lighthouse con al menos 95 en las cuatro categorías.

### F4 · RSVP frontend (A7, después de F1; se integra con F5)

**Flujo** (`/rsvp?c=CODIGO`):

1. Si no hay código o no es válido, se muestra un estado vacío amable: "No encontramos tu invitación, revisa el enlace o escríbenos" con un enlace al contacto.
2. Pantalla de carga (skeleton si tarda más de 300 ms) mientras el `GET` devuelve `{nombreInvitacion, invitadoPrincipal, acompanantesMax, respuestaPrevia?, cerrado}`.
3. Saludo: "Hola, _Familia García_" en script, con View Transition desde la home.
4. **Paso 1:** ¿Venís a la boda? Dos tarjetas grandes de **Sí, allí estaremos** y **No podremos ir**. Si es No, se pide un mensaje opcional y se envía.
5. **Paso 2, por persona:** el invitado principal (con el nombre completo ya rellenado y editable) y "**+ Añadir acompañante**" hasta `acompanantesMax`. Por cada persona: nombre completo, menú (Adulto / Infantil / Vegetariano como tarjetas de radio) y alergias o intolerancias (texto opcional).
6. **Paso 3, logística:** transporte (Ida / Vuelta / Ambos / No), dónde se van a alojar (opcional) y un mensaje para la pareja (opcional).
7. Resumen y botón **"Enviar confirmación"**, desactivado solo mientras se envía.
8. Pantalla de éxito: "¡Gracias!" con una animación sutil de confeti o pétalos (y nada si el usuario tiene `reduced-motion`), el resumen, "puedes modificarla hasta el 30/04/2027" y un enlace para añadir al calendario (.ics).

- **Reglas de UX (vectorlab):** etiquetas siempre visibles, validación al salir del campo, el error desaparece en cuanto se corrige, mensajes que no culpan a nadie y ofrecen solución, botones con verbos concretos (nada de "Enviar" a secas ni "OK"), borrador guardado en `localStorage`, navegación completa con el teclado y botones de al menos 44 px.
- **Pasada la fecha límite**, el formulario pasa a solo lectura con el mensaje "El plazo terminó, escríbenos si necesitas cambiar algo".
- **Mock local:** `RSVP_API_URL` vacío usa un mock con los códigos `TEST01` (0 acompañantes), `TEST02` (1) y `TEST03` (3).

### F5 · Apps Script + Sheet (A8, en paralelo desde F1)

- **Pestaña `Invitaciones`:** `codigo | nombre_invitacion | invitado_principal | acompanantes_max | grupo | fin_de_semana (sí/no) | enlace (fórmula) | estado (fórmula)`.
- **Pestaña `Respuestas`:** `fecha | codigo | version | asiste | nombre_completo | rol (principal/acompañante) | menu | alergias | transporte | alojamiento | mensaje | vigente (sí/no)`.
- **Pestaña `Resumen`:** total de personas que vienen, desglose por menú, transporte (ida, vuelta y ambos), lista de alergias, invitaciones pendientes y cuántas faltan para la fecha límite.
- `Code.gs`:
  - `doGet(e)` busca el código, devuelve la invitación y la respuesta vigente y marca `cerrado` si ya pasó el 30/04/2027 a las 23:59 (hora de Madrid).
  - `doPost(e)` parsea el `text/plain` como JSON, valida (código existente, número de personas ≤ 1 + `acompanantes_max`, menú dentro de los permitidos, longitudes máximas y limpieza del texto) y usa `LockService` para evitar dobles envíos. Marca las versiones anteriores como `vigente=no` y añade las filas nuevas.
  - Envía un email con `MailApp.sendEmail` a los novios con el asunto "RSVP ✅ Familia García (3 personas)" o "RSVP ❌ …", y un resumen en HTML.
  - Pone un límite de envíos por código (por ejemplo, 10 al día) con `CacheService`.
- Una función `generarCodigos()` en el menú de la Sheet que crea códigos de 6 caracteres sin letras que se confundan (sin 0/O ni 1/l) para las filas vacías.
- `README.md` con los pasos para desplegar la web app ("Ejecutar como: yo", "Acceso: cualquier usuario"), copiar la URL a `PUBLIC_RSVP_API_URL` y volver a desplegar.
- **Puerta de paso:** pruebas de punta a punta con los 3 códigos de prueba: alta, edición, rechazo, código no válido, exceso de acompañantes y plazo cerrado (simulado). Comprobar que llega el email.

### F6 · Calidad (en paralelo: A9, A10, A11 y A12)

| Comprobación       | Objetivo                                                                                                                                                        |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lighthouse (móvil) | Rendimiento ≥ 95, Accesibilidad 100, Buenas prácticas 100 (SEO no aplica porque es `noindex`)                                                                   |
| LCP / CLS / INP    | < 2,0 s / < 0,05 / < 150 ms con 4G simulado                                                                                                                     |
| Peso               | Página inicial < 500 KB (imágenes AVIF), JS < 15 KB, fuentes en subconjunto latin                                                                               |
| Accesibilidad      | Contraste AA (marfil sobre burdeos es aproximadamente 12:1; la script solo en tamaños grandes), foco visible, `reduced-motion`, lectores de pantalla en el RSVP |
| Fidelidad visual   | Veredicto de `fe-vision` ≥ 8/10 por sección frente al diseño                                                                                                    |
| Viewports          | 375, 414, 768, 1024 y 1440, sin desbordes                                                                                                                       |
| Navegadores        | Safari iOS (la mayoría de invitados), Chrome Android y Firefox                                                                                                  |
| UX                 | `vectorlab:ux-audit` sin bloqueantes                                                                                                                            |
| Código             | `fe-reviewer` sin problemas críticos, `astro check` limpio                                                                                                      |
| Privacidad         | Comprobar `noindex` en todas las páginas, `robots.txt`, la ruta privada fuera de cualquier enlace público y ningún dato de invitados en el repo                 |

Los fallos van a A5 o A7, con `fe-build-fixer` para los errores de compilación, y se repite. **Máximo 2 vueltas** antes de escalar al orquestador.

### F7 · Lanzamiento (A13 + el orquestador + Tomás)

1. Crear el repo `boda-irlanda-tomas` en GitHub (público) y hacer push.
2. En Settings → Pages, elegir el origen "GitHub Actions".
3. **DNS** (Tomás): `CNAME  boda.irlanda  →  tomasmax.github.io`.
4. Configurar el dominio personalizado en Pages y activar **Enforce HTTPS**.
5. Desplegar el Apps Script y guardar `PUBLIC_RSVP_API_URL` como variable del repo.
6. Prueba de humo en producción con `TEST01` desde un móvil real y borrar las filas de prueba.
7. Generar los 150 códigos, exportar los enlaces y enviar las invitaciones.

---

## 4. Cómo se ejecuta

- **Opción A, un workflow orquestado** (recomendada): un script de Workflow con F0 en paralelo (3 agentes), después F1 y F2 en paralelo, después F3, F4 y F5 en paralelo y por último F6 con 4 auditores en paralelo y bucle de corrección. Son **unos 12–14 agentes**, más que el tamaño medio recomendado, así que hay que confirmarlo. Para lanzarlo, escribe: _"usa un workflow"_.
- **Opción B, por fases y a mano:** el orquestador lanza los agentes fase a fase con la herramienta Agent y revisamos juntos en cada puerta de paso. Gasta menos y da más control. **Se recomienda para F0 y F3**, porque son las fases donde se decide el gusto estético.

Por cada fase se entrega una rama `feat/fN-...`, una PR con capturas y el checklist de la puerta de paso.

---

## 5. Decisiones

**Cerradas (29/11/2026):**

- Nombre: **Irlanda & Tomas**. Año: **2027**.
- Horario: **4 pasos del diseño** (Llegada 16:20, Ceremonia 17:00, Banquete 18:00, Fiesta 18:00). Ya está actualizado en `content.md`. ⚠️ En el diseño, la hora de la Fiesta (18:00) parece un placeholder.
- Avisos del RSVP: los dos emails de la pareja, guardados solo en la Script Property `NOTIFY_TO` (nunca en el repo).
- IBAN, titular y contacto: **pendientes**. Se dejan con `TODO` y la sección muestra "Próximamente".
- **Astro 7** (la última versión estable; Astro 5 se descarta). La API de fuentes nativa de Astro sustituye a `@fontsource`.
- El contenido privado (fin de semana e IBAN) va en el Markdown del repo público, aceptado.
- MailApp: primero se guarda en la Sheet y después se manda el email (try/catch). Los destinatarios van en Script Properties.
- Ejecución: **estrategia B** (fase a fase). Los agentes ejecutores usan **Haiku** y la sesión principal solo coordina y revisa las puertas de paso.

**Pendientes:** 4. IBAN, titular y concepto para Regalos. 5. Email y teléfono de contacto. 6. Slug de la ruta privada (propuesta: `/fds-` y 8 caracteres aleatorios) y qué invitaciones tienen `fin_de_semana = sí`. Esto sirve para enseñar el enlace al terminar el RSVP. 7. ¿Hace falta versión en inglés o catalán? (Ahora mismo **no**, pero la estructura de contenido lo permite.)

## 6. Edición del contenido después del lanzamiento

Se edita el `.md` en `src/content/` desde github.com (el icono del lápiz) y, al hacer commit, se despliega solo en unos 2 minutos. Los campos estructurados (horario, FAQ, alojamientos) están en el frontmatter, con comentarios que explican cada uno.
