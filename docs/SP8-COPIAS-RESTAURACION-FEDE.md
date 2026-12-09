# SP8 - Copias y restauración

Autores: Daniel Gómez de Figueroa y Federico Aguado.
Daniel preparó la copia y su inventario. Federico restauró y comprobó datos, archivos y permisos en un destino separado.

## Referencias

- Código del paquete: 98f856da584c00c452ec7faa8d245d3b0541c428.
- Verificador: scripts/verificar-restauracion-sp8.mjs.
- Base del ensayo: aula_circular_restauracion_sp8_fede_01.
- Aplicación local: http://127.0.0.1:3105.
- Entorno observado: Node 24.21.0, npm 11.19.0 y PostgreSQL 17.11.

## Dependencias privadas del ensayo

El verificador necesita el respaldo original entregado por Daniel:
manifiesto.json, inventario_archivos.json, dump y archivos privados.

Estos materiales no se publican en Git. La carpeta respaldo debe estar
junto a la carpeta raíz del proyecto, porque el verificador la resuelve
mediante ../../respaldo/ desde scripts/.

El script no genera el respaldo ni realiza por sí solo la restauración.

## Procedimiento

1. Crear una carpeta y una base nuevas.
2. Comprobar la identidad del destino y que está vacío.
3. Restaurar el dump con pg_restore --no-owner --no-acl
   --exit-on-error --single-transaction.
4. Copiar los archivos privados a almacen_privado/documentos.
5. Configurar .env desde la plantilla con credenciales propias.
6. Generar un secreto mediante npm.cmd run preparar.
7. Ejecutar el verificador antes de modificar los datos:

    node --env-file=.env scripts/verificar-restauracion-sp8.mjs

8. Crear los accesos locales una sola vez:

    node --env-file=.env scripts/verificar-restauracion-sp8.mjs --crear-accesos-locales

9. Arrancar y comprobar los recorridos HTTP con sesiones nuevas.

No ejecutar migraciones ni semilla sobre el dump restaurado.
No repetir --crear-accesos-locales si ya existe su archivo de credenciales.

## Resultados observados

- Restauración SQL finalizada sin errores.
- Operación 1 de préstamo en estado prestada.
- Una reserva activa.
- Versión documental 1 vigente y actual.
- Comparación inicial de conteos, migraciones y archivos coincidente.
- Descarga autorizada: 908 bytes.
- SHA-256 del PDF:
  e4b593406c56fd58478ace49a1b534714aa81a4c2e41cd4e61c4445bbdeb970a.
- Rechazo sin sesión: HTTP 401.
- Otro curso: mensaje CURSO_NO_AUTORIZADO; no se conservó captura del código HTTP.
- Tras reiniciar, verificación coincidente y descarga autorizada HTTP 200.

## Límites

Ensayo local. No acredita producción ni una reproducción por otra pareja.
Las credenciales generadas, .env, sesiones y dump se mantienen fuera de Git.
Apoyo utilizado: instrucciones de Daniel y ChatGPT.
