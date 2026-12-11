# RSVP de la boda: Google Sheet + Apps Script

Este paquete tiene tres piezas:

| Archivo                                                             | Qué es                                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `apps-script/Code.gs`                                               | El código que recibe las confirmaciones, las guarda en la hoja y envía el aviso por email. |
| `apps-script/appsscript.json`                                       | La configuración del proyecto (zona horaria, permisos, web app).                           |
| `sheet-template/invitaciones.csv` y `sheet-template/respuestas.csv` | Las plantillas de las pestañas, con 3 códigos de prueba.                                   |

El script está **ligado a la hoja** (se crea desde la hoja, con Extensiones → Apps Script). Por eso no hace falta ningún ID: usa "la hoja en la que está el script". Si copias la hoja, el script se copia también, pero con su propia URL de despliegue.

Contrato de la API (para desarrollo): `docs/rsvp-api.md`.

---

## 1. Crear la hoja

1. Entra en Google Sheets y crea una hoja nueva. Ponle nombre, por ejemplo, "Boda RSVP".
2. Zona horaria: **Archivo → Configuración → Zona horaria → (GMT+01:00) Madrid**. Así las fechas se guardan en hora de Madrid.

## 2. Importar las plantillas

1. **Archivo → Importar → Subir** y elige `sheet-template/invitaciones.csv`. Elige "Insertar nueva hoja". Cambia el nombre de la pestaña a exactamente **`Invitaciones`** (con mayúscula).
2. Repite con `sheet-template/respuestas.csv`. La pestaña debe llamarse exactamente **`Respuestas`**. Solo tiene cabeceras, es normal que esté vacía.
3. Borra la pestaña "Hoja 1" que viene por defecto. No crees una pestaña `Resumen`: el script la crea sola.

No cambies los nombres de las cabeceras (`codigo`, `nombre_invitacion`, `acompanantes_max`...). El script las busca por nombre, así que **puedes reordenar las columnas**, pero no renombrarlas. Puedes añadir columnas nuevas (por ejemplo, `telefono`) sin problema.

**Hojas creadas antes de la confirmación por email:** pega el `Code.gs` nuevo y ejecuta **Boda → Configurar hoja**: añade sola la cabecera `email` al final de `Respuestas` (el script busca las columnas por nombre, así que da igual dónde quede) y recalcula el Resumen. Sin la columna `email` las respuestas se guardan igual; solo que el email del invitado no queda anotado en la hoja.

**Hojas creadas antes de los acompañantes con nombre:** el mismo procedimiento: pega el `Code.gs` nuevo, ejecuta **Boda → Configurar hoja** y despliega una nueva versión (sección 11). La configuración añade la cabecera `acompanantes` al final de `Invitaciones` y crea la pestaña `Invitados`. Sin la columna `acompanantes` todo sigue funcionando; solo que no hay nombres de acompañantes escritos de antemano.

## 3. Abrir el editor de Apps Script

1. En la hoja: **Extensiones → Apps Script**. Se abre una pestaña con el editor.
2. Borra el contenido de `Código.gs` y pega **todo** el contenido de `apps-script/Code.gs`.
3. Muestra el archivo de configuración: en el engranaje **⚙ Configuración del proyecto**, marca **"Mostrar el archivo de manifiesto appsscript.json en el editor"**. Vuelve al editor. Aparece `appsscript.json`: borra su contenido y pega el de `apps-script/appsscript.json`.
4. Ponle nombre al proyecto (por ejemplo, "RSVP boda") en **⚙ Configuración del proyecto**.
5. Guarda (Ctrl/Cmd + S).

## 4. Configurar los emails (propiedad de script)

Los destinatarios **no están en el código**. Se guardan en las propiedades del script:

1. En el editor: **⚙ Configuración del proyecto → Propiedades del script → Añadir propiedad del script**.
2. Propiedad: `NOTIFY_TO`
3. Valor: vuestros dos emails separados por coma, p. ej. `persona1@ejemplo.com,persona2@ejemplo.com` (sustituye por vuestras direcciones reales)
4. **Guardar propiedades del script**.

## 5. Ejecutar la configuración una vez (y dar permisos)

1. Vuelve a la hoja y recarga la página (F5). Aparece el menú **Boda**.
2. **Boda → Configurar hoja**. La primera vez Google pide permisos:
   - "Revisión de permisos" → elige tu cuenta.
   - Si sale "Google no ha verificado esta aplicación": **Configuración avanzada → Ir a RSVP boda (no seguro)** → **Permitir**. Es tu propio script, es normal.
3. La configuración crea la pestaña `Resumen`, pone las fórmulas de estado en `Invitaciones`, las listas desplegables, la cabecera fija y la pestaña `Invitados` (ver sección 13b). Si todo va bien, sale el aviso "Hoja configurada".

## 6. Generar los códigos y los enlaces

1. **Boda → Generar códigos**: rellena el campo `codigo` de cada invitación que tenga `nombre_invitacion` y no tenga código. Son códigos de 6 caracteres sin letras confusas (sin 0/O ni 1/I/L). Son únicos en toda la hoja.
2. **Boda → Rellenar enlaces**: escribe en `enlace` el enlace de cada invitación, `https://boda.irlanda.tomasmadariaga.com/rsvp?c=CODIGO` (si cambia el dominio, cambia `SITE` en `Code.gs`). Ese es el enlace que se envía a cada familia.

Para tener los 150 códigos: escribe las 150 invitaciones (con `nombre_invitacion`, `invitado_principal`, `acompanantes_max` y `fin_de_semana` = sí/no) y después usa los dos botones. Se pueden volver a usar sin problema: solo tocan códigos vacíos (o enlaces).

### Nombres de los acompañantes (`acompanantes`)

La columna `acompanantes` de `Invitaciones` es opcional. Si la rellenáis, escribid los nombres de los acompañantes separados por comas, por ejemplo `Pablo García, Marta López`. La web los toma en orden y la pestaña `Invitados` los lista con su nombre. Se leen como máximo 10 nombres, y las plazas de acompañante son el mayor entre `acompanantes_max` y el número de nombres. Así, una invitación con dos nombres y `acompanantes_max` = 1 tiene 2 plazas.

## 7. Probar el email

**Boda → Probar email**. Debe llegar un correo de prueba a las dos direcciones. Si no llega, revisa la propiedad `NOTIFY_TO` (paso 4).

## 8. Desplegar la web app

1. En el editor: **Implementar → Nueva implementación**.
2. Tipo: **Aplicación web** (icono del engranaje).
3. Descripción: "RSVP v1".
4. **Ejecutar como: Yo** (tu cuenta).
5. **Quién tiene acceso: Cualquier usuario** (en español, "Anyone" = "Cualquier usuario"; **no** "Cualquier usuario con cuenta de Google").
6. **Implementar**. Autoriza otra vez si lo pide.
7. Copia la **URL de la aplicación web**. Termina en `/exec`. No uses la que termina en `/dev`: esa solo funciona para ti.

### Poner la URL en la web

1. En GitHub, en el repositorio: **Settings → Secrets and variables → Actions → pestaña Variables → New repository variable**.
2. Nombre: `PUBLIC_RSVP_API_URL`. Valor: la URL `/exec` que has copiado.
3. Lanza de nuevo el despliegue de la web (GitHub Actions) para que coja el valor.

## 9. Probar con los códigos de prueba

Desde una terminal (sustituye `URL_EXEC` por tu URL):

```bash
# Ping (debe devolver {"ok":true,"now":"..."})
curl -sL "URL_EXEC?ping=1"

# Buscar una invitación (TEST01 = 0 acompañantes, TEST02 = 1 y fin de semana, TEST03 = 3)
curl -sL "URL_EXEC?code=TEST02"

# Código que no existe: {"ok":false,"error":"not_found"}
curl -sL "URL_EXEC?code=NOPE00"

# Confirmar asistencia (POST como text/plain, se sigue la redirección con -L)
curl -sL -H 'Content-Type: text/plain;charset=utf-8' \
  -d '{"code":"TEST02","attending":true,"people":[{"fullName":"Ana Prueba","role":"principal","menu":"adulto","allergies":""},{"fullName":"Pablo Prueba","role":"acompanante","menu":"vegetariano","allergies":"frutos secos"}],"transport":"ambos","lodging":"","song":"","message":"Prueba"}' \
  "URL_EXEC"

# Decir que no asistes: {"ok":true,...}
curl -sL -H 'Content-Type: text/plain;charset=utf-8' \
  -d '{"code":"TEST03","attending":false,"people":[],"transport":"no","message":"Prueba"}' \
  "URL_EXEC"
```

Cada POST de prueba **escribe filas y envía un email** a los novios. Revisa la hoja después (también la pestaña `Invitados`) y borra las pruebas (ver siguiente sección).

Errores posibles (siempre HTTP 200, el error va en el JSON): `not_found`, `closed`, `invalid` (con `details`, por ejemplo `people[1].menu`), `rate_limited` (más de 10 envíos al día para un mismo código, o más de 300 búsquedas fallidas en una hora), `busy` (dos envíos a la vez; reintentar) y `server` (error interno inesperado; mira **Ejecuciones**, no reintentes en bucle).

## 10. Borrar los datos de prueba antes del lanzamiento

1. En `Invitaciones`: borra las filas de `TEST01`, `TEST02` y `TEST03` (selecciona las filas → clic derecho → Eliminar filas).
2. En `Respuestas`: borra **todas** las filas de prueba (las que tengan `codigo` TEST01/02/03). Si no hay respuestas reales, puedes borrar todo menos la cabecera.
3. **Boda → Actualizar invitados**: `Invitados` se reconstruye sin las filas de prueba.
4. En `Resumen`, todo debe quedar a cero. Las fórmulas no hay que tocarlas.
5. El límite por código y la cuota de email se reinician solos cada día; no hay que tocar nada.

No borres la cabecera de las pestañas ni la pestaña `Resumen`.

## 11. Cambiar el código más adelante

Cuando cambies `Code.gs` en el editor:

1. **Guardar** el proyecto.
2. **Implementar → Administrar implementaciones**.
3. Junto a la implementación activa, icono del **lápiz** → **Versión: Nueva versión** → **Implementar**.

La URL `/exec` **no cambia** y la web sigue funcionando. Si haces **Nueva implementación**, la URL cambia y hay que actualizar `PUBLIC_RSVP_API_URL` y volver a desplegar la web. Evítalo.

## 12. Cuotas, zona horaria y revisión

- **Email:** Gmail personal permite **100 destinatarios al día**. Cada RSVP usa hasta **3**: los 2 avisos a `NOTIFY_TO` y el email de confirmación al invitado (solo si ha puesto su email). Son unas **33 respuestas al día** con email del invitado, o 50 sin él (una cuenta de Google Workspace permite más). Si la cuota se agota, la respuesta se guarda igualmente en la hoja; solo dejan de llegar los emails. Revisa la hoja de vez en cuando.
- **Límite por código:** 10 envíos al día para cada código (protección contra abuso). Se guarda en la caché de Apps Script, así que es orientativo.
- **Límite de búsquedas:** como protección contra adivinar códigos, cuentan las búsquedas (`?code=`) que terminan en `not_found`. Si pasan de 300 en una hora (contador global, por hora de Madrid), las siguientes devuelven `rate_limited` hasta la hora siguiente. Los códigos válidos no se ven afectados. Un pico de códigos mal escritos puede bloquear las búsquedas fallidas de toda esa hora; las confirmaciones no cambian.
- **Fecha límite:** `30/04/2027 23:59` hora de Madrid, fijada en el código. Pasada esa hora, la web muestra el aviso de plazo terminado y la API rechaza nuevos envíos (`closed`).
- **Zona horaria:** la hoja y el proyecto están en **Europe/Madrid** (paso 1 y `appsscript.json`). No la cambies.
- **Ver errores:** en el editor, **Ejecuciones** (icono de reloj) muestra los errores de las peticiones.

## 13. Respuesta de los invitados: qué guarda la hoja

- Una confirmación = **una fila por persona** en `Respuestas`, con la misma `version`.
- Cuando alguien modifica su respuesta, se crea una nueva `version` y las filas anteriores pasan a `vigente = no`. Solo las filas con `vigente = sí` cuentan en el `Resumen`.
- Un "no asisto" = una fila sin datos de persona, con `asiste = no`.
- El `email` del invitado es opcional y se guarda en todas las filas de la versión. Si lo ha puesto, recibe un correo de confirmación: con la invitación de calendario (`.ics`) si asiste, o un aviso de respuesta si no asiste. Si modifica su respuesta, recibe otro correo que dice que se han recibido los cambios. Ese correo sale de la misma cuota de Gmail (ver sección 12).
- El rol de los acompañantes se guarda como `acompanante` (sin ñ), tal y como lo envía la web.

## 13b. Pestaña `Invitados`: quién viene y quién no

`Invitados` la genera el script: **no la edites a mano**, se borra y se vuelve a escribir. Tiene una fila por persona de cada invitación con código (incluidas las de prueba). Columnas: `invitación | código | nombre | rol | estado | menú | alergias | transporte | alojamiento | grupo`.

- **⏳ Pendiente**: la invitación no ha respondido. Aparecen el titular, los acompañantes con nombre y una fila `(+1 sin nombre)` por cada plaza sin nombre.
- **✅ Viene**: cada persona de la última respuesta, con su menú, alergias, transporte y alojamiento.
- **❌ No viene**: los acompañantes con nombre que no están en la última respuesta, o todas las personas si la respuesta es "no asisto".

Los totales están a la derecha, en las columnas `L:M` (asistentes, no vienen, pendientes, menú adulto, infantil y vegetariano, y los que necesitan autobús). Son fórmulas sobre la propia pestaña, así que se actualizan solas.

- Se reconstruye **después de cada confirmación**. Si el fallo es al escribir `Invitados`, la confirmación se guarda igual y el fallo queda en **Ejecuciones**.
- Se reconstruye también con **Boda → Configurar hoja** y con **Boda → Actualizar invitados**. Úsalo si cambias invitaciones o nombres a mano (no se actualiza al editar `Invitaciones`).

## 14. Qué no hace el script

- No envía el enlace a las familias: eso lo haces tú con la columna `enlace`.
- No borra datos. Si quieres corregir algo, edita la hoja a mano.
