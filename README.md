# Celta Fortuna · Gestión de Portería · app para entrenador de porteros

Registra cada gol encajado desde el clip, etiqueta la jugada con **tus 20 zonas
de campo propio y tus 8 zonas de portería**, y genera el Excel con la estructura
de tu plantilla (`LISTA GOLES` + resúmenes). Sin backend, sin login, sin coste.

URL cuando se publica: `https://alcasasran-rgb.github.io/celtafortuna/`

---

## 1. Puesta en marcha

1. Abre `config.js` y revisa porteros, rivales y jugadores. Los
   porteros también se añaden desde la app («+ Añadir portero…»).
2. Publica como el resto del repositorio (`./deploy.sh "porteros v1"`). La web
   se sirve desde la rama `main` (Settings → Pages → Deploy from a branch → `main`).
3. En el móvil o el ordenador, abre la URL → *Añadir a pantalla de inicio*.

## 2. Flujo de trabajo (un gol en menos de un minuto)

1. **Nuevo gol** → elige el clip (se guarda en este dispositivo) o pega el enlace.
2. Partido: viene prerrellenado con el último gol; con tres goles del mismo
   partido solo lo escribes una vez. El rival se elige de la lista de la liga
   (`RIVALES` en `config.js`; «+ Otro rival…» para Copa o amistosos) y con la
   jornada se marca sola la vuelta.
3. Minuto → el **periodo** y la **parte** se rellenan solos.
4. Tipo → aparecen los subtipos de tu `TABLA MAESTRA`. Goleador y asistente
   se eligen de la lista del rival (`JUGADORES` en `config.js`) o se escriben:
   lo que escribas queda recordado para ese rival.
5. Toca la **zona de disparo** en el campo → **área** y **banda** se rellenan solas.
6. Toca la **zona de portería**.
7. Opcional: valoración del portero (evitable, responsabilidad, errores, trabajo correctivo).
8. **Guardar**. Si has enlazado un archivo Excel, se actualiza solo.

## 3. El Excel

Se genera entero cada vez desde los goles guardados en la app:

| Hoja | Qué lleva |
|---|---|
| `LISTA GOLES` | Las 22 columnas de tu plantilla, en el mismo orden, + 15 columnas de análisis del portero |
| `RESUMEN` | Totales y tablas por tipo, subtipo, periodo, golpeo, marcador, área, banda, zona de portería, zona de disparo, evitabilidad, responsabilidad, errores, portero y rival |
| `MAPAS` | Por portero: rejilla de portería 2×4 y rejilla de campo 4×5 con conteos |
| `PARTIDOS` | Goles encajados, evitables y a balón parado por partido |
| `TABLA MAESTRA` | Las listas de valores y la definición de las 31 zonas |

**En Chrome o Edge de ordenador** → pestaña Excel → *Enlazar un archivo…* →
eliges dónde guardarlo una vez y a partir de ahí la app sobrescribe ese archivo
cada vez que guardas un gol. En móvil o Safari se descarga como archivo nuevo.

**Para verlo desde el móvil y otros sitios**: enlaza el archivo dentro de una
carpeta de **iCloud Drive, OneDrive, Google Drive para escritorio o Dropbox**. La app lo
sobrescribe en el ordenador, la sincronización lo sube y lo abres desde
cualquier dispositivo con Excel o la app de Drive. Los vídeos no viajan: se
quedan en el ordenador donde se añadieron.

> El Excel es la **salida**; la base de datos es la app. Si editas el Excel a
> mano, la siguiente actualización lo pisa.
> Ten el archivo **cerrado en Excel** al guardar goles: si está abierto, el
> sistema puede bloquearlo y la app no podrá escribirlo (avisa y descarga una copia).

## 4. Zonas

Numeración de tus dibujos. Izquierda y derecha son siempre las del dibujo.

**Campo propio** (portería arriba): 1 área pequeña centro · 2 frontal del área ·
3/4 área pequeña izq./dcha. · 5/6 semi izq./dcha. del área · 7/8 laterales del
área · 9/10 bandas a la altura del área · 11/12 bandas franja media · 13/14
interiores franja media **alta** · 21/22 interiores franja media **baja** ·
19 centro franja media alta · 23 centro franja media baja · 15/16 bandas franja
lejana · 17/18 interiores franja lejana · 20 centro franja lejana.
Dentro del área = 1-8. Impares = izquierda, pares = derecha.

**Portería** (vista frontal desde el campo): 1/2 alta centro izq./dcha. ·
3/4 baja centro izq./dcha. · 5/6 escuadras · 7/8 junto al palo abajo.

Si hay que mover una línea, se toca solo `assets/zonas.js`.

## 5. Icono en el escritorio

- **Mac**: abre `assets/icono-512.png` en Vista Previa, `⌘A`, `⌘C`; selecciona
  `goles-encajados.html` en el Finder, `⌘I`, clic en el icono pequeño de arriba
  a la izquierda y `⌘V`.
- **Windows**: deja `goles-encajados.html`, `icono-goles.ico` (es
  `assets/favicon.ico`) y `crear-acceso-directo.bat` en la misma carpeta y haz
  doble clic en el `.bat`: crea el acceso directo en el escritorio con el icono.
- **Publicada con URL**: Chrome → *Instalar aplicación* (o *Añadir a pantalla de
  inicio* en el móvil) usa el icono del `manifest.webmanifest`.

**Sin internet**: la primera vez que se abre la web con conexión, el navegador
guarda una copia (`sw.js`). A partir de ahí la app instalada abre sin internet;
los datos y clips siempre están en el propio ordenador. Al volver a tener
conexión se actualiza sola a la última versión publicada. Solo necesitan
internet las fotos de jugadores que aún no se hayan visto.

## 5b. Penaltis

Selector «Penaltis» arriba, entre Goles encajados y Finalización. Se registra **cada lanzamiento** en contra (gol,
parada, fuera o palo): lanzador (lista del rival), pie, carrera, zona por la
que va el balón (las 8 de portería o las tres franjas de fuera), altura, lado
al que se lanza el portero y notas. El informe muestra paradas, goles, % de
acierto de lado, mapa de lanzamientos, resultado y una tabla por lanzador; el
PDF del informe sirve para preparar al portero antes de un partido.

Un penalti que acaba en **gol** crea solo su gol en «Goles encajados»
(subtipo PENALTY, zona de disparo 2) y lo mantiene sincronizado: si se cambia
a parada o se borra, el gol desaparece. Por eso el desplegable de jugada del
informe de goles no incluye «Penalti».

## 5c. Entrenos

Selector «Entrenos» arriba. Cada sesión guarda fecha, tipo (entreno, activación
pre-partido, recuperación, individual), porteros presentes, duración,
intensidad, los **objetivos trabajados** (juego aéreo, juego de pies, blocaje,
desvíos, 1x1, posicionamiento, reflejos, balón parado, saques, caídas, físico,
coordinación, táctico, vídeo; lista en `OBJETIVOS_ENTRENO` de `config.js`, y el
entrenador puede añadir otros desde la app), el objetivo principal, los
ejercicios y las observaciones.
Cada sesión admite **archivos adjuntos** (la ficha en PDF, fotos, vídeo…),
arrastrando o eligiendo; se guardan en el navegador y en la carpeta enlazada
(`adjuntos/`), desde la que se restauran.

Informe y PDF acotables por fechas (desde / hasta, atajos 30 y 90 días y
temporada): sesiones y horas, veces trabajado cada objetivo, sesiones por
semana, cobertura con **última vez y días sin trabajar** cada objetivo (en rojo
a partir de 14), tabla objetivo × mes y lista de sesiones. En el Excel, hojas
`ENTRENOS` (una columna por objetivo, 1 = trabajado) y `ENTRENOS RESUMEN`.

## 5d. Porteros Sub-23 (base de datos de scouting)

Selector «Sub-23» arriba. Una **ficha por portero** que se sigue: nombre,
fecha de nacimiento (edad y categoría Sub-19 / Sub-21 / Sub-23 automáticas),
nacionalidad, club, categoría, altura, pie, contrato, agente, foto y
**estado de seguimiento** (Seguimiento, Interesa, Prioritario, Descartado,
Fichado). **Valoración de 0 a 10** por apartado (juego aéreo, juego de pies,
blocaje, 1x1, reflejos, posicionamiento, distribución, personalidad, físico;
lista en `APARTADOS_PORTERO` de `config.js`), nota global automática, radar
comparado con la media de los demás porteros, fortalezas, a mejorar,
observaciones, enlaces y archivos adjuntos (clips, informes…).
Desde la ficha se añaden **informes de visionado** (fecha, partido, minutos,
nota, observaciones).

Cada portero puede llevar **estrella** (☆/★ en la tarjeta, la ficha y el
formulario): los destacados van primero en lista, ranking y Excel y tienen su
filtro «★ Destacados».

La lista se puede ver en **tarjetas** (foto grande) o en **filas** (tabla con
edad, nacimiento, club, categoría, nacionalidad, altura, pie, contrato, estado,
nota y visionados); el botón está a la derecha de los chips de edad y el
navegador recuerda la elección. En ambas vistas la estrella se marca sin salir
de la lista y un clic abre la ficha.

**Cargar base** (en la cabecera de la lista y en el estado vacío) añade los
porteros sub-23 de **Primera y Segunda División** con los datos oficiales de la
API pública de LaLiga (nombre, nacimiento, lugar, nacionalidad, club, dorsal,
altura, peso y foto) y los de **Primera, Segunda y Tercera RFEF** desde las
plantillas de Wikipedia en español (nombre, nacimiento, nacionalidad, club,
grupo, dorsal, procedencia y contrato; sin foto ni altura). La cobertura exacta
por categoría (clubes con plantilla publicada, fichas añadidas, clubes
descartados por plantilla antigua) está en `notaRFEF` dentro del JSON; las
fichas cuya plantilla no es de 2026-27 llevan un aviso en Observaciones para
comprobar que el portero sigue en el club. Todo en `datos/porteros-sub23.json`
+ `assets/fotos/sub23/`, generado el 21/12/2026. Solo añade los que no estén,
por id, así que nunca pisa fichas ya tocadas; hace falta conexión. Pie y agente
no están en ninguna de las fuentes y se rellenan a mano.

Lista con buscador, filtros por estado, categoría y edad (Sub-23 por defecto) y
orden por nota, edad, nombre o club. **Ranking** con tabla de todos los
apartados, estado y contrato. PDF de ficha individual y PDF del ranking
(apaisado). En el Excel, hojas `PORTEROS SUB23` y `VISIONADOS`. Todo entra en
la copia de seguridad (`scouting` en `copia-goles.json`) y en `adjuntos/`.

## 6. Carpeta de seguridad (copia automática)

Exportar → *Carpeta de seguridad* → **Elegir carpeta…** (Chrome o Edge de
escritorio). Desde ese momento, cada vez que se guarda algo la app escribe en
la carpeta `copia-goles.json` (todo lo registrado), el Excel, los clips en
`clips/` y los adjuntos de entrenos y fichas de porteros en `adjuntos/` (con el
id del registro delante del nombre). La copia y el Excel se **sobrescriben** con el estado
completo; los clips y adjuntos se acumulan, uno por registro, y se quitan al
borrar el registro. No depende de Google ni
de ninguna cuenta.

- La pestaña **GUARDAR** (y enlazar o reconectar la carpeta) escribe la copia y
  el Excel y además copia a `clips/` y `adjuntos/` cualquier archivo que esté
  en el navegador y falte en la carpeta (p. ej. guardado antes de enlazarla).
- Si la carpeta ya tiene una copia al enlazarla, primero se incorpora a la app
  (por id, sin borrar nada) y después se escribe: nunca se pisa una copia buena.
- **Restaurar desde la carpeta** vuelve a cargar datos y clips en otro
  ordenador o tras perder el navegador. Para mudarse: copiar la carpeta, abrir
  la app, elegirla.
- El navegador puede pedir confirmar el permiso en cada sesión nueva: sale un
  aviso arriba con **Reconectar**. Con la app instalada, Chrome lo recuerda.
- Si la carpeta está dentro de OneDrive, Google Drive o Dropbox, la copia
  queda además en la nube sin configurar nada más.

## 7. Vídeos y copias

- El clip se guarda **en el navegador del dispositivo** donde lo metes. No se
  sube a ningún sitio. Para compartirlo, usa el campo *enlace* (Drive, YouTube…).
- `GUARDAR_VIDEO: false` en `config.js` si no quieres que la app almacene vídeo.
- Exportar → *Descargar copia (.json)* guarda todos los registros (sin vídeos)
  para cambiar de dispositivo o restaurar. Con la carpeta enlazada (sección 6)
  no hace falta: la copia y los clips se guardan solos.

## 8. Archivos

```
index.html        la app
config.js         ← lo único que se toca: porteros, equipos, nombre del Excel
assets/app.js     lógica y vistas
assets/zonas.js   geometría y nombres de las 20 + 8 zonas
assets/xlsx-min.js generador de .xlsx sin librerías externas
assets/styles.css diseño
assets/finalizacion.js módulo Finalización de delanteros
assets/penaltis.js     módulo Penaltis
assets/entrenos.js     módulo Entrenos (diario de sesiones)
assets/scouting.js     módulo Porteros Sub-23 (base de datos de scouting)
datos/porteros-sub23.json  base inicial: porteros sub-23 de Primera y Segunda (LaLiga)
assets/fotos/sub23/    fotos oficiales de esos porteros (160 px)
assets/carpeta.js      copia automática en una carpeta del ordenador
```

## 9. Decisiones tomadas

- **Mismos valores que tu `TABLA MAESTRA`** (tipos, subtipos, golpeo…) para que
  tus tablas dinámicas sigan funcionando si copias `LISTA GOLES` a tu archivo.
- `ZONA DISPARO` pasa de 1-63 a **1-20** y `ZONA PORTERIA` de 1-35 a **1-8**.
- El subtipo `Juego Directo + ` de tu plantilla tenía el nombre sin terminar; lo
  he dejado como `Juego Directo +`. Dime qué debe decir.
- `PERIODO`, `PARTE`, `AREA` y `BANDA` se calculan solos pero se pueden cambiar.
- Añadida la capa de análisis del portero (15 columnas al final). Es opcional
  en el formulario: etiquetar rápido sigue siendo posible.
- Sin librerías externas: el .xlsx se construye en `xlsx-min.js` (ZIP sin
  comprimir; Excel, Numbers y LibreOffice lo abren igual).
- Los datos viven en el dispositivo. Sin backend no hay sincronización entre
  móvil y ordenador: usa la copia .json.
