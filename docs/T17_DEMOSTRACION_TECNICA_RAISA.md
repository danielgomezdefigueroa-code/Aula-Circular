# T17 – Demostrar un cambio técnico propio

**Responsable:** Raisa Julia Ochoa Domínguez  
**Subequipo:** Biblioteca y Documentos  
**Proyecto:** Aula Circular  
**Rama:** biblioteca-documentos  
**Fecha:** 02/12/2026

## 1. Identificación de la aportación

La aportación seleccionada consiste en el control de acceso a las versiones documentales según su vigencia y el rol del usuario autenticado.

**Commits de referencia:**

- `9f0d17c`: Gestión de versiones y descargas autorizadas.
- `daabcb3`: Pruebas y documentación de la corrección de vigencia documental.
- `0c5cf01`: Implementación del archivo documental, descarga vigente y gestión de versiones.

**Versión utilizada:** `0c5cf01ec2b8666109382663230866a99a986863`

**Archivos principales:**

- `src/documentos/rutas.mjs`
- `tests/correccionVigencia.test.mjs`
- `tests/cierreVersiones.test.mjs`
- `scripts/preparar-documentos-t17.mjs`

La implementación y las pruebas seleccionadas corresponden a mi aportación individual. Se apoyan en los mecanismos compartidos de autenticación, permisos y conexión a la base de datos del proyecto.

## 2. Problema y regla de negocio

El problema consiste en impedir que el alumnado pueda descargar versiones documentales antiguas mediante el acceso directo a una ruta del servidor.

La regla establece que el alumnado únicamente puede descargar versiones vigentes y publicadas de documentos generales o correspondientes a su curso confirmado. El docente puede consultar también las versiones históricas.

Esta comprobación se realiza en el servidor, independientemente de las opciones visibles en la interfaz.

## 3. Preparación de la demostración

Se ha adaptado el script de preparación de documentos de T16 para generar un único documento de ensayo destinado a T17, sin modificar los documentos anteriores.

| Dato | Valor |
|---|---|
| Documento | D10 T17 DEMO DAW1 |
| ID del documento | 10 |
| Curso | DAW1 |
| V1 | ID 13 |
| V2 | ID 14 |

Inicialmente, V1 se encuentra vigente y V2 en borrador. Posteriormente, se publica V2 como docente, dejando V1 como histórica.

## 4. Demostración técnica

| Caso | Entrada | Esperado | Observado |
|---|---|---|---|
| Permitido | Alumno DAW1 solicita V2 vigente | HTTP 200 | HTTP 200 |
| Rechazado | Alumno DAW1 solicita V1 histórica | HTTP 404 | HTTP 404 |
| Variante | Docente solicita V1 histórica | HTTP 200 | HTTP 200 |

En el caso permitido, la ruta de descarga vigente localiza dinámicamente V2 y redirige mediante HTTP 307 hacia la descarga autorizada.

En el caso rechazado, el servidor devuelve el error `VERSION_NO_DISPONIBLE` y no entrega el archivo.

## 5. Variante personal

Antes de realizar la variante, predije que la solicitud de V1 devolvería HTTP 200 si cambiaba el usuario alumno por un docente.

Se mantuvieron el documento, la versión y la ruta:

`/api/documentos/versiones/13/descargar`

El único elemento modificado fue el usuario autenticado. El resultado coincidió con la predicción, demostrando que el control de acceso depende de los permisos comprobados en el servidor.

## 6. Pruebas y comprobaciones

Se ejecutaron las pruebas automatizadas mediante:

`node --env-file=.env --test --test-concurrency=1 tests/correccionVigencia.test.mjs tests/cierreVersiones.test.mjs`

Resultado: 6 pruebas superadas y 0 fallidas.

Las comprobaciones manuales complementan las pruebas automatizadas mediante la inspección de las respuestas HTTP desde las herramientas de desarrollador del navegador.

## 7. Uso de IA y aprendizaje

Se ha utilizado IA como herramienta de apoyo para adaptar el script de T16, preparar las comprobaciones y analizar los resultados.

La adaptación consistió en limitar la generación de documentos a un único recurso del curso DAW1, actualizar las referencias a T17 y conservar la protección frente a duplicados.

Durante la preparación se detectó una incompatibilidad entre la ejecución de Node.js mediante entrada multilínea y Git Bash en Windows. Se corrigió utilizando los comandos `cp` y `sed`, verificando posteriormente la sintaxis y la ejecución del script.

Esta tarea me ha permitido reforzar la comprensión de la diferencia entre las restricciones de la interfaz y las comprobaciones de autorización realizadas por el servidor.

## 8. Revisión

Se ha realizado una comprobación individual mediante pruebas automatizadas y ejecución manual de los casos.

**Autora:** Raisa Julia Ochoa Domínguez.