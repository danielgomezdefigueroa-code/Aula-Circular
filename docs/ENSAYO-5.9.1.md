# 5.9.1 · Demostrar un cambio técnico propio

- **Autor:** Miguel Piña (`mipguerrero26`)
- **Fecha del ensayo:** 2026-12-04
- **Tarea:** 5.9.1, individual, 2 h personales (20 h-equipo), plan de 370 h
- **Rama:** `interfaz-y-accesibilidad`
- **Versión:** `4b69c6a` (2026-12-03). Aportación: `dd6c4c5` (2026-12-01), tarea 4.8.1
- **Entorno:** Node 24.22.0 · PostgreSQL 18.7 local (el stack de 05 fija 17; el equipo tiene 18.7) · Chromium 159 (Playwright) · `http://127.0.0.1:3000`

## 1. Aportación elegida (paso 1)

Commit `dd6c4c5`, tarea 4.8.1, sobre la rama actual:

| Archivo | Cambio |
| --- | --- |
| `public/mjs/validacion-formularios.mjs` | Nuevo, 44 líneas: `validarAcceso` y `validarRegistro` sin DOM |
| `public/mjs/login.mjs` | 14 líneas añadidas, 45 eliminadas: importa el módulo nuevo |
| `tests/validacionFormularios.test.mjs` | Nuevo, 56 líneas: 7 pruebas con `node --test` |

**Problema.** `login.mjs` importa `shell.mjs`, que toca `document` y `location` al cargarse. Por eso Node no puede importar `login.mjs` y la validación de los formularios no se podía probar sin navegador.

**Regla del cambio.** Sacar las dos funciones puras a un módulo sin DOM, dejar que `login.mjs` las importe y añadir pruebas. El comportamiento visible no cambia: los mensajes y los campos son los mismos.

**Autoría y límite.** La regla de formato de correo la introdujo `rjodomin22` en `414996f`. Mi aportación (`dd6c4c5`) es la extracción a un módulo comprobable, las 7 pruebas y las capturas; no cambié la regla. Comprobación: `git log --format='%an' -- public/mjs/validacion-formularios.mjs tests/validacionFormularios.test.mjs` solo devuelve `mipguerrero26`.

## 2. Comprobación del cambio (paso 2)

Estado del repositorio: `git status --porcelain` vacío al empezar; HEAD `4b69c6a`.

```text
$ node -e "import('./public/mjs/login.mjs')"
ReferenceError: document is not defined
    at $ (file:///.../public/mjs/login.mjs:40:28)

$ node -e "import('./public/mjs/validacion-formularios.mjs')"
import ok: validarAcceso, validarRegistro

$ node --test tests/validacionFormularios.test.mjs
ℹ tests 7  ℹ pass 7  ℹ fail 0

$ npm test
ℹ tests 176  ℹ pass 176  ℹ fail 0  ℹ duration_ms 111594
```

El primer error es el motivo del cambio y se conserva como observación real. La suite completa se ejecutó el 2026-12-04 y no dejó regresiones.

## 3. Casos ejecutados (paso 2)

Cuenta de ensayo creada desde la propia página: alias «Alumno 591», correo `alumno591@example.test`, curso 1º DAW, estado pendiente de validación. La contraseña es ficticia y no se registra aquí. Servidor local con datos ficticios.

| Caso | Entrada | Esperado | Observado | Evidencia |
| --- | --- | --- | --- | --- |
| Rechazo | correo `alumno591@centro` y contraseña válida | error «El correo no tiene un formato válido.» y ninguna petición | error en el resumen y bajo el campo, `aria-invalid`, sin `POST /api/acceso` | `01-rechazo-correo-invalido.png` |
| Válido | `alumno591@example.test` y contraseña | pasa la validación y abre Inicio | redirección a `/html/index.html`; aviso de cuenta pendiente | `02-acceso-valido-antes.png`, `03-acceso-valido-entrado.png` |
| Variante | `ALUMNO591@EXAMPLE.TEST` y la misma contraseña | se acepta: el cliente no exige minúsculas y el servidor normaliza | abre Inicio; Mi espacio muestra «Alumno 591» | `04-variante-correo-mayusculas.png`, `06-sesion-mi-espacio.png` |

La captura `01` se tomó después de pulsar Entrar. Tras esa pulsación no aparece ningún `POST /api/acceso`; la última petición es `GET /api/yo` 401: el rechazo ocurre antes de enviar. El único error de consola es ese 401 esperado de la comprobación de sesión.

## 4. Variante personal (paso 3)

**Predicción antes de cambiar:** el correo en mayúsculas debe pasar el cliente porque la expresión regular no restringe mayúsculas; el servidor lo pasa a minúsculas antes de buscar (`src/seguridad.mjs:51`, `src/app.mjs:125`), así que debe entrar.

**Observado:** entró y Mi espacio mostró la misma cuenta. La variante confirma que el cliente y la normalización del servidor siguen alineados; el cambio no alteró esa regla.

## 5. Revisión por otra persona (paso 4)

Guion para quien reproduzca el caso:

1. Arrancar según `docs/CUENTAS.md`: `npm ci`, `.env`, `npm run preparar`, `npm run migrar`, `psql -f sql/001_laboratorio.sql`, `npm start`.
2. Abrir `http://127.0.0.1:3000/html/login.html`.
3. Rechazo: correo `alumno591@centro`, contraseña de 15 caracteres o más. Debe aparecer el error y no debe salir `POST /api/acceso` en la pestaña Red.
4. Crear una cuenta ficticia nueva desde «Crear cuenta» (correo de ejemplo, curso 1º DAW, frase de 15 a 128 caracteres). La cuenta entra directamente; cerrar sesión en Mi espacio.
5. Válido: entrar con ese correo y contraseña. Debe abrir Inicio. Variante: repetir con el correo en mayúsculas.
6. Ejecutar `node --test tests/validacionFormularios.test.mjs` y comprobar 7/7.

**Estado:** pendiente de que otra persona lo reproduzca y de anotar su nombre, la fecha y la corrección o instrucción ajustada. No se marca como revisado sin esa reproducción.

Revisor: ______________________________ · Fecha: ______________ · Corrección: ______________________________________

## 6. Simulación de la revisión (autorrevisión)

No sustituye al paso 4: la revisión válida la firma otra persona. Solo comprueba que el guion se puede seguir sin contexto previo. La ejecuté yo mismo el 2026-12-04 en un **contexto de navegador limpio** (sin cookies ni sesión) y con una cuenta nueva: «Revisor 591», `revisor591-2@example.test`, 1º DAW.

| Paso | Entrada | Esperado | Observado |
| --- | --- | --- | --- |
| 3 · Rechazo | `alumno591@centro` + contraseña válida | error y ninguna petición | error «El correo no tiene un formato válido.», `aria-invalid="true"`, resumen visible, 0 `POST /api/acceso` |
| 4-5 · Alta y acceso | cuenta nueva ficticia, luego cierre y acceso | alta directa, cierre y entrada en Inicio | 1 `POST /api/registro` con entrada directa, cierre correcto y 1 `POST /api/acceso` hacia Inicio |
| 5 · Variante | `REVISOR591-2@EXAMPLE.TEST` | aceptada | entra; Mi espacio muestra «Revisor 591» |
| 6 · Pruebas | `node --test tests/validacionFormularios.test.mjs` | 7/7 | 7 pass, 0 fail |

Sin incidencias: el guion se completó en unos 2 minutos. La consola solo muestra tres `401` de `GET /api/yo` (comprobación de sesión), ninguno del cambio. Capturas de la simulación en `evidencias/5.9.1/`: `sim-01-rechazo.png`, `sim-02-registro-entrado.png`, `sim-03-valido-entrado.png` y `sim-04-variante-miespacio.png`.

## 7. Límites y notas

La cuenta queda pendiente de validación docente: entra y ve Mi espacio, pero no Biblioteca, Libros ni Documentación; es el comportamiento esperado. No se incluyen contraseñas, cookies ni tokens CSRF. Uso de IA o ejemplo: pendiente de que el autor lo declare; en esta sesión no se modificó código de producción, solo se ejecutó el producto y se tomaron capturas reales con Chromium contra el servidor local. Capturas y PDF en `evidencias/5.9.1/` (fuera del control de versiones); este registro en `docs/ENSAYO-5.9.1.md`.
