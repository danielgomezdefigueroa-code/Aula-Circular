# T20 — Entrega final del catálogo, documentos y licencias

Autor: Raisa Julia Ochoa Domínguez
Proyecto: Aula Circular
Área: Biblioteca y Documentación
Fecha: 10/12/2026

## Objetivo

Entregar un catálogo inventariado, reproducible y
documentado, con fuentes autorizadas, control de
versiones y comprobación de la integridad documental.

## Inventario

- 16 recursos.
- 17 ejemplares físicos.
- 7 anuncios del alumnado.
- 11 documentos.
- 16 versiones documentales.
- 16 archivos referenciados.
- 2 manuales de usuario.
- 58 filas en el inventario CSV.

## Entregables

- docs/T20_INVENTARIO.csv
- docs/T20_LICENCIAS.md
- docs/T20_GUIA_MANTENIMIENTO.md
- datos/catalogo-t20.json
- scripts/generar-inventario-t20.mjs
- scripts/preparar-catalogo-t20.mjs
- documentos/fuentes-t20/

## Regeneración

Base original: aula_circular_integracion.
Base auxiliar: aula_circular_t20_final.

La instalación auxiliar utiliza una copia independiente
del proyecto y del almacenamiento privado.

1. Preparar una base local auxiliar vacía.
2. Configurar el entorno de desarrollo auxiliar.
3. Ejecutar npm ci.
4. Ejecutar npm run migrar.
5. Crear el marcador .entorno-ensayo-t20.
6. Ejecutar:

   node --env-file=.env scripts/preparar-catalogo-t20.mjs restaurar

7. Repetir la restauración antes de crear usuarios.
8. Generar el inventario:

   node --env-file=.env scripts/generar-inventario-t20.mjs

9. Comparar el CSV obtenido con el inventario original.
10. Crear cuentas ficticias con npm run datos:demo.
11. Iniciar el servidor local.

La restauración se limita a la base auxiliar.
No ejecutar sobre la base habitual.

## Resultados de regeneración

- Primera restauración: correcta.
- Segunda restauración: correcta.
- Inventarios comparados: idénticos.
- Archivos recuperados: 16 de 16.
- Errores de tamaño o SHA-256: 0.
- Archivos sin referencia en el ensayo: 0.
- Arranque y consulta visual del catálogo: correctos.

Se conservan los estados editoriales, las versiones
históricas, vigentes y en borrador.

## Protección de datos

La semilla no incluye usuarios originales, contraseñas,
sesiones ni identificadores personales de propietarios.

Los propietarios del ensayo se asignan a cuentas
ficticias de demostración.

Se excluyen los cuatro archivos sin referencia
detectados en el almacenamiento habitual.

## Mantenimiento y permisos

Consultar T20_LICENCIAS.md y
T20_GUIA_MANTENIMIENTO.md.

## Revisión

Autora: Raisa Julia Ochoa Domínguez.

Regeneración y revisión visual realizadas por la autora.
La revisión independiente por otra pareja no está
acreditada.

Los resultados adicionales de circulación, acceso y
pruebas automatizadas se incorporan a la evidencia final.
