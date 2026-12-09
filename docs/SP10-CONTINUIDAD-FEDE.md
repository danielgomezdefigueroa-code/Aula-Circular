# SP10 - Reinstalación y continuidad

Autores: Daniel Gómez de Figueroa y Federico Aguado.
Daniel preparó el paquete e inventario. Federico instaló, restauró,
verificó continuidad y ejecutó las pruebas de permisos y recuperación.

## Versiones y archivos

- Código candidato: c16e181b75eef16d745c9d5d9743e69032c88d38.
- Respaldo del 24/11/2026, creado desde:
  98f856da584c00c452ec7faa8d245d3b0541c428.
- Auxiliar: scripts/verificar-restauracion-sp10.mjs.
- Base: aula_circular_continuidad_fede_20261209.
- Aplicación: http://127.0.0.1:3107.
- Node 24.21.0, npm 11.19.0 y PostgreSQL 17.11.

El auxiliar es un añadido al paquete, no parte del commit candidato original.

## Dependencias privadas

El ensayo requiere el paquete de respaldo entregado por Daniel.
Su carpeta respaldo debe estar junto a la carpeta raíz del proyecto.
Contiene manifiesto.json, inventario_archivos.json, dump y archivos privados.

El verificador no genera estos materiales. No deben confundirse con
una instalación nueva mediante migraciones y semilla.

## Procedimiento reproducible

1. Extraer el paquete sin alterar proyecto y respaldo.
2. Contrastar las rutas, tamaños y SHA-256 con inventario-paquete.csv.
3. Instalar con npm.cmd ci.
4. Crear una base nueva y verificar que está vacía.
5. Restaurar con pg_restore --no-owner --no-acl
   --exit-on-error --single-transaction.
6. Copiar los PDF a almacen_privado/documentos.
7. Preparar .env propio y generar un secreto nuevo.
8. Antes de alterar cuentas o devolver el préstamo, ejecutar:

    node --env-file=.env scripts/verificar-restauracion-sp10.mjs

9. Generar accesos una sola vez:

    node --env-file=.env scripts/verificar-restauracion-sp10.mjs --crear-accesos-locales

10. Arrancar, consultar el préstamo y descargar su documento.
11. Devolver el préstamo con docente y comprobar historial y reservas.
12. Ejecutar rechazos con pendiente, otro curso y administrador sin docente.
13. Ensayar variable obligatoria ausente y recuperar configuración.
14. Reiniciar Node, iniciar sesión nueva y repetir consulta y descarga.

No ejecutar migraciones ni semilla sobre la restauración.
Tras la devolución y creación de actores, cambian legítimamente los datos:
no exigir otra vez igualdad con todos los conteos del manifiesto inicial.

## Resultados observados

- Inventario del paquete: 182 archivos comprobados, cero diferencias.
- Destino vacío antes de restaurar; 23 tablas públicas después.
- Comparación inicial completa del verificador coincidente.
- Operación 1 inicialmente prestada, una reserva y versión 1 vigente.
- Devolución docente: HTTP 200; operación completada y reserva liberada.
- Se conservaron adjudicación y entrega anteriores, añadiéndose devolución.
- Cuenta pendiente: HTTP 403 CUENTA_PENDIENTE.
- Otro curso: CURSO_NO_AUTORIZADO; la captura no muestra el código HTTP.
- Usuario 5 con solo admin: HTTP 403 PERMISO_INSUFICIENTE.
- Tras el rechazo admin: operación y tres eventos conservados, sin reserva.
- Falta de SESSION_SECRET: diagnóstico claro y salida 1.
- Recuperación: salud listo y baseDatos=true.
- Tras reinicio: operación completada, tres eventos y versión vigente.
- Descarga antes y después: 908 bytes y misma huella SHA-256:
  e4b593406c56fd58478ace49a1b534714aa81a4c2e41cd4e61c4445bbdeb970a.

Inicio registrado: 09/12/2026 11:44:04.
Cierre: 12:17:49. Intervalo observado: 33 minutos y 45 segundos.

## Inventario y límites de entrega

El inventario original identifica el paquete original, incluido el Word.
Si se modifica su contenido, debe generarse otro inventario para el paquete
actualizado; no presentar el inventario antiguo como huella de esta rama.

La instalación por otra pareja no se realizó.
No se probó producción, HTTPS ni ampliación de 500 horas.
La aceptación e integración final corresponde al equipo y al Team Leader.
Apoyo utilizado: procedimiento de Daniel y ChatGPT.

No publicar .env, accesos, sesiones, dump ni almacén privado.
