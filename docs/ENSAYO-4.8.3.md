# Ensayo 4.8.3 · Refinar el responsive con personas de ensayo

- **Proyecto:** Aula Circular (AC-WEB-01)
- **Rama:** `interfaz-y-accesibilidad`
- **Plan:** 370 h (la ampliación de 500 h no aplica)
- **Fecha del ensayo:** 03/12/2026
- **Versión observada:** `interfaz-y-accesibilidad`, commit de la corrección (ver §5)
- **Tipo de ensayo:** técnico, con un revisor **simulado** (rol ajeno al desarrollo de estas pantallas).
  No es una validación con alumnado ni una sesión entre compañeros.

## 1. Guion de uso

Cuenta ficticia: **Alumno Demo** (1º DAW). Sin datos personales reales, sin grabación.

| # | Tarea | Página | Entrada ficticia | Éxito |
|---|-------|--------|------------------|-------|
| 1 | Encontrar los requisitos de inicio de mi curso | Documentación | Curso 1º DAW; texto «inicio» | Localiza la guía del curso |
| 2 | Localizar un libro cedido | Mi espacio → Cesiones | «Fundamentos de programación», cesión reservada | Ve quién lo cede y en qué estado |
| 3 | Consultar un préstamo pendiente | Mi espacio | Solicitud pendiente del ejemplar EJ-05 | Ve el préstamo y su estado |

Datos de ensayo preparados en la base local: documento «Guía de inicio del curso
(ensayo DAW1)» publicado para 1º DAW; solicitud del ejemplar EJ-LA-01
(«Fundamentos de programación») adjudicada al Alumno Demo como operación reservada;
solicitudes pendientes del Alumno Demo sobre EJ-05 y EJ-LA-05.

## 2. Registro de observación

Plantilla usada: tarea, fecha y hora, entorno, versión, persona, resultado, acción
observada, punto de duda, si se ayudó y separación entre observado y opinión.

### Tarea 1 · Requisitos del curso

- **Entorno:** Chromium, Linux, 1440 × 900.
- **Resultado:** éxito.
- **Acción observada:** menú «Recursos» → Documentación; selecciona «1º DAW» y pulsa Buscar.
- **Punto de duda:** sin filtrar, la lista muestra 4 documentos generales y nada indica que
  la guía del curso dependa del filtro «Curso».
- **¿Se ayudó?** No.
- **Observado:** con el filtro de curso aparece 1 documento, «Guía de inicio del curso
  (ensayo DAW1)», con estado «Publicado · Versión 1».
- **Opinión:** el filtro por curso resuelve la tarea, pero la etiqueta «Curso» no anuncia
  que ahí esté la documentación propia.

### Tarea 2 · Libro cedido (bloqueo)

- **Entorno:** Chromium, Linux, 1440 × 900.
- **Resultado:** bloqueo.
- **Acción observada:** menú «Mi espacio» → Cesiones; lee la lista «Operaciones».
- **Punto de duda:** la única línea es «Operación #1 · Fundamentos de programación ·
  reservada · origen #9 · destinatario #4». No hay nombre ni etiqueta que permita saber
  quién cede el libro ni quién lo recibe.
- **¿Se ayudó?** No.
- **Observado:** la información existe, pero los identificadores numéricos no responden a
  la pregunta de la tarea. No es una preferencia estética: impide terminarla.

### Tarea 3 · Préstamo pendiente

- **Entorno:** Chromium, Linux, 1440 × 900.
- **Resultado:** éxito con duda.
- **Acción observada:** Mi espacio; bloque «Solicitudes».
- **Punto de duda:** hay dos solicitudes pendientes marcadas «requiere tu acción» y solo
  una indica «· Préstamo»; la otra muestra el ejemplar sin la modalidad.
- **¿Se ayudó?** No.
- **Observado:** «Introducción a PostgreSQL — Pendiente · requiere tu acción — 1º DAW ·
  Ejemplar: EJ-05». La duda no impide terminar.

## 3. Corrección aplicada (una sola)

Se corrige el bloqueo de la tarea 2: mostrar los alias de las partes de la operación en
lugar de `origen #9 · destinatario #4`.

- `src/cesiones.mjs`: `GET /api/operaciones` añade `origen_alias` y `destino_alias` con
  `LEFT JOIN usuario`.
- `public/mjs/cesiones-formato.mjs` (nuevo, sin DOM): compone la línea «cede: … · recibe: …»
  y conserva un respaldo (`Centro`, `origen #id`) si faltara el alias.
- `public/mjs/cesiones.mjs`: usa el formateador.
- `tests/cesionesFormato.test.mjs`: 3 pruebas del formato.
- `tests/cesiones.test.mjs`: comprueba que la API devuelve los alias.

No cambian permisos, estados ni alcance funcional: el alumno sigue viendo solo sus
operaciones y el docente, todas.

## 4. Segunda pasada

Misma tarea 2, ya corregida: «Operación #1 · Fundamentos de programación · Reservada ·
cede: A04 · recibe: Alumno Demo». El revisor simulado responde quién cede y en qué estado.

| Anchura | Desbordamiento | Resultado |
|---------|----------------|-----------|
| 320 px | No (`scrollWidth` = 320) | La línea envuelve; sin elementos cortados |
| 390 px | No | Igual |
| 768 px | No | Igual |
| 1440 px | No | Igual |

- **Teclado:** Tab recorre marca → menú → acciones → paginación; foco visible de 3 px.
  Enter abre el menú móvil y Escape lo cierra devolviendo el foco al botón.
- **Título largo:** 120 caracteres en la línea de operación; envuelve sin desbordar.
- **Formulario con errores:** «Guardar borrador» vacío en Mi espacio; el navegador enfoca
  el primer campo inválido (`#titulo`) y no hay desbordamiento a 320 px.
- **Consola:** sin errores en las cuatro anchuras.

## 5. Evidencia y revisión

- **Commit de referencia:** `6f5731d` (corrección y pruebas). Guion y registro: `aaf89ce`.
- **Archivos reproducibles:** los cinco del §3 y esta nota.
- **Capturas:** antes y después de Cesiones a 1440 px; después a 320 px.
- **Autores:** Miguel y Jaime. Corrección, pruebas y medición, Miguel; guion,
  observación y repetición con el revisor simulado, Jaime.
- **Revisión de la pareja:** pendiente de registrar su revisión de la corrección.
- **Límite:** ensayo técnico con datos ficticios; no se presenta como validación con
  alumnado.
- **PDF de evidencia:** 2 páginas y 231 KB, dentro del límite (máximo 3 páginas y 10 MB).
  Se entrega en el campo de evidencia de la tarea y no se guarda en el repositorio,
  igual que en 4.8.1 (`cc3e83f`).
- **Sin credenciales ni datos personales.**
