# Integración de servidor y datos: Daniel y Fede

Fecha: 9 de diciembre de 2026. Base: `b4089af60a70821a59e9b412dea73ec4c27231ba` de `integracion`.

## Procedencia y alcance

Se conserva la integración anterior de Fede y se adaptan estas aportaciones de Daniel
(autor Git `danabro02`). Las ramas originales y sus evidencias permanecen intactas.
La adaptación, resolución de solapamientos y comprobaciones se realizan con Codex,
a petición de Federico. No se atribuye una revisión humana a Daniel.

| Origen | Incorporación en la versión conjunta |
| --- | --- |
| `7661dd9d5c3dfd78ac9650105a5ed75722002297` | Administración separada: cuentas, roles, cursos, categorías y auditoría; preparación de admin local y moderación docente. |
| `fcec02887e6aa77cd910fb4424c91d6373f6d1c8` | Solicitud y confirmación de cambio de curso con operaciones abiertas intactas; perfil y vista docente. |
| `f7983bc8372b0ce1f912209eff17481f3ace6d29` | Historial personal/docente, filtros y paginación; fecha de lectura del aviso integrada en la ruta existente. |
| `62df80ed0c69e7df089ed05374e8193790ce8a5a` | Consulta de cola docente con filtros y una fila por operación; adaptación a los servicios actuales. |

No se sustituyen los servicios transaccionales vigentes de préstamos ni intercambios
por los del ensayo aislado de circulación. Se conserva `aceptacion_intercambio`, las
versiones de anuncios y las rutas `/api/gestion/prestamos/...`. Las escrituras del
ensayo que suponían `operacion.version`, una tabla de aceptaciones distinta o una
resolución genérica de incidencias no se importan. La cola utiliza las acciones ya
existentes: préstamos desde sus tarjetas; cesiones/intercambios desde sus pantallas.
La moderación se presenta en el panel docente. La consulta de historial docente
está disponible por API; la pantalla de historial añadido corresponde al usuario.

## Solapamientos resueltos

- La migración antigua `007_administracion.sql` no se aplica: `007` ya corresponde
  a intercambios y `categoria` ya existe con ámbito y referencias de recursos.
- `015_cambios_curso.sql` añade solicitudes y un aviso por confirmación.
- `016_administracion.sql` amplía la categoría existente con código y una clave
  interna estable para las altas predeterminadas; conserva ID, ámbito y recursos.
  Así, renombrar una categoría no rompe el alta de anuncios del alumnado.
  Su ámbito no puede cambiarse desde la edición administrativa.
- `017_historial_avisos.sql` añade `leido_en` e índices. Se mantiene `leido:boolean`
  y una única ruta de lectura. Una lectura nueva actualiza ambos en transacción.
  Los avisos antiguos ya leídos no reciben una fecha histórica inventada.
- No se modifica ningún archivo de migración ya publicado (`002` a `014`).
- Cambiar curso no incrementa `auth_version`: la sesión conserva identidad y el
  middleware relee su curso desde PostgreSQL. Suspender/restablecer sí revoca la
  sesión; retirar un rol se refleja en la siguiente petición.
- El administrador no hereda permiso docente ni activa cuentas pendientes.
  La última cuenta administradora activa está protegida frente a cambios concurrentes.

## Preparación o actualización local

Con `.env` local configurado para la base elegida y el servidor detenido:

```powershell
npm.cmd ci
npm.cmd run migrar
npm.cmd start
```

En una base nueva, seguir también la carga de demo de la guía. No recargar la semilla
sobre una base con operaciones para comprobar continuidad. Para crear un admin de
ensayo, exclusivamente con `NODE_ENV=development` y PostgreSQL local:

```powershell
npm.cmd run admin:local
```

Las credenciales nuevas se guardan en `.admin-local.json`, excluido de Git; no se
imprimen ni se incluyen en capturas. Repetir el procedimiento no cambia una cuenta
existente. El registro público sigue creando alumnado pendiente.

### Copias de SP8 y SP10

Los documentos de esas prácticas describen las versiones que se ensayaron entonces.
Sus verificadores comparan de forma estricta la copia con su manifiesto. Para usar
una copia histórica con esta aplicación: restaurar en destino separado, ejecutar el
verificador **antes de migrar**, conservar ese resultado y después ejecutar
`npm.cmd run migrar` antes de arrancar la aplicación actual. El manifiesto antiguo
no se usa como referencia exacta del esquema después de actualizarlo.

## Pruebas reproducibles

Desde la raíz, con PostgreSQL local y permiso para crear esquemas temporales:

```powershell
node --env-file=.env --test --test-concurrency=1 tests/administracion.test.mjs tests/cambiosCurso.test.mjs tests/historial-avisos.test.mjs tests/actualizacion-daniel.test.mjs
npm.cmd test
```

Las pruebas nuevas crean datos ficticios y eliminan sus esquemas y PDFs temporales.
No se guardan contraseñas de usuarios reales, resultados locales ni capturas en el
repositorio. El SQL de contraste está en `tests/datos/historial-control.sql`.

Se comprueban HTTP y PostgreSQL, incluida la conservación de reservas e historial,
403 de admin sin docente, revocación, protección del último administrador, rollback
si falla la auditoría o el aviso, lectura concurrente idempotente y filtros de cola.
La actualización se prueba desde el esquema anterior con un préstamo abierto y una
reserva, y se repite el ejecutor de migraciones para comprobar que no aplica nada
por segunda vez.

Entorno automatizado: Linux, Node 24.22.3 y PostgreSQL 17.11, base desechable local.
No se ha actualizado la base de ningún integrante ni se ha desplegado en producción.
No se acredita prueba visual manual de las pantallas ni revisión humana independiente.

Resultado observado: suite completa con **207 pruebas aprobadas, 0 fallos,
0 omitidas**, en 148,50 segundos. Los casos focalizados iniciales y la prueba de
actualización aprobaron 18 pruebas. Se verificó también la sintaxis de los módulos
cliente nuevos y `git diff --check`. Tras acotar los ID administrativos al rango de
PostgreSQL se repitió la suite administrativa, incluida la entrada fuera de rango.
