# T20 — Guía de mantenimiento del catálogo

Proyecto: Aula Circular
Responsable: Raisa Julia Ochoa Domínguez

## Alta de recursos

1. Acceder con una cuenta docente autorizada.
2. Abrir Biblioteca y seleccionar la creación de recursos.
3. Indicar título, categoría, tipo, curso y edición.
4. Si el recurso es físico, registrar un ejemplar con
   código único y estado de conservación.
5. Comprobar la ficha y su disponibilidad.

Los recursos digitales y enlaces no tienen ejemplares
físicos ni admiten préstamos de unidades.

## Actualización de documentos

1. Acceder como docente a Documentación.
2. Localizar el documento existente.
3. Añadir una nueva versión con el archivo autorizado.
4. Comprobar el borrador antes de publicarlo.
5. Publicar la nueva versión.
6. Verificar que la versión anterior queda como histórica.
7. Acceder como alumno y descargar la versión vigente.
8. Comprobar que otro curso no puede descargarla,
   salvo que el documento sea general.

Nunca se sustituye directamente un archivo histórico.

## Desactivación de categorías

1. Acceder con una cuenta de administrador.
2. Abrir la gestión de categorías.
3. Seleccionar la categoría correspondiente.
4. Desactivarla si las reglas del sistema lo permiten.
5. Comprobar que no admite nuevas altas y que los
   registros existentes conservan sus referencias.

No se eliminan categorías utilizadas por el historial.

## Retirada de ejemplares

1. Acceder con una cuenta docente.
2. Localizar el ejemplar por su código.
3. Comprobar si existen préstamos, reservas o incidencias.
4. Resolver las operaciones pendientes según su estado.
5. Retirar el ejemplar mediante la gestión de inventario.
6. Comprobar que deja de estar disponible.
7. Verificar la conservación del historial asociado.

No se eliminan directamente ejemplares con historial.

## Inventario e integridad

Ejecutar desde la raíz del proyecto:

node --env-file=.env scripts/generar-inventario-t20.mjs

El script genera el inventario CSV y contrasta el tamaño
y SHA-256 de los archivos con PostgreSQL.

Los archivos sin referencia se revisan de manera
independiente. No se eliminan automáticamente.

## Mantenimiento de las fuentes

- Conservar los PDF originales autorizados.
- Registrar el origen y permiso de cada nuevo material.
- No incorporar documentos personales ni credenciales.
- Mantener los archivos protegidos fuera de public.
- Regenerar el inventario después de modificar el catálogo.
- Realizar las pruebas en una base auxiliar de ensayo.

## Revisión

La revisión debe comprobar un alta de ejemplo, su
consulta y la recuperación posterior del estado de demo.

El resultado, autor, revisor e incidencias observadas
se registrarán en la evidencia de la tarea.
