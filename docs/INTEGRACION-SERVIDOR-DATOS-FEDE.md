# Integración de las aportaciones de servidor y datos de Federico

Revisión del 9 de diciembre de 2026 sobre `integracion` en `a0e1a66`.
Autor de las aportaciones originales: Federico Aguado. Adaptación y revisión
asistidas por Codex. Las pruebas nuevas se ejecutan contra la aplicación actual,
sin recuperar implementaciones antiguas ni cambiar las migraciones aplicadas.

## Qué estaba incorporado y qué se recupera

| Aportación | Estado y decisión de integración |
| --- | --- |
| SP1, servidor, catálogo de ensayo y guía | Los commits originales ya pertenecen al historial de integración. |
| SP2, sesiones, acceso y activación | `091479a` ya es ancestro de integración. |
| SP3, asignación, entrega y concurrencia (`ef86be5`) | La lógica fue integrada y reorganizada en `src/prestamos/operaciones.mjs` y `rutas.mjs`. No se recuperan los antiguos módulos ni sus rutas genéricas. Se añaden pruebas aisladas de adjudicación concurrente y rollback/reintento. |
| SP4, reservas y cierre de intercambios (`157da5c`) | El commit ya es ancestro. Se conserva la implementación posterior de integración. |
| SP5, incidencias y baja (`95bad2b`) | Incidencias, cierre y retirada ya existen en el módulo actual. Se adapta la prueba de permisos y rollback/reintento del cierre, que faltaba en `tests/`. |
| SP6, concurrencia de intercambios (`4926a3c`) | Se recupera y adapta el ensayo de bloqueo, rollback y reintento sin duplicar la lógica del servidor. |
| SP7, objetos, CSRF y búsquedas (`a2bac2a`) | Se incorporan `tests/seguridad-objetos.test.mjs` y `docs/SP7-SEGURIDAD-FEDE.md`. |
| SP8-SP10 (`9756227`) | Se incorporan las tres bitácoras, los dos verificadores y las exclusiones de archivos privados. |
| Ejercicio de diagnóstico (`93915cb`, `0fe64e8`) | La ausencia de recurso ya está controlada por la ruta real `/api/biblioteca/:id`, con pruebas en `tests/diagnosticoServidor.test.mjs`. No se añade al producto otra ruta didáctica `/api/ensayo/recursos/:id`. Los originales siguen disponibles en `practica/diagnostico-recurso`. |

Un commit antiguo no tiene que fusionarse literalmente para que su funcionalidad
esté incorporada. La referencia válida es el código actual y sus pruebas, además
de la trazabilidad de Git. No se hace merge completo de ramas antiguas que
reintroducirían módulos, rutas o migraciones sustituidos.

## Pruebas recuperadas y adaptación de contratos

### Préstamos

`tests/concurrencia-prestamos.test.mjs` usa cuentas sintéticas, dos sesiones
docentes y dos solicitudes del mismo ejemplar. Una transacción de barrera
bloquea el ejemplar; `pg_stat_activity` debe mostrar ambas peticiones esperando
un bloqueo antes de liberarlo. Se esperan HTTP 201 y 409, una operación, un item
y una reserva. No se presupone qué docente gana.

Un trigger temporal provoca un fallo al escribir el aviso de adjudicación.
La respuesta debe ser 500 y las tablas observadas deben permanecer iguales.
Tras retirar el trigger, el mismo caso debe poder adjudicarse con 201.

### Incidencias

`tests/incidencias-rollback.test.mjs` adapta el ensayo de `95bad2b` a
`/api/gestion/prestamos/:id/incidencias` y `/:id/cerrar-incidencia`.
No se recupera la ruta antigua con el ID de incidencia en el cuerpo de la URL.
Los eventos actuales son `registrar_incidencia` y `cerrar_por_incidencia`.

Se comprueban permisos, CSRF, campos no admitidos y conservación de datos.
El fallo provocado al insertar un aviso debe revertir cierre, retirada,
resolución y eliminación de reserva conjuntamente. El reintento confirma el
cierre; repetirlo devuelve 409 sin nuevos efectos.

### Intercambios

`tests/concurrencia-intercambios.test.mjs` parte del ensayo de `4926a3c`.
La API actual impide aceptar dos acuerdos distintos que compartan material.
Por eso la barrera prueba dos docentes reservando el mismo acuerdo ya aceptado:
HTTP 200 y 409, exactamente dos reservas y un solo evento de reserva.

Se conserva el fallo provocado al escribir avisos, el rollback completo,
el reintento y la repetición de entrega sin duplicados. La respuesta tardía se
simula reteniendo el resultado en el cliente de prueba, sin cambiar el servidor;
no acredita pérdida real de red ni latencia de producción.

## Ejecución

Usar PostgreSQL local y una base exclusiva de pruebas, con `.env` propio:

```powershell
npm.cmd ci
node --env-file=.env --test --test-concurrency=1 tests/concurrencia-prestamos.test.mjs tests/incidencias-rollback.test.mjs tests/concurrencia-intercambios.test.mjs tests/seguridad-objetos.test.mjs
npm.cmd test
```

Cada prueba nueva crea y elimina únicamente su esquema aleatorio `aula_test_*`.
Las cuentas y los secretos de sesión son ficticios y se preparan en ese esquema.
Los triggers de fallo pertenecen solo al esquema temporal y se retiran antes del
reintento. Los mensajes P0001 de esas pruebas son fallos provocados deliberadamente.
No ejecutar los scripts históricos de preparación contra una base compartida.

Los verificadores de SP8 y SP10 dependen del respaldo privado que se distribuye
por separado, como explican las bitácoras correspondientes. No forman parte de
la ejecución automática de `npm test`.

La variante personal de 121 caracteres y los PDF de la plataforma son evidencias
individuales distintas; no se presume que un archivo local no publicado forme
parte de esta integración.

## Validación de esta integración

El 09/12/2026 se ejecutó la batería completa descubierta por `node --test
--test-concurrency=1`: 189 pruebas correctas, 0 fallos, 0 omitidas, en 134,98 s.
Entorno de esta comprobación: Linux, Node 24.22.3 y PostgreSQL 17.11 local,
base exclusiva `aula_integracion_test`; los esquemas de ensayo se eliminaron.
Las dependencias se instalaron desde el lockfile, sin modificarlo.
También se comprobaron sintaxis de los scripts y `git diff --check`.
No se repitió aquí la restauración de los respaldos privados de SP8/SP10;
sus resultados históricos se conservan en las bitácoras y no se confunden
con estas 189 pruebas. No se ha probado producción ni HTTPS.
