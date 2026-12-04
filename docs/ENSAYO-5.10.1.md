# 5.10.1 · Defender una aportación y resolver una variante
- **Autor:** Miguel
- **Fecha del ensayo:** 2026-12-04
- **Tarea:** 5.10.1, individual, 2 h personales (20 h-equipo), plan de 370 h
- **Rama:** `interfaz-y-accesibilidad`
- **Versión de partida:** `102f1e8` (2026-12-04). Aportación defendida: `6f5731d` (2026-12-03), tarea 4.8.3. La variante añade `ac47cdd`.
- **Entorno:** Node 24.22.0 · PostgreSQL 18.7 local (el stack de 05 fija 17; el equipo tiene 18.7) · Chromium 158 headless (Playwright) · `http://127.0.0.1:3000`
- Datos ficticios de la semilla local. No se incluyen credenciales.

## 1. Aportación identificada (paso 1)
Commit `6f5731d`, tarea 4.8.3, sobre la rama actual:

| Archivo | Cambio |
| --- | --- |
| `src/cesiones.mjs` | 1 línea sustituida: `GET /api/operaciones` añade `uo.alias AS origen_alias` y `ud.alias AS destino_alias` con `LEFT JOIN usuario` |
| `public/mjs/cesiones-formato.mjs` | Nuevo, 20 líneas: `textoOperacion` sin DOM, con respaldo por identificador |
| `public/mjs/cesiones.mjs` | 2 líneas: compone cada operación con `textoOperacion` y la pinta con `textContent` |
| `tests/cesionesFormato.test.mjs` | Nuevo, 39 líneas: 3 pruebas con `node --test` |
| `tests/cesiones.test.mjs` | 2 líneas: el caso HTTP espera los alias |

**Problema.** La pantalla de Cesiones mostraba `origen #9 · destinatario #4`: el identificador interno en lugar de las personas. El dato existía en la tabla `usuario`, pero la consulta de operaciones no lo devolvía.

**Decisión.** La consulta devuelve los identificadores y los alias, y la composición del texto se hace en un módulo puro (`cesiones-formato.mjs`) que se puede probar en Node. El respaldo (`Centro` o `rol #id`) vive en ese módulo, no en SQL. Así el formato se prueba sin base de datos y sin navegador.

## 2. Demostración: entrada, validación, resultado y evidencia (paso 2)
**Entrada.** Con la cuenta docente ficticia, `GET /api/operaciones?pagina=1&limite=20` responde 200 con los dos datos por operación:

```json
{ "id": 1, "titulo": "Fundamentos de programación", "estado": "reservada",
  "origen_usuario_id": 9, "origen_alias": "A04",
  "destino_usuario_id": 4, "destino_alias": "Alumno Demo" }
```

**Composición.** `textoOperacion` (líneas 4–17) usa el alias si existe y, si no, el identificador con el rol. **Resultado en pantalla:** `Operación #1 · Fundamentos de programación · Reservada · cede: A04 · recibe: Alumno Demo`. Captura `01-antes-escritorio.png`.

**Pruebas.**

```text
$ node --test tests/cesionesFormato.test.mjs
ℹ tests 3  ℹ pass 3  ℹ fail 0
$ npm test
ℹ tests 176  ℹ pass 176  ℹ fail 0  ℹ duration_ms 112002
```

La suite completa se ejecutó el 2026-12-04 después del cambio CSS y no dejó regresiones.

## 3. Limitación explicada
El respaldo `destinatario #id` y `Centro` no se puede provocar con los datos actuales: `usuario.alias` es `NOT NULL` y el `CHECK` exige entre 2 y 60 caracteres, y las claves foráneas impiden borrar un usuario con operaciones. Son ramas defensivas: las cubre la prueba 2 del módulo, no un caso real. Tampoco se prueba en el navegador que la API devuelva los alias correctos para cada rol; eso lo cubre el caso HTTP de `tests/cesiones.test.mjs`.

## 4. Variante del acompañante (paso 3)
**Propuesta recibida:** «cambia el usuario destinatario por datos límite del alias y comprueba qué ve el alumno». Se cambia el alias del usuario 4 en la base de ensayo, se recarga la página, se mide y se restaura.

| Caso | Entrada (alias del usuario 4) | Esperado antes de ejecutar | Observado | Evidencia |
| --- | --- | --- | --- | --- |
| Base | `Alumno Demo` | texto con alias, sin desbordar a 320 px | `recibe: Alumno Demo`; ancho 320 = ventana 320 | `01`, `02` |
| V1 · HTML | `<b>Alumno</b> & Demo` (20) | se muestra literal: `textContent` no interpreta etiquetas | texto literal; `innerHTML` sale escapado y hay 0 elementos `<b>`; sin desbordar | `03`, `04`, `10` |
| V2 · límite | 60 caracteres sin espacios | un alias legal por el `CHECK`; la predicción era «se ajusta o desborda» | **ROTO**: la página mide 586 px con ventana de 320; el párrafo mide 549 px de contenido | `05` |
| V2 · corrección | el mismo alias, con `.area li { overflow-wrap: anywhere; }` | el texto parte y la página vuelve a 320 | ancho 320 = ventana 320; la fila crece en alto, no en ancho | `06`, `11` |
| Restauración | `Alumno Demo` | texto original y sin desbordar | correcto a 320 y a 1280 | `07`, `08` |

**Qué modifiqué.** Una línea en `public/css/estilo.css` (`.area li`, commit `ac47cdd`). Solo cambia el corte de palabras más largas que su contenedor; no altera el resto del diseño. Comprobé las nueve páginas a 320 px: ninguna desborda y ninguna muestra error de sesión. V2 demuestra el límite: el alias es dato de entrada del usuario y el `CHECK` permite 60 caracteres sin espacios.

## 5. Devolución y continuidad (paso 4) — simulación declarada
No es la devolución del acompañante: esa la firma otra persona y sigue pendiente. Lo que observé al reproducir los casos:

- **Explicable sin código delante:** por qué se usa `LEFT JOIN` y por qué el formato vive en un módulo sin DOM. Lo comprobé repitiendo el caso base y V1 desde cero.
- **Apoyo necesario:** recordar el `CHECK` de 2–60 caracteres antes de elegir el alias límite; la primera predicción de V2 fue ambigua («se ajusta o desborda») y hubo que medirla. Esa medición es la que destapó el fallo.
- **Siguiente práctica:** añadir una prueba de interfaz que mida el ancho de la página con un alias límite, para que la corrección no dependa de una revisión manual.
