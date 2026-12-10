import pg from 'pg';
import {
  readFile,
  readdir,
  writeFile
} from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

if (
  process.env.NODE_ENV !== 'development' ||
  !['127.0.0.1', 'localhost'].includes(process.env.PGHOST) ||
  !['aula_circular_integracion', 'aula_circular_t20_final']
    .includes(process.env.PGDATABASE)
) {
  throw new Error('Utiliza una base local autorizada de Aula Circular.');
}

const pool = new pg.Pool({ max: 1 });
const raiz = process.cwd();
const almacen = 'almacen_privado/documentos';
const filas = [];
const referenciados = new Set();

let correctos = 0;
let errores = 0;

const columnas = [
  'area', 'id', 'codigo', 'titulo', 'origen',
  'tipo', 'curso', 'categoria', 'edicion',
  'version', 'estado', 'estado_documento',
  'ejemplares', 'ruta', 'bytes', 'sha256',
  'fuente', 'integridad', 'recurso_id', 'archivo_id', 'version_id', 'modalidad', 'descripcion'
];

const csv = valor => {
  let texto = String(valor ?? '');

  if (/^[=+\-@\t\r]/.test(texto)) {
    texto = "'" + texto;
  }

  return '"' + texto.replace(/"/g, '""') + '"';
};

async function comprobarArchivo(ruta) {
  const bytes = await readFile(path.join(raiz, ruta));

  return {
    bytes: bytes.length,
    sha256: createHash('sha256')
      .update(bytes)
      .digest('hex')
  };
}

try {
  const fuentes = new Map();

  for (const nombre of await readdir('documentos')) {
    if (!/^(DOC-|RD-).*\.pdf$/i.test(nombre)) continue;

    const ruta = 'documentos/' + nombre;
    const datos = await comprobarArchivo(ruta);

    fuentes.set(datos.sha256, ruta);
  }

  for (const nombre of await readdir("documentos/fuentes-t20")) {
    if (!nombre.endsWith(".pdf")) continue;
    const ruta = "documentos/fuentes-t20/" + nombre;
    const datos = await comprobarArchivo(ruta);
    fuentes.set(datos.sha256, ruta);
  }

  const recursos = await pool.query(`
    SELECT r.id, r.titulo, r.origen, r.tipo, r.descripcion,
           r.edicion, cat.nombre AS categoria,
           COALESCE(c.codigo, 'General') AS curso,
           COUNT(e.id)::int AS ejemplares
    FROM recurso r
    JOIN categoria cat ON cat.id = r.categoria_id
    LEFT JOIN curso c ON c.id = r.curso_id
    LEFT JOIN ejemplar e ON e.recurso_id = r.id
    GROUP BY r.id, cat.nombre, c.codigo
    ORDER BY r.id
  `);

  for (const r of recursos.rows) {
    filas.push({
      ...r,
      area: r.origen === 'alumno'
        ? 'Libros' : 'Biblioteca',
      integridad: 'NO_APLICA'
    });
  }

  const ejemplares = await pool.query(`
    SELECT e.id, e.recurso_id, e.codigo, r.titulo, r.origen,
           r.tipo, e.estado_servicio AS estado,
           COALESCE(c.codigo, 'General') AS curso,
           a.id AS anuncio_id, a.modalidad,
           a.estado_revision, a.version
    FROM ejemplar e
    JOIN recurso r ON r.id = e.recurso_id
    LEFT JOIN curso c ON c.id = r.curso_id
    LEFT JOIN anuncio a ON a.ejemplar_id = e.id
    ORDER BY e.id
  `);

  for (const e of ejemplares.rows) {
    filas.push({
      ...e,
      area: 'Ejemplares',
      integridad: 'NO_APLICA'
    });

    if (e.anuncio_id !== null) {
      filas.push({
        ...e,
        id: e.anuncio_id,
        area: 'Anuncios',
        tipo: e.modalidad,
        estado: e.estado_revision,
        integridad: 'NO_APLICA'
      });
    }
  }

  const documentos = await pool.query(`
    SELECT d.id, d.codigo, d.titulo,
           d.procedencia AS origen,
           d.estado_editorial AS estado_documento,
           COALESCE(c.codigo, 'General') AS curso,
           v.id AS version_id, v.numero_version AS version,
           v.estado_version AS estado,
           a.id AS archivo_id,
           a.ruta, a.formato AS tipo,
           a.tamano_bytes, a.sha256,
           a.almacenamiento_privado
    FROM documento d
    LEFT JOIN curso c ON c.id = d.curso_id
    LEFT JOIN documento_version v
      ON v.documento_id = d.id
    LEFT JOIN archivo a ON a.id = v.archivo_id
    ORDER BY d.id, v.numero_version
  `);

  for (const d of documentos.rows) {
    const fila = {
      ...d,
      area: 'Documentacion',
      integridad: 'SIN_ARCHIVO'
    };

    if (d.archivo_id !== null) {
      try {
        if (
          !d.almacenamiento_privado ||
          !/^[a-zA-Z0-9._-]+$/.test(d.ruta) ||
          ['.', '..'].includes(d.ruta)
        ) {
          throw new Error('Ruta privada no valida');
        }

        referenciados.add(d.ruta);

        fila.ruta = almacen + '/' + d.ruta;

        const datos = await comprobarArchivo(fila.ruta);

        fila.bytes = datos.bytes;
        fila.sha256 = datos.sha256;
        fila.fuente = fuentes.get(datos.sha256) ?? '';

        const valido =
          Number(d.tamano_bytes) === datos.bytes &&
          d.sha256 === datos.sha256;

        fila.integridad = valido
          ? 'OK' : 'NO_COINCIDE';

        if (valido) correctos++;
        else errores++;

      } catch {
        fila.integridad = 'ERROR_ARCHIVO';
        errores++;
      }
    } else {
      errores++;
    }

    filas.push(fila);
  }

  for (const nombre of await readdir('public/manuales')) {
    if (!nombre.endsWith('.pdf')) continue;

    const ruta = 'public/manuales/' + nombre;
    const datos = await comprobarArchivo(ruta);

    filas.push({
      area: 'Manuales',
      titulo: nombre,
      tipo: 'PDF',
      curso: 'General',
      ruta,
      fuente: ruta,
      ...datos,
      integridad: 'CALCULADA'
    });
  }

  const privados = await readdir(almacen);

  const sinReferencia = privados.filter(
    nombre => !referenciados.has(nombre)
  );

  console.table(
    filas.reduce((resumen, fila) => {
      resumen[fila.area] =
        (resumen[fila.area] ?? 0) + 1;
      return resumen;
    }, {})
  );

  console.log('Base:', process.env.PGDATABASE);
  console.log('Archivos verificados:', correctos);
  console.log('Errores de integridad:', errores);
  console.log('Archivos sin referencia:', sinReferencia.length);

  const salida = process.argv[2] ??
    '../AulaCircular-T20-inventario-preliminar.csv';

  const contenido = [
    columnas.map(csv).join(';'),
    ...filas.map(f =>
      columnas.map(c => csv(f[c])).join(';')
    )
  ].join('\r\n');

  await writeFile(salida, '\uFEFF' + contenido + '\r\n');

  console.log('Inventario generado:', salida);

  if (errores) process.exitCode = 1;

} finally {
  await pool.end();
}
