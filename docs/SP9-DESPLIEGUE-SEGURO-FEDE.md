# SP9 - Despliegue y configuración segura

Autores: Daniel Gómez de Figueroa y Federico Aguado.
Daniel preparó el ensayo inicial. Federico repitió la instalación y
comprobó recorridos, permisos, archivos y recuperación.

## Referencias

- Código candidato: c16e181b75eef16d745c9d5d9743e69032c88d38.
- Guía general: docs/pequenaGuia.md.
- Base del ensayo: aula_circular_despliegue_sp9_fede_01.
- Aplicación local: http://127.0.0.1:3106.
- Node 24.21.0, npm 11.19.0 y PostgreSQL 17.11.

## Instalación limpia

1. Crear carpeta y base nuevas; verificar el destino vacío.
2. Instalar desde package-lock.json con npm.cmd ci.
3. Configurar .env desde .env.example con credenciales propias.
4. Ajustar PORT y APP_ORIGIN al mismo puerto.
5. Ejecutar npm.cmd run preparar.
6. Ejecutar npm.cmd run migrar.
7. Cargar sql/001_laboratorio.sql con psql -v ON_ERROR_STOP=1.
8. Ejecutar npm.cmd run docente:local.
9. Arrancar con npm.cmd start.
10. Comprobar /api/salud y /api/csrf.

El docente local obtiene una contraseña aleatoria en .docente-local.json.
La semilla deja documentos en borrador: no garantiza descargas publicadas.
Para probar documentación se subió un PDF real por la ruta protegida.

## Resultados observados

- npm ci: 111 paquetes instalados; auditoría de esa ejecución sin vulnerabilidades.
- Trece migraciones aplicadas, de 002 a 014.
- Salud: listo y baseDatos=true; CSRF: HTTP 200.
- Alumno activo de segundo curso y Biblioteca consultable.
- Préstamo: solicitud 1, operación 1 prestada y reserva conservada.
- Cesión: operación 2 completada, reserva liberada y material retirado.
- Intercambio: operación 3 completada; materiales retirados y entregas cruzadas.
- Documento 6, versión 5 vigente, restringido a segundo curso.
- Descarga: 18239 bytes; tamaño y SHA-256 coincidentes con la base.
- SHA-256:
  b773287b54fbf350c732a9b0325bec86c2bab9e96bb7544afff371079c6f9ba5.
- Otro curso: HTTP 403 CURSO_NO_AUTORIZADO.
- Administrador sin docente: adjudicación rechazada con HTTP 403;
  solicitud pendiente, sin reserva ni operación nueva.
- URL directa del archivo privado: HTTP 404.
- Cookie: HttpOnly, SameSite=Lax y sin Secure en HTTP local.

## Incidencias y recuperación

La asignación de cesión no sirve para adjudicar un préstamo del centro:
se utilizó la ruta específica de préstamos.

La carga documental exige version=v1; enviar version=1 devolvió 400.
Se corrigió la entrada sin cambiar la validación del servidor.

Una configuración temporal sin SESSION_SECRET provocó un diagnóstico
explícito y salida 1. Con la configuración original, salud volvió a listo/true.

En PowerShell 5.1 no basta asignar una cadena vacía a la variable:
Node puede recargarla desde .env. Se utilizó una copia temporal sin esa línea,
eliminada después del ensayo, sin mostrar secretos.

## Límites

Los ID anteriores pertenecen a esta ejecución; una reproducción debe usar
los ID realmente creados. Se crearon cuentas y anuncios ficticios mediante
la aplicación. El administrador se preparó solo en la base de ensayo.

No se probó HTTPS, producción ni instalación por otra pareja.
No hubo cambios de código de aplicación propios de este ensayo.
Apoyo utilizado: instrucciones de Daniel y ChatGPT.
