cat > docs/T19_DEFENSA_APORTACION_RAISA.md <<'EOF'
# T19 - Defender una aportación y resolver una variante

**Responsable:** Raisa Julia Ochoa Domínguez
**Subequipo:** Biblioteca y Documentos
**Proyecto:** Aula Circular
**Rama:** biblioteca-documentos
**Fecha:** 09/12/2026
**Versión de partida:** 9cb85d5

## 1. Identificación de la aportación

La aportación seleccionada corresponde a la gestión de versiones
documentales y al control de acceso según el rol, el curso confirmado
del usuario y la vigencia del documento.

Commits de referencia:

- daabcb3: Corrección y pruebas de vigencia documental (T15).
- 0c5cf01: Archivo documental y gestión de versiones (T16).
- c726195: Demostración del control de acceso (T17).

Archivos principales:

- src/documentos/rutas.mjs
- tests/cierreVersiones.test.mjs
- tests/defensaAportacion.test.mjs
- scripts/preparar-documentos-t19.mjs

La aportación corresponde a mi trabajo individual dentro del
subequipo de Biblioteca y Documentos. Utiliza los mecanismos
compartidos de autenticación, permisos y conexión a PostgreSQL
desarrollados dentro del proyecto.

## 2. Defensa de una decisión técnica

La autorización de las descargas se comprueba en el servidor,
independientemente de las opciones visibles en la interfaz.

El cliente realiza la petición HTTP. El servidor comprueba la
sesión, los permisos, el curso y la vigencia documental utilizando
la información almacenada en PostgreSQL.

Esta decisión evita que un alumno pueda acceder a documentos
restringidos introduciendo directamente una URL.

Como limitación, el control de acceso no puede impedir que un
usuario conserve una copia local de un archivo descargado
legítimamente antes de que este deje de estar vigente.

## 3. Preparación del entorno

Se ha utilizado un esquema temporal de PostgreSQL, una instancia
independiente del servidor y tres cuentas ficticias:

- Docente autorizado.
- Alumno del curso DAW1.
- Alumno del curso DAW2.

El documento de ensayo contiene una V1 vigente y una V2 en borrador.

Para la demostración manual se ha creado el documento:

- Título: D10 T19 DEMO DAW1.
- Documento ID: 11.
- Curso: DAW1.
- V1: ID 15.
- V2: ID 16.

## 4. Variante y predicción

Se cambia el usuario autenticado de DAW1 a DAW2, manteniendo
el documento y la versión solicitada.

La predicción es que el alumno de DAW2 no podrá descargar
el documento ni publicar una nueva versión.

Posteriormente, el docente publica V2. Se predice que V1
pasará a histórica, V2 será vigente y las restricciones por
curso permanecerán intactas.

## 5. Resultados de la prueba automatizada

| Prueba | Entrada | Esperado | Observado |
|---|---|---|---|
| P1 | Alumno DAW1 descarga V1 | 200 | 200 |
| P2 | Alumno DAW1 descarga borrador | 404 | 404 |
| P3 | Alumno DAW2 descarga V1 | 403 | 403 |
| P4 | Alumno DAW2 publica V2 | 403 | 403 |
| P5 | Docente publica V2 | 200 | 200 |
| P6 | Alumno DAW1 descarga V1 histórica | 404 | 404 |
| P7 | Alumno DAW1 descarga V2 | 200 | 200 |
| P8 | Alumno DAW2 descarga V2 | 403 | 403 |
| P9 | Docente recupera V1 histórica | 200 | 200 |

Resultado: nueve comprobaciones superadas, una prueba de
integración aprobada y cero fallos.

También se ha comprobado la integridad de los archivos mediante
SHA-256, la conservación del histórico y las cabeceras de
caché privada.

El esquema temporal se ha eliminado al finalizar la ejecución.

## 6. Recursos y ayuda utilizada

Se han utilizado el código del repositorio, las pruebas anteriores,
Git Bash, Node.js, PostgreSQL, las herramientas de desarrollador
del navegador y asistencia mediante IA.

La IA ha servido de apoyo para adaptar los scripts, preparar
las comprobaciones y analizar los resultados.

Durante la preparación manual se detectó un error ECONNREFUSED
porque el servidor local no estaba iniciado. Se resolvió
iniciando el servidor y verificando su respuesta en el puerto 3000.

No ha sido necesario modificar el código de producción.

## 7. Autoevaluación y continuidad

La ejecución ha permitido comprobar la relación entre los permisos
del usuario, las peticiones HTTP y el estado de las versiones
almacenadas en PostgreSQL.

Como siguiente práctica, se propone ampliar las comprobaciones
a nuevos escenarios de autorización y mantener las pruebas
automatizadas como protección frente a futuras regresiones.

Autora: Raisa Julia Ochoa Domínguez.

Revisión: autoevaluación mediante pruebas automatizadas y
comprobaciones manuales con asistencia de IA.

Revisión externa por acompañante: pendiente.
EOF