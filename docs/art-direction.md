# Dirección de arte · Irlanda & Tomas

**Estado:** propuesta para revisión (fase F0, agente A2) · **Fecha:** 29/11/2026
**Entradas:** `PLAN.md`, `references/content.md`, `references/assets/render/slice-0…5.png` (diseño de escritorio a 1440 px).
**Skills aplicadas:** vectorlab (typography, colour-palette, spacing, motion, anti-slop) y frontend-design (segunda pasada, ver §8). Superdesign no se ha usado por instrucción, así que no hay variantes de las secciones vacías.

---

## ⚠️ DECISIONES FINALES DE LA PAREJA (29/11/2026). Prevalecen sobre todo lo que hay más abajo

1. **Sin acento oro ni sepia.** El diseño usa solo burdeos `#49171D` y marfil `#F9F6EE`, y se respeta así. Cada vez que este documento diga "oro" o `--c-accent`, se usa **marfil**:
   - Enlaces y subrayados: marfil, 1px (más grueso en hover).
   - Foco: anillo marfil de 2px con offset de 3px.
   - Botón primario: fondo marfil y texto burdeos. Botón secundario: borde marfil de 1px.
   - Estados seleccionados: borde marfil y fondo L1 `#5A2129`. Nodo activo del timeline: marfil relleno.
   - Las tintas de jerarquía son marfil al 80 % / 60 % y L1 `#5A2129` como superficie.
   - No se usan `#C9A66B` ni `#7A5A24`. Los colores del dress code son **solo** las muestras de esa sección.
2. **Página privada del fin de semana en burdeos**, como el resto (no en marfil). Para que se note que es especial basta con un detalle: por ejemplo, un marco fino marfil tipo "pase" o una etiqueta en script "Solo para vosotros". La §2.4 y la §5.16 deben usar los colores normales.
3. **Horario:** Llegada 16:20 · Ceremonia 17:00 · Banquete 18:00 · **Fiesta 22:30**.
4. **Efectos wow aprobados** (con fallbacks para reduced-motion y solo transform/opacity, salvo el dibujo de los trazos SVG):
   - a. **Hero:** la tira de fotomatón se asienta con rotación hasta -7°, la cinta "se pega" y **las 6 fotos se revelan una a una** (del blanco/sobreexpuesto al sepia, con opacity/filter, escalonadas).
   - b. **Nombres "Irlanda & Tomas" que se escriben solos** (trazo SVG o máscara que se revela de izquierda a derecha), una sola vez al cargar.
   - c. **Bola de discoteca:** al entrar en pantalla gira suavemente y suelta 3–5 destellos sutiles. Como mucho una vez cada pocos segundos, nunca en bucle frenético.
   - d. **Línea del timeline que se dibuja con el scroll**, y los iconos se trazan al aparecer.
   - e. **Grano de papel estático** sobre el fondo, al 3–4 %.
   - f. **Saludo personalizado** en el RSVP, en script ("Hola, Familia García").
   - g. **Contador con personalidad:** normal → "¡Ya casi!" cuando falten menos de 30 días → "Hoy nos casamos" el día de la boda → "Gracias por venir" después. Sin segundos. Los números cambian con un fundido.
   - h. **Imagen Open Graph** cuidada (1200×630) con los nombres, el fotomatón y la fecha.
   - i. **Campo de canción** en el RSVP: "¿Qué canción no puede faltar?" (opcional).
   - **No** se usan confeti, Ken Burns, cursor personalizado, parallax exagerado ni blur en la navegación.
5. Otras decisiones: el menú muestra **"FAQs"**; si Pinyon Script no se lee bien a 375px, se cambia por **Great Vibes**; el asunto del email lleva ✅/❌; la tipografía sans es **Instrument Sans**; el framework es **Astro 7** con la Fonts API nativa.

## 0. Idea

Una revista de bodas impresa sobre papel burdeos. La foto manda, la tipografía habla con tres voces y el color se reparte con disciplina. Nada brilla y nada se mueve sin motivo.

Cuatro principios que deciden casi todo lo demás:

1. **La foto es el color.** El burdeos es la sala donde se ven las fotos, no un cartel.
2. **Tres voces, cada una con un trabajo.** Script para nombres y etiquetas de momento. Serif itálica para cifras y horas. Sans para todo lo que se lee o se usa.
3. **Jerarquía por tamaño y espacio, nunca por peso.** Solo hay dos pesos en toda la web (400 y 500).
4. **El movimiento confirma algo.** La foto se pega, la línea avanza con el scroll, la cifra cambia. Nada decorativo.

---

## 1. Tipografía

### 1.1 Familias definitivas

| Voz | Familia (`@fontsource`) | Pesos | Uso | Motivo |
|---|---|---|---|---|
| **Script** | Pinyon Script (`@fontsource/pinyon-script`) | 400 | Nombres, horario (Llegada, Ceremonia…), "Catalunya", "Nos vemos en…", "¡Gracias!" | Es la que más se parece al diseño aprobado: trazo de placa de cobre con contraste alto. Tiene todos los acentos del español. Limitación: x-height bajo (0,37 em) y trazo fino. **Nunca por debajo de 24 px.** |
| **Serif itálica** | Cormorant Garamond Italic (`@fontsource/cormorant-garamond`) | 400 itálica | Cifras del contador, horas, fecha grande, temperaturas, titulares tipo "Formal & colorful…" | Alto contraste, cifras elegantes y una pareja natural para la script sin competir con ella. **Nunca por debajo de 28 px.** |
| **Sans** | Instrument Sans (`@fontsource/instrument-sans`) | 400, 500 | Nav, títulos de sección en mayúsculas, cuerpo, formularios, meta | Más carácter que Inter (el valor por defecto de casi cualquier SaaS) y muy legible a 16 px. |

**Verificación de glifos.** Con fontTools comprobé el archivo `latin` (woff2) de las tres familias: contiene á é í ó ú ñ Á É Í Ó Ú Ñ ¿ ¡ ç · — “ ” €. Los archivos `latin-ext` no cubren ese rango, así que no hace falta cargarlos.

**Peso de descarga** (woff2 latin): Pinyon 400 ≈ 39 KB, Cormorant Italic 400 ≈ 24 KB, Instrument Sans 400 ≈ 17 KB, 500 ≈ 17 KB. En total unos 97 KB.

**Licencia:** SIL Open Font License 1.1 para las tres. Autoalojables, sin coste y sin peticiones a Google.

**Fallback:**

```css
--font-script: "Pinyon Script", "Brush Script MT", "Segoe Script", cursive;
--font-serif:  "Cormorant Garamond", "EB Garamond", Garamond, "Times New Roman", serif; /* con font-style: italic */
--font-sans:   "Instrument Sans", "Helvetica Neue", Arial, system-ui, sans-serif;
```

**Carga (para A4):** solo el subconjunto latin. Precargar las dos que se ven en el primer pantallazo: script 400 y sans 400. Si el salto de diseño (CLS) se nota, un `@font-face` de fallback local con `size-adjust` lo corrige. No uso variables de fuente: son archivos estáticos, así que no hay riesgo de "ghosting" en los titulares.

### 1.2 Escala fluida

Interpolación lineal entre **375 px** (mínimo) y **1440 px** (máximo). Base 16 px. Cada valor `clamp()` está calculado, no inventado.

| Rol | Voz | Mín 375 | Máx 1440 | `clamp()` | Interlineado |
|---|---|---|---|---|---|
| `--fs-display` (nombres) | script | 56 | 104 | `clamp(3.5rem, 2.444rem + 4.507vw, 6.5rem)` | 1,1 |
| `--fs-countdown` (cifras) | serif itálica | 64 | 112 | `clamp(4rem, 2.944rem + 4.507vw, 7rem)` | 1,1 |
| `--fs-statement` (titulares) | serif itálica | 36 | 64 | `clamp(2.25rem, 1.634rem + 2.629vw, 4rem)` | 1,15 |
| `--fs-time` (horas, temperaturas) | serif itálica | 28 | 40 | `clamp(1.75rem, 1.486rem + 1.127vw, 2.5rem)` | 1,2 |
| `--fs-script` (horario, Catalunya) | script | 24 | 36 | `clamp(1.5rem, 1.236rem + 1.127vw, 2.25rem)` | 1,15 |
| `--fs-section` (títulos de sección) | sans 500, mayúsculas | 20 | 32 | `clamp(1.25rem, 0.986rem + 1.127vw, 2rem)` | 1,2 |
| `--fs-lead` (entradilla) | sans 400 | 18 | 22 | `clamp(1.125rem, 1.037rem + 0.376vw, 1.375rem)` | 1,5 |
| `--fs-body` | sans 400 | 16 | 16 | `1rem` | 1,6 |
| `--fs-secondary` | sans 400 | 14 | 14 | `0.875rem` | 1,5 |
| `--fs-meta` | sans 500 | 12 | 12 | `0.75rem` | 1,4 |

**Reglas tipográficas:**

- **Dos pesos, 400 y 500.** Nada de 600 ni 700. El negrita del diseño ("FECHA", "EL LUGAR") pasa a sans 500 en mayúsculas con espaciado.
- **Script:** nunca en cuerpo, nunca en formularios, nunca bajo 24 px.
- **Serif itálica:** nunca bajo 28 px. Las unidades del contador ("días", "horas", "minutos") van en sans meta, no en itálica pequeña (ver §5.3).
- **Mínimo 12 px** y solo para meta. La lectura nunca baja de 14 px.
- **Tracking:** script 0. Títulos de sección en mayúsculas sans con 0,14 em (lo pide el brief). Nav y meta en minúsculas, sin espaciado extra. **Sin etiquetas en mayúsculas**: "FECHA" pasa a "Fecha". Serif: −0,01 em solo por encima de 2 rem.
- **Medida:** texto corrido ≤ 65 ch.
- **Titulares** con `text-wrap: balance`. **Párrafos** con `text-wrap: pretty`. `lang="es"` en `<html>` para la separación silábica correcta.
- **Nombres a 375 px:** estimo que "Irlanda & Tomas" a 56 px ocupa unos 250–270 px, así que cabe en una línea sobre 343 px de contenido. Hay que confirmarlo en la preview. Si no cabe, se parte en dos líneas con salto explícito.

---

## 2. Color

### 2.1 Tokens

| Token | Valor | Uso | Contraste (WCAG) |
|---|---|---|---|
| `--c-canvas` | `#49171D` | Fondo de toda la web (60 %) | base |
| `--c-surface-1` | `#5A2129` | Superficies L1: tarjetas de clima, alojamientos, RSVP, regalo, FAQ | ivory 11,5:1 |
| `--c-ink` | `#F9F6EE` | Texto principal, filetes, iconos | 13,7:1 sobre canvas |
| `--c-ink-2` | ivory 80 % (`#D6C9C4`) | Texto secundario | 9,1:1 |
| `--c-ink-3` | ivory 72 % (`#C8B8B3`) | Meta (12–14 px) | 7,7:1 |
| `--c-line` | ivory 16 % | Filetes y divisores decorativos | decorativo (no requiere 3:1) |
| `--c-line-strong` | ivory 55 % | Bordes de controles (inputs, radios) | ≥ 4,5:1 |
| `--c-accent` | `#C9A66B` (oro viejo) | Acento: foco, subrayado de enlaces, botón primario, línea de progreso | 6,4:1 sobre canvas, 5,4:1 sobre L1 |
| `--c-accent-ink` | `#7A5A24` | Acento como **texto** sobre marfil (página privada) | 5,9:1 sobre marfil |
| `--c-error` | `#F4B8A6` | Mensajes de error sobre burdeos | 8,6:1 |
| `--c-error-ink` | `#9B2F2F` | Error sobre marfil | 6,8:1 |

**Botón primario:** fondo oro `#C9A66B`, texto burdeos `#49171D`, 6,4:1. Sólido, sin degradado.
**Botón secundario:** borde ivory 55 %, texto ivory, fondo transparente.
**Enlaces:** ivory con subrayado oro de 1 px. En hover, el subrayado se hace más grueso con opacidad.

### 2.2 Reparto 60-30-10

| Área | Objetivo | Qué ocupa |
|---|---|---|
| Canvas burdeos | 55–60 % | Fondo de todas las secciones |
| Superficie estructural (L1) | 20–30 % | Tarjetas de clima, alojamientos, RSVP, regalo, FAQ. Se separan con borde de 1 px antes que con sombra |
| Acento | ≤ 10 % | Foco, enlaces, un botón primario por pantalla, la línea de la boda y el filete de progreso del RSVP |

Las fotos no entran en el reparto, pero no compiten: no llevan marco de color. El reparto se mide en capturas a 1440 px de cada sección durante la QA (A11). Si el acento pasa del 10 % en alguna pantalla, se reduce.

**Elevación:** sin sombras duras. Como mucho, la tira de fotomatón lleva una sombra difusa (`0 24px 48px -24px rgb(0 0 0 / 0.45)`). Las tarjetas L1 llevan `inset 0 1px 0 rgb(255 255 255 / 0.05)` y un borde de 1 px.

### 2.3 Paleta "Dress code" (muestras)

Seis tonos de verano que se leen bien sobre burdeos. Son muestras para inspirar, sin obligar a nadie.

| Nombre | Hex | Contraste frente al canvas |
|---|---|---|
| Salvia | `#9DB08A` | 6,3:1 |
| Melocotón | `#F2B38C` | 8,2:1 |
| Mostaza | `#E3B23C` | 7,5:1 |
| Cielo | `#8DB7D8` | 7,0:1 |
| Coral | `#E0705C` | 4,7:1 |
| Lila | `#B9A3D9` | 6,5:1 |

Reglas: cada muestra es un rectángulo plano 4:5 con filete ivory de 16 % en el borde. Nunca lleva texto encima. El nombre va debajo, en sans 14 px. Sin degradados ni brillos. Todas superan 3:1 frente al canvas, que es el mínimo para elementos gráficos.

### 2.4 Versión privada (marfil)

La página del fin de semana invierte el esquema (ver §5.16).

- Fondo `#F9F6EE`. Tinta `#49171D`. Secundario: burdeos 80 % (7,6:1). Acento como texto: `#7A5A24` (5,9:1).
- Superficie `#EFE8DA`. Filete burdeos 18 %.
- El oro `#C9A66B` sobre marfil tiene solo 2,1:1, así que **solo decorativo**, nunca texto.

---

## 3. Espaciado, contenedores y ritmo

### 3.1 Tokens (8 pt; 4 pt solo para micro-espacios)

| Token | px | Uso |
|---|---|---|
| `--space-1` | 4 | Icono y texto, radios |
| `--space-2` | 8 | Dentro de un grupo (etiqueta + campo) |
| `--space-3` | 12 | Padding de chips y radios |
| `--space-4` | 16 | Gap de grids, padding de tarjetas en móvil |
| `--space-5` | 24 | Padding de tarjetas en escritorio, título → cuerpo |
| `--space-6` | 32 | Entre elementos de un bloque |
| `--space-7` | 48 | Título → contenido en móvil, entre bloques pequeños |
| `--space-8` | 64 | Título → contenido en escritorio |
| `--space-9` | 96 | Entre bloques grandes |
| `--space-10` | 128 | Reservado |

### 3.2 Contenedores y gutter

- **Contenido:** `72rem` (1152 px) máximo, centrado.
- **Lectura:** `65ch` para párrafos.
- **Gutter lateral:** `clamp(1rem, 0.75rem + 2vw, 2.5rem)`, de 16 px en móvil a 40 px en escritorio.
- **Fotos a sangre:** fotomatón y aérea llegan a 100vw solo en móvil. En escritorio viven dentro del contenedor.

### 3.3 Ritmo de sección

- **Padding vertical:** `clamp(4rem, 2.5rem + 6vw, 8rem)`, de 64 px a 375 px a 128 px a 1440 px.
- **Título → contenido:** 48 px en móvil, 64 px en escritorio.
- **Dentro de un bloque:** 16–24 px. **Entre bloques:** 48–64 px.

### 3.4 Alineación de títulos

Secuencia de la home. Sigue el diseño allí donde está fijado (Dress code a la izquierda, Viaje a la derecha, RSVP a la izquierda):

**Lugar** (izq) · **La boda** (centro) · **Dress code** (izq) · **Viaje & alojamiento** (dcha) · **Transporte** (centro) · **RSVP** (izq) · **FAQ** (dcha) · **Regalos** (centro) · **Contacto** (izq) · **Footer** (centro)

Grid de escritorio de 12 columnas. El título ocupa 4 columnas y el contenido 7–8. Con título a la derecha, el contenido se queda a la izquierda.

---

## 4. Movimiento

### 4.1 Tokens

```css
--motion-100: 100ms;  --motion-150: 150ms;  --motion-200: 200ms;  --motion-300: 300ms;
--ease-out: cubic-bezier(0.16, 1, 0.3, 1);   /* entradas */
--ease-in:  cubic-bezier(0.7, 0, 0.84, 0);   /* salidas */
/* --stagger: reservado, sin uso en esta versión */
```

Solo se animan `transform` y `opacity`. El hover de color se resuelve con opacidad o con un borde, no con transiciones de color. Nada de bounce, elastic ni overshoot.

**Única excepción:** el trazo de la línea de tiempo (`stroke-dashoffset` sobre un SVG). Es una ilustración que se dibuja, no chrome de interfaz, y no altera el layout.

### 4.2 Animaciones concretas

| # | Elemento | Disparador | Qué ocurre | Duración · easing | Reduced motion |
|---|---|---|---|---|---|
| 1 | **Tira de fotomatón** | Carga (una vez) | Entra desde `rotate(-8deg) translateY(16px)` hasta `rotate(-4deg)` | 300 ms · ease-out | Estado final, sin transición |
| 2 | **Cinta** | Tras la tira (retardo 150 ms) | "Se pega": `scale(1.04)` → `1` y opacidad 0 → 1 | 200 ms · ease-out | Estado final |
| 3 | **Títulos** | — | **Eliminado.** Un fade-up en cada título es el movimiento por defecto de las webs generadas. Los títulos se quedan quietos | — | — |
| 4 | **Línea de la boda** | Scroll por la sección | El trazo SVG se dibuja con el scroll (`stroke-dashoffset` ligado a `view()`). Los iconos aparecen con opacidad al alcanzarlos | Línea: lineal, ligada al scroll. Iconos: 200 ms · ease-out | Línea completa, sin animación |
| 5 | **Contador** | Cambio de valor (una vez al minuto) | Crossfade: la cifra antigua se apaga y la nueva se enciende | 200 ms · ease-out (solo opacidad) | Cambio instantáneo |
| 6 | **Grano de papel** | Siempre | Capa fija de ruido (`feTurbulence`) al 3–4 % de opacidad. Estática | — | Igual (no se anima) |
| 7 | **Enlaces de nav** | Hover o foco | Subrayado oro con `scaleX(0)` → `1` | 150 ms · ease-out | Opacidad |
| 8 | **Menú móvil** | Abrir / cerrar | Fundido del overlay | 200 ms ease-out / 150 ms ease-in | Instantáneo |
| 9 | **Acordeón FAQ** | Abrir / cerrar | El contenido entra con opacidad 0 → 1 y `translateY(4px)` → 0. El signo +/− gira | Abrir 200 ms ease-out; cerrar 150 ms ease-in | Sin transición |
| 10 | **Copiar IBAN** | Clic | El texto del botón cambia a "IBAN copiado" con fundido. Se anuncia con `aria-live="polite"` | 150 ms | Sin fundido |
| 11 | **Pasos del RSVP** | Continuar / Volver | El paso nuevo entra con opacidad y `translateX(±8px)` según el sentido | 200 ms · ease-out | Sin desplazamiento |
| 12 | **Entre `/` y `/rsvp`** | Navegación | View Transition de fundido cruzado | 200 ms | Sin animación |

**Lo que no hacemos:**

- **Nada de fade-up en cada sección ni en cada título.** Es el movimiento por defecto de las webs generadas. Hay una sola coreografía de entrada (la portada) y el trazo de la línea de tiempo, que responde al scroll.
- **Nada de confeti ni pétalos** al confirmar. Es el cliché de las bodas. En su lugar, la cinta se pega otra vez, una sola vez.
- **Nada de Ken Burns** en la foto aérea. Estática, con filete. El plan lo proponía; lo quito porque la foto ya tiene composición.
- **Nada de desenfoque en la nav.** Al hacer scroll, la barra pasa a burdeos sólido con un filete. El plan lo proponía con `backdrop-filter`; lo quito por la regla anti-slop.
- **Nada de segundos en el contador.** Son ruido: cambian cada segundo y cansan. Propuesta en §9.
- **Nada de loops infinitos.** El skeleton del RSVP es estático, sin shimmer.
- **Nada de altura animada en el acordeón.** La regla vectorlab prohíbe animar `height`. Se anima opacidad y desplazamiento del contenido.

**Reduced motion (obligatorio):**

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation: none !important;
    transition-duration: 0ms !important;
    scroll-behavior: auto !important;
  }
  ::view-transition-old(*), ::view-transition-new(*) { animation: none; }
}
```

Sin JavaScript, todo el contenido se ve. No hay clases de revelado: nada empieza oculto, así que sin JavaScript todo se ve. `animation-timeline: view()` va detrás de `@supports`, y su fallback es la línea dibujada entera, no oculta.

---

## 5. Secciones

Convención: **Desktop** (1440) y **Móvil** (375). El copy viene de `references/content.md`. Lo que está marcado como *propuesta* es texto nuevo que hay que aprobar.

### 5.1 Nav

- **Desktop:** fija arriba. Enlaces centrados: La boda · FAQ · RSVP · Contacto (sans 14 px, 500, minúsculas capitalizadas, 40 px entre enlaces). Encima de la hero, fondo transparente. Al hacer scroll, fondo burdeos sólido y filete inferior ivory 16 %. Sin blur.
- Sección activa: subrayado oro de 1 px, marcado con `IntersectionObserver`.
- **Móvil (375):** barra de 56 px. A la izquierda el monograma "I & T" (script 24 px). A la derecha "Menú" (sans 500, 14 px) con dos líneas de icono de 20 px. Área táctil de 44 px.
- **Menú móvil:** overlay a pantalla completa, burdeos sólido. Enlaces en serif itálica de 40–48 px, apilados. Cierre con botón "Cerrar" y con Esc. Se bloquea el scroll del body. Las palabras grandes van en itálica y no en script, para reservar la script para nombres y momentos (ver §8).

### 5.2 Hero

**Composición (desktop, 1440×900, centrada):**

- Arriba, nav.
- Nombres: "Irlanda & Tomas", script, `--fs-display` (104 px a 1440). Centro.
- Tira de fotomatón: 360 px de ancho (≈ 415 px de alto), rotada `-4°`, con sombra difusa. La cinta cubre el borde superior: ancho 60 % de la tira, centrada, sin tapar las caras.
- Fecha: "26 · 06 · 2027", sans 400 de 18 px, tracking 0,08 em, cifras tabulares.
- "Casa Miralles · Catalunya" bajo la fecha: "Casa Miralles" en sans meta, "Catalunya" en script `--fs-script` (diseño).
- Entrada: animaciones 1 y 2 de §4.2. Nada más.

**Justo bajo el hero (intro, centrada):** "Nos casamos." en serif itálica, `--fs-statement`. Debajo, la entradilla "Y queremos celebrarlo rodeados de nuestra gente favorita…" en sans `--fs-lead`, 65 ch máximo, centrada.

**Móvil (375×812, por encima del pliegue):**

- Barra de 56 px.
- Nombres a 56 px (`--fs-display` en su mínimo), centrados. En una línea si caben; si no, "Irlanda &" / "Tomas".
- Tira a 68 vw (≈ 255 px de ancho, ≈ 293 px de alto), rotada `-4°`. Cinta al 60 % del ancho.
- Fecha, 18 px. "Casa Miralles" en meta, "Catalunya" en script 24 px.
- Calculo que todo esto cabe en el pliegue de 812 px, con el inicio de la intro visible debajo.

### 5.3 Contador

- **Etiqueta:** "Nos vemos en…" en script `--fs-script`, centrada.
- **Cifras:** serif itálica `--fs-countdown` (112 px a 1440, 64 px a 375). Días, horas y minutos separados por filetes verticales de 1 px (ivory 16 %).
- **Unidades:** "Días", "Horas", "Minutos" en sans meta 500, 14 px en escritorio y 12 px en móvil, debajo de cada cifra. *Cambio respecto al diseño:* el diseño pone las unidades en itálica. A 12–14 px la itálica de Cormorant es ilegible, y las unidades son información, así que van en sans.
- **Sin segundos** (propuesta en §9).
- **Render:** en el servidor, con el valor del momento de la build. El JS lo actualiza. Así no hay salto de layout.
- **Estados:** antes del día, la cuenta normal. El día de la boda: "¡Hoy nos casamos!" en `--fs-statement`. Después: "¡Gracias por venir!".
- **Móvil:** tres columnas de igual ancho (≈ 114 px). Las cifras de tres dígitos (≈ 96 px a 64 px) caben. Filetes de 1 px.

### 5.4 Lugar y fecha

Sección del diseño (título "LUGAR & FECHA" a la izquierda, sans section).

- **Desktop:** foto aérea de Casa Miralles en 4:3 con filete ivory 16 %, a la izquierda (cols 1–6). A la derecha (cols 8–12), los datos:
  - **Fecha** (meta 500), y debajo "26 · 06 · 2027" en serif itálica `--fs-time`.
  - **El lugar** (meta 500), y debajo "Casa Miralles" en sans lead 500.
  - Texto: "Toda la celebración tendrá lugar en Casa Miralles, a 1 h 20 min de Barcelona. Para disfrutar el día con calma, recomendamos llegar unos minutos antes de la ceremonia." *Propuesta:* ese párrafo aparece también en "La boda"; lo dejo solo ahí y aquí pongo solo "Habrá espacio para estacionar en la finca."
  - Enlace "Ver Casa Miralles en Google Maps" (sans 500, subrayado oro).
- **Móvil:** foto a ancho completo (con gutter, no a sangre), luego los datos en una columna y el enlace como botón secundario de 48 px de alto.
- **Sin Ken Burns** (ver §4.2).

### 5.5 La boda · Timeline

Título "LA BODA" centrado. Subtítulo "El día" en sans section pequeño o en meta.

**Cuatro pasos, con su icono y su hora:**

| Hora | Nombre | Icono | Descripción (content.md) |
|---|---|---|---|
| 16:20 | Llegada | Arco con puertas (existe) | Recepción de invitados. |
| 17:00 | Ceremonia | Meñiques entrelazados (existe) | Nos casamos. |
| 18:00 | Banquete | **Copas brindando (crear, A6)** | Comida, bebida, sobremesa y tiempo para encontrarnos con todo el mundo. |
| 18:00 | Fiesta | Bola de discoteca (existe) | Y a partir de aquí, veremos hasta dónde llegamos. |

Pie: "Los horarios definitivos se actualizarán más cerca de la fecha." (sans secondary, ink-2).

**Desktop:** cuatro columnas de 288 px. Línea horizontal de 1 px (ivory 40 %) a la altura del centro de los iconos. Nodo de 8 px en cada icono; el nodo activo en oro. Icono de 96 px de alto, trazo de ~1,25 px. Debajo: hora (`--fs-time`), nombre (`--fs-script`), descripción (sans secondary, ink-2, 24 ch por línea).

**Animación:** la línea se dibuja de izquierda a derecha con el scroll. Los nodos se encienden al alcanzarlos.

**Móvil:** vertical. Ver §6.2.

### 5.6 Dress code y clima

Título "DRESS CODE" a la izquierda.

- **Titular** en serif itálica, `--fs-statement`: "Formal & colorful — think summer."
- **Entradilla:** "Queremos verlos elegantes, pero con color y espíritu de verano." (sans lead).
- **Calzado:** párrafo: "La boda será en una masía y parte de la celebración tendrá lugar al aire libre, así que recomendamos elegir un calzado que funcione bien también en zonas de campo y superficies irregulares."
- **Subtítulo "El clima"** (meta 500).
- **Dos tarjetas de clima** (L1, borde de 1 px, padding 24 px desktop / 16 px móvil):
  - Tarde: icono de sol (A6). Texto "Tarde, hacia las 17:00" (sans secondary). Cifra "25–28 °C" en serif itálica `--fs-time`.
  - Madrugada: icono de luna (A6). "Madrugada" en sans secondary. Cifra "15–18 °C" en serif itálica.
  - Texto debajo de las tarjetas, sans secondary: "La boda empezará aproximadamente sobre las 17:00 y la fiesta seguirá hasta entrada la madrugada, así que recomendamos traer una capa ligera para la noche."
- **Paleta de muestras** (propuesta de copy: "Algunos colores que nos gustan para la ocasión.", sans lead). Seis muestras de §2.3 en fila: 6 en escritorio, 3 × 2 en móvil. Nombre debajo en sans secondary.

### 5.7 Viaje y alojamiento

Título "VIAJE & ALOJAMIENTO" a la derecha. Subtítulo "Dónde alojarse".

**Tres tarjetas** (L1, borde de 1 px): Cardona, Solsona y "Otros alojamientos cercanos".

Cada tarjeta:

- **Nombre del pueblo** en script `--fs-script` (Cardona, Solsona). La tercera tarjeta usa sans 500 en mayúsculas porque no es un lugar.
- **Hotel:** "[Hotel / alojamiento]" en el contenido se muestra como **"Próximamente"** (ink-3) mientras no esté el dato.
- **Distancia:** "Distancia a Casa Miralles: por confirmar" (secondary).
- **Acción:** "Información para reservar", deshabilitada como texto con "Próximamente".

Pie de sección: "Actualizaremos esta sección a medida que cerremos acuerdos y disponibilidad con los alojamientos." (sans secondary).

- **Desktop:** tres columnas iguales de 1/3. Si la tercera tiene menos contenido, se mantiene la misma altura de tarjeta.
- **Móvil:** apiladas a ancho completo, padding 16 px. Se mantiene el orden: Cardona, Solsona, Otros.

*Cambio respecto al diseño:* el bloque "Cómo llegar" del diseño (texto duplicado) desaparece. En content.md no existe, y el texto de llegada en avión va al FAQ si hace falta.

### 5.8 Transporte

Título "TRANSPORTE" centrado. Subtítulo "Ida y vuelta".

- Icono de autobús (A6), 64 px, centrado.
- Texto centrado, 65 ch: "Queremos que puedan disfrutar de la boda sin preocuparse por conducir. Organizaremos autobuses desde algunos de los principales hoteles o puntos de alojamiento hasta Casa Miralles y de vuelta después de la fiesta. En el formulario de confirmación podrán indicarnos si necesitan transporte."
- **"Lo que compartiremos más cerca de la fecha":** lista con hairlines de 1 px:
  - Puntos de recogida · Horarios de ida · Horarios de vuelta · Paradas disponibles.
  - Cada línea lleva a la derecha la meta "Pendiente" (texto, **no** una píldora).
- **Móvil:** igual, en una columna. La lista ocupa todo el ancho.

### 5.9 RSVP teaser (home)

Título "RSVP" a la izquierda. Subtítulo "¿Nos acompañan?" en serif itálica `--fs-statement`.

- Texto: "Esperamos que sí. Por favor, confirmen su asistencia antes del 30 de abril de 2027." (sans lead).
- **Con código en la URL (`?c=`):** botón primario "Confirmar asistencia" → `/rsvp?c=CODIGO`.
- **Sin código:** no hay botón. Texto de ayuda en meta: "Usa el enlace de tu invitación para confirmar." Así nadie llega a un formulario vacío.
- **Móvil:** igual, con el botón a ancho completo y 48 px de alto.

### 5.10 RSVP · `/rsvp`

Página completa, con el mismo lenguaje. Columna central de 640 px máximo en escritorio. Cabecera "RSVP" en sans section, y debajo el progreso.

**Progreso:** cuatro segmentos de 2 px (filete oro para el paso actual, ivory 16 % para los demás). Debajo, la etiqueta del paso en meta: "Paso 2 de 4 · Personas".

**Saludo:** "Hola, Familia García" en script `--fs-display`, arriba del paso 1. Solo cuando el código es válido. (El nombre es de ejemplo: viene de la Sheet.)

#### Paso 1 · Asistencia

- Pregunta en serif itálica `--fs-statement`: "¿Nos acompañan?" (o el texto del paso).
- Dos tarjetas grandes, en fila en escritorio y apiladas en móvil:
  - **"Sí, allí estaremos"** (texto de tarjeta sans 500 lead)
  - **"No podremos ir"**
- Estado seleccionado: borde oro de 1 px, fondo L1, marca de check en línea.
- Si la respuesta es "No": aparece un campo opcional "Mensaje para la pareja" (textarea) y el botón "Enviar respuesta". Va a la pantalla de éxito.

#### Paso 2 · Personas

- Título: "¿Quién viene?" (statement).
- **Invitado principal:** nombre completo prellenado y editable.
- **Por cada persona**, un bloque L1 con:
  - Nombre completo (campo de texto, etiqueta siempre visible).
  - **Menú:** radios en tarjetas con tres opciones: Adulto, Infantil, Vegetariano. En escritorio, en fila. En móvil, en lista apilada de 48 px de alto.
  - **Alergias o intolerancias:** campo opcional.
- **"Añadir acompañante"** (botón secundario) hasta `acompanantesMax`. Meta debajo: "Puedes añadir hasta N acompañantes más." Cuando se llega al máximo, el botón desaparece y el mensaje cambia a "Ya has añadido a todas las personas de tu invitación."
- **"Quitar"** en cada acompañante, como texto de 44 px de área táctil.

#### Paso 3 · Logística

- Título: "Un par de detalles" (statement).
- **Transporte** (grupo de radios con leyenda visible): Ida · Vuelta · Ambos · No.
- **Dónde te vas a alojar** (opcional): campo de texto.
- **Mensaje para la pareja** (opcional): textarea.

#### Paso 4 · Resumen

- Título: "Revisa antes de enviar" (statement).
- Lista de definición (`<dl>`) con hairlines, un bloque por persona. Cada bloque tiene "Cambiar" (texto de 44 px), que vuelve al paso correspondiente.
- Botón primario "Enviar confirmación". Mientras se envía, se deshabilita y cambia a "Enviando…" con `aria-busy`.

#### Éxito

- "¡Gracias!" en script `--fs-display` (56 px en móvil, 104 px en escritorio).
- "Hemos recibido su respuesta." (sans lead).
- El resumen en solo lectura.
- "Puedes modificarla hasta el 30 de abril de 2027." (secondary).
- Enlace "Añadir al calendario" (descarga `.ics`).
- Si la invitación incluye el fin de semana, aparece el enlace privado (§5.16).
- Sin confeti (§4.2).

#### Reglas de formulario

- Etiquetas siempre visibles, nunca solo placeholder.
- Validación **al salir del campo**. El error desaparece en cuanto se corrige.
- Mensajes que no culpan: "Escribe el nombre completo de esta persona." En vez de "Nombre requerido".
- Errores en `--c-error` con un icono de línea, y `aria-describedby`.
- Botones con verbos concretos: Continuar, Volver, Añadir acompañante, Quitar, Cambiar, Enviar confirmación. Nada de "Enviar" a secas, ni "OK".
- **Borrador:** se guarda en `localStorage` en cada cambio. Meta visible: "Borrador guardado".
- Navegación completa con teclado. Al cambiar de paso, el foco va al título del paso nuevo.
- Áreas táctiles de 44 px mínimo.
- Móvil: barra fija abajo con "Volver" (secundario) y "Continuar" (primario), 48 px de alto, con `env(safe-area-inset-bottom)`.

#### Estados

| Estado | Qué se ve |
|---|---|
| Sin código o no válido | Estado vacío: "No encontramos tu invitación. Revisa el enlace o escríbenos." Con enlace a Contacto. Sin ilustración |
| Cargando | Skeleton **estático** (bloques L1 sin animación) si tarda más de 300 ms |
| Plazo cerrado (después del 30/04/2027) | Formulario en solo lectura. "El plazo terminó. Escríbenos si necesitas cambiar algo." |
| Enviando | Botón deshabilitado, "Enviando…" |
| Error de red | "No hemos podido enviarlo. Tus respuestas siguen guardadas: inténtalo de nuevo." Sin perder datos |
| Enviado | Pantalla de éxito |

### 5.11 FAQ

Título "PREGUNTAS FRECUENTES" a la derecha.

- **Lista** con hairlines de 1 px (ivory 16 %). Diez preguntas, de `content.md`.
- **Acordeón con `<details>`** y `name="faq"`: solo se abre uno a la vez, y funciona sin JavaScript.
- **Pregunta:** sans 500, 18–20 px (entre `--fs-lead` y `--fs-section`). Fila de 56 px mínimo, con el signo +/− de línea a la derecha. Área táctil completa.
- **Respuesta:** sans 16 px, `--c-ink-2`, 65 ch máximo.
- **Animación:** §4.2, punto 9. Sin animación de altura.
- **Sin estado abierto por defecto.**
- **Móvil:** igual, a ancho completo, padding lateral 16 px.

Preguntas, en orden (copy de `content.md`): ¿Hasta cuándo podemos confirmar asistencia? · ¿Dónde se celebra la boda? · ¿A qué hora deberíamos llegar? · ¿Podemos ir en coche? · ¿Puedo llevar acompañante? · ¿Habrá niños? · Tengo una alergia o necesito un menú especial · ¿La boda será en exterior? · ¿Qué tipo de calzado recomendamos? · ¿Hasta qué hora será la fiesta?

### 5.12 Regalos

Título "REGALOS" centrado.

- Texto centrado: "Compartir este día con ustedes es, de verdad, el mejor regalo." (sans lead).
- "Para quienes igualmente quieran tener un detalle con nosotros:" (sans secondary, ink-2).
- **Tarjeta** L1 de 1 px, centrada, máximo 560 px, padding 32 px. Dentro:
  - **Titular:** meta "Titular" y valor "Irlanda & Tomas" en sans 500 lead.
  - **IBAN:** meta "IBAN", y valor en sans 500 de 20 px con `font-variant-numeric: tabular-nums`, agrupado de 4 en 4. Sin fuente monoespaciada, que es un tópico.
  - **Concepto:** meta "Concepto" y valor propuesto "Regalo de boda".
  - Botón secundario **"Copiar IBAN"**, con confirmación accesible: el texto cambia a "IBAN copiado" dentro de un `aria-live="polite"`.
- **Estado pendiente (hoy):** la tarjeta está entera, pero el IBAN y el titular muestran "Próximamente" en ink-3. El botón está visible pero deshabilitado con el texto "Próximamente".
- **Móvil:** la tarjeta a ancho completo, padding 24 px, IBAN en sans 18 px para que quepa sin cortes.

### 5.13 Contacto

Título "CONTACTO" a la izquierda. Subtítulo "¿Alguna duda?" en serif itálica `--fs-statement`.

- Texto: "Si necesitan ayuda con el alojamiento, transporte o cualquier información relacionada con la boda, pueden escribirnos a:" (sans lead).
- **Email** y **teléfono o WhatsApp**, en lead 500 con enlace. Estado pendiente: "Próximamente".
- Pie: "Más cerca de la fecha compartiremos también un contacto específico para cualquier incidencia durante el día de la boda." (secondary).
- **Móvil:** una columna, con los enlaces de contacto a ancho completo y 48 px de alto.

### 5.14 Footer

- Filete superior de 1 px (ivory 16 %).
- Monograma "I & T" en script `--fs-script` (36 px), centrado.
- Fecha "26 · 06 · 2027" en sans meta 500, tracking 0,08 em.
- "Casa Miralles · Catalunya" en sans secondary, ink-2.
- Sin redes sociales, sin logos, sin "Hecho con…".
- Mismo layout en móvil, con más espacio vertical.

### 5.15 404

Pantalla centrada.

- Titular en serif itálica `--fs-statement`: "Esta página no está en la lista."
- Texto: "Puede que el enlace esté mal copiado." (sans lead). Propuesta de copy.
- Botón primario "Volver al inicio".
- Monograma pequeño arriba. **Sin ilustración.**

### 5.16 Fin de semana · página privada

Ruta `/fds-<slug>`, con `noindex`. No hay enlace público.

**Concepto "pase VIP":** fondo marfil, tinta burdeos, y la página entera como un pase de acceso: un marco de 1 px burdeos al 100 % con un filete interior a 8 px, como una tarjeta impresa. Dentro, dos mitades: **Viernes** (izquierda) y **Domingo** (derecha), separadas por un filete vertical. En móvil, una debajo de la otra, separadas por un filete horizontal. Sin perforaciones ni recortes de entrada: eso es un cliché.

- **Cabecera:** meta "Acceso privado · fin de semana", y el monograma centrado.
- **Viernes:**
  - Meta "Viernes".
  - "Bienvenidos" en script `--fs-display` (56–80 px).
  - Texto: "Para quienes se quedan con nosotros durante el fin de semana, queremos empezar a celebrarlo desde el viernes. Algo informal, sin demasiados planes: llegar, instalarnos, comer, beber y empezar el fin de semana juntos."
  - Hora: "Hora por confirmar" (en el contenido, `[Hora]`).
  - Lugar: "Casa Miralles".
  - **Dress code:** "relajado. No hace falta venir preparados para la boda todavía."
- **Domingo:**
  - Meta "Domingo".
  - "The morning after" en script `--fs-display`.
  - Texto: "Para quienes sigan en pie: piscina, fideuà y recuperación colectiva."
  - Hora: "Hora por confirmar".
  - Lugar: "Casa Miralles".
  - Plan: "fideuà · piscina · sobremesa · cero obligaciones" en serif itálica `--fs-time`.
  - "Traigan bañador." (sans lead).

Colores: fondo marfil; tinta burdeos; meta en burdeos 80 %; acento como texto `#7A5A24`. Grano de papel igual, con la misma opacidad.

---

## 6. Móvil (375 px)

### 6.1 Reglas generales

- Gutter 16 px. Ningún scroll horizontal.
- Padding vertical de sección: 64 px.
- Título de sección: sans section a 20 px, mayúsculas, centrado o alineado según §3.4. En la alineación "derecha" en móvil, se queda a la izquierda para no forzar un scroll.
- Cuerpo 16 px, interlineado 1,6. Nada de texto en columnas.
- Áreas táctiles: 44 px mínimo.
- Botones: a ancho completo en acciones principales, 48 px de alto.

### 6.2 Hero y línea de tiempo (detalle)

**Hero, 375 × 812:** ver §5.2. Cabe en el pliegue: barra 56 px, nombres 56 px, tira 255 px de ancho, fecha y lugar.

**Línea de tiempo, 375 px, vertical:**

- Cuatro filas, cada una de al menos 96 px de alto.
- Columna izquierda de 64 px con el icono de 64 px. La línea vertical de 1 px pasa por el centro de los iconos (x = 32 px). Se dibuja de arriba abajo con el scroll.
- Columna derecha, desde x = 88 px:
  - Hora en serif itálica de 28 px.
  - Nombre en script de 24 px.
  - Descripción en sans secondary (14 px), `--c-ink-2`.
- Separación entre filas: 32 px.
- Pie "Los horarios definitivos…" en secondary, centrado al final.

### 6.3 Resto de secciones

| Sección | Móvil |
|---|---|
| Nav | Barra 56 px + overlay a pantalla completa (§5.1) |
| Intro | Titular en 36 px, entradilla en 18 px, centrada |
| Contador | Tres columnas, cifras 64 px, unidades 12 px. Sin segundos |
| Lugar | Foto a ancho completo con gutter, datos en columna, enlace como botón de 48 px |
| Dress code | Titular 36 px, paleta 3 × 2, tarjetas de clima apiladas |
| Viaje | Tarjetas apiladas a ancho completo |
| Transporte | Columna única, lista ocupa todo el ancho |
| RSVP teaser | Botón a ancho completo |
| RSVP | Una columna; barra fija inferior con Volver/Continuar |
| FAQ | Filas de 56 px, sin cambios |
| Regalos | Tarjeta a ancho completo, IBAN a 18 px |
| Contacto | Columna, enlaces a 48 px |
| Footer | Igual, con más aire |
| 404 | Centrado, sin cambios |
| Privada | Dos mitades apiladas, separadas por filete horizontal |

---

## 7. Lista "anti-slop": lo que no haremos

- **Nada de Inter, Poppins, Montserrat ni la sans por defecto de cualquier plantilla.**
- **Nada de degradados en botones.** Tampoco rainbow ni conic-gradient.
- **Nada de glassmorphism:** ni blur en la nav, ni en el menú, ni en las tarjetas.
- **Nada de confeti, pétalos, corazones ni globos.**
- **Nada de Ken Burns, parallax agresivo ni scroll-jacking.**
- **Nada de rebotes, elásticos ni overshoot** en ninguna transición.
- **Nada de loops infinitos.** Ni skeletons con shimmer, ni flechas que rebotan ("scroll ↓").
- **Nada de ilustraciones de personas ni mascotas.** Ni stock de parejas bailando.
- **Nada de píldoras decorativas.** La meta ("Pendiente", "Próximamente") es texto, no chips.
- **Nada de iconos dentro de los campos**, salvo los funcionales (cerrar, mostrar contraseña).
- **Nada de script en cuerpo, formularios ni textos bajo 24 px.**
- **Nada de negrita (700).** Jerarquía por tamaño y espacio.
- **Nada de sombras duras, ni halos de neón** en modo oscuro.
- **Nada de cursores personalizados.** Cursor normal.
- **Nada de texto tecleándose solo** ni efectos de máquina de escribir.
- **Nada de "¡Bienvenidos a nuestra boda!"** ni lenguaje de plantilla. El copy es el de `content.md`.
- **Nada de lorem ipsum ni datos inventados** en producción. Los pendientes se muestran como "Próximamente".
- **Nada de flores, lazos, marcos barrocos ni filigranas** en los separadores. Filetes de 1 px.
- **Nada de etiquetas en mayúsculas, ni eyebrows sobre los títulos, ni numeración decorativa (01 / 02 / 03).** Un número solo va si el contenido es una secuencia, como la línea de tiempo.
- **Nada de todo centrado.** Los títulos alternan izquierda, centro y derecha.
- **Nada de testimonios ni contadores de "invitados confirmados" en público.**
- **Nada de emojis en la UI.** En el asunto del email de RSVP, el plan usa ✅ y ❌; es un correo interno, así que se puede mantener, pero es una decisión a revisar (§9).

---

## 8. Diferencias con el plan y con el diseño

| Tema | Plan / diseño | Propuesta | Motivo |
|---|---|---|---|
| Sans | Inter (la del diseño) | **Instrument Sans** | Inter es la sans por defecto de la mayoría de SaaS. Instrument tiene más carácter y el mismo rendimiento |
| Nav en móvil | "Menú a pantalla completa con la script grande" | Enlaces del menú en **serif itálica** | Reservo la script para nombres y momentos. Las palabras de navegación en script se leen mal |
| Nav al hacer scroll | "Desenfoque" | Burdeos sólido + filete | Regla anti-slop: no blur sin borde de contraste |
| Acordeón FAQ | `interpolate-size` | Opacidad + desplazamiento del contenido | La regla vectorlab prohíbe animar `height` |
| Unidades del contador | Itálica (diseño) | Sans meta | Legibilidad a 12–14 px |
| Contador | Segundos sutiles en escritorio | Sin segundos | Ruido, ver §9 |
| Confirmación RSVP | Confeti o pétalos | Cinta que se pega una vez | Cliché y gimmick |
| Lugar | Ken Burns o parallax | Foto estática | Anti-slop |
| Negritas del diseño | FECHA, EL LUGAR en negrita | Sans 500 mayúsculas | Regla de pesos (máx. 500 para la web) |
| Horario | Plan: "5 pasos" | **4 pasos**, como en `content.md` | La tabla del plan está desactualizada; el propio plan dice que content.md ya tiene 4 |
| "Cómo llegar" | En el diseño | Eliminado | No está en `content.md`; duplicaba "Alojamiento" |
| Enlace "FAQs" | "FAQs" en el diseño | "FAQ" (ver §9) | Consistencia en mayúsculas |
| Variantes en Superdesign | 2–3 variantes (A2) | **No generadas** | Instrucción de no usar superdesign. Propongo generarlas en F3 si se quiere comparar |
| `frontend-design` | Skill de A2 | Aplicada en una segunda pasada | Al principio no estaba disponible. Al cargarse, revisé el documento contra sus reglas (ver filas siguientes) |
| Movimiento de títulos | Fade-up escalonado en cada título | Eliminado | Es el default genérico de la skill. Solo queda la coreografía de portada |
| Etiquetas y nav | Mayúsculas con espaciado | Minúsculas, salvo títulos de sección | Las etiquetas en mayúsculas son un tell. El brief pide mayúsculas solo en los títulos de sección |
| Preview | Eyebrows y numeración por bloque | Eliminados | Eran la plantilla por defecto. Los títulos de sección bastan |

---

## 9. Preguntas para la pareja

1. **Hora de la Fiesta.** ¿18:00 (como el Banquete) o la hora real? En el diseño, las dos son 18:00 y parece un placeholder.
2. **Acento.** ¿Oro viejo `#C9A66B` o sepia de la foto? Ver la preview y decidir.
3. **Paleta de muestras del dress code.** ¿La mostramos con el copy propuesto, o la quitamos?
4. **Contador sin segundos.** ¿De acuerdo?
5. **Página privada en marfil.** ¿Les encaja el "pase VIP" o prefieren burdeos?
6. **Nav.** ¿"FAQ" o "PREGUNTAS"? Yo propongo "FAQ" para seguir el diseño.
7. **Script.** Revisar Pinyon Script en la preview a 375 px. Si las etiquetas de momento (Llegada, Ceremonia…) no se leen bien, pasamos esas a Great Vibes (mismos acentos, x-height mayor).
8. **Asunto del email de RSVP** con ✅ ❌. ¿Se mantiene?
9. **Datos pendientes** (ya en el plan): IBAN, titular, email, teléfono, alojamientos, fecha de la ruta privada y los invitados con fin de semana.

---

## 10. Notas para la implementación

- **Tokens:** A4 los pasa a `tokens.css` tal cual salen de §1 a §4. Los nombres `--fs-*`, `--c-*`, `--space-*` y `--motion-*` son los de este documento.
- **Imágenes:** `hero-fotomaton.png` (1170×1345, 1,9 MB; hoy sustituida por `src/assets/hero-photobooth.png`, 1148×1318), `lugar-casa-miralles.png` (1280×853, 1,9 MB) y `hero-cinta.png` (2172×724, 1,3 MB, con transparencia). Hay que convertirlas a AVIF o WebP responsive. La cinta necesita canal alfa: AVIF o WebP con alfa, no JPEG.
- **Presupuesto:** página inicial < 500 KB con imágenes en AVIF. Las fuentes suman ~97 KB de ese total.
- **Preview:** `docs/art-direction-preview.html` muestra los tokens, las fuentes, el hero, el contador, la línea de tiempo, una pregunta de la FAQ, la tarjeta IBAN y un paso del RSVP, a 1440 y a 375 px. Sirve para revisar el criterio antes de programar.
