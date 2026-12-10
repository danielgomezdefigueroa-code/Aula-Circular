import pg from 'pg';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { validarArchivo } from '../src/documentos/archivos.mjs';

const modo = process.argv[2];
const bd = process.env.PGDATABASE;
const principal = 'aula_circular_integracion';
const ensayo = 'aula_circular_t20_final';
const destino = 'datos/catalogo-t20.json';
const almacen = 'almacen_privado/documentos';

if (
  process.env.NODE_ENV !== 'development' ||
  !['127.0.0.1', 'localhost'].includes(process.env.PGHOST) ||
  process.env.PGUSER !== 'aula_app' ||
  !(
    (modo === 'exportar' && bd === principal) ||
    (modo === 'restaurar' && bd === ensayo)
  )
) {
  throw Error('Entorno o modo no autorizado');
}

const hash = b =>
  createHash('sha256').update(b).digest('hex');

const pool = new pg.Pool({ max: 1 });
const c = await pool.connect();

const consultas = {
  recurso: `SELECT id, origen, tipo, titulo, descripcion,
    curso_id, asignatura, edicion, isbn, categoria_id
    FROM recurso ORDER BY id`,

  ejemplar: `SELECT id, recurso_id, codigo,
    conservacion, estado_servicio
    FROM ejemplar ORDER BY id`,

  anuncio: `SELECT id, ejemplar_id, modalidad,
    estado_revision, version
    FROM anuncio ORDER BY id`,

  documento: `SELECT id, codigo, titulo, procedencia,
    curso_id, estado_editorial
    FROM documento ORDER BY id`,

  documento_version: `SELECT id, documento_id,
    numero_version, fecha::text, archivo_id,
    actual, estado_version
    FROM documento_version ORDER BY id`,

  archivo: `SELECT id, nombre, tipo_mime, ruta,
    almacenamiento_privado, tamano_bytes,
    formato, paginas, ancho, alto, sha256
    FROM archivo ORDER BY id`
};

try {
  const actual = await c.query(
    'SELECT current_database() AS bd'
  );

  if (actual.rows[0].bd !== bd) {
    throw Error('Base de datos inesperada');
  }

  if (modo === 'exportar') {
    await c.query(
      'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'
    );

    const datos = {};

    for (const [tabla, sql] of Object.entries(consultas)) {
      datos[tabla] = (await c.query(sql)).rows;
    }

    const fuentes = new Map();

    for (const carpeta of [
      'documentos', 'documentos/fuentes-t20'
    ]) {
      for (const nombre of await fs.readdir(carpeta)) {
        if (!/^(DOC-|RD-|D10-|D11-|D12-).*\.pdf$/i
          .test(nombre)) continue;

        const ruta = carpeta + '/' + nombre;
        fuentes.set(hash(await fs.readFile(ruta)), ruta);
      }
    }

    for (const a of datos.archivo) {
      if (!a.almacenamiento_privado ||
          !/^[0-9a-f-]{36}\.pdf$/.test(a.ruta)) {
        throw Error('Archivo fuera del conjunto autorizado');
      }

      const bytes = await fs.readFile(
        almacen + '/' + a.ruta
      );

      if (hash(bytes) !== a.sha256 ||
          bytes.length !== Number(a.tamano_bytes)) {
        throw Error('Archivo alterado: ' + a.id);
      }

      a.fuente = fuentes.get(a.sha256);

      if (!a.fuente) {
        throw Error('Falta fuente para archivo ' + a.id);
      }
    }

    await c.query('COMMIT');
    await fs.mkdir('datos', { recursive: true });

    await fs.writeFile(
      destino,
      JSON.stringify(datos, null, 2) + '\n'
    );

    console.log('Semilla exportada:', destino);

    console.table(Object.fromEntries(
      Object.entries(datos).map(
        ([k, v]) => [k, v.length]
      )
    ));
  }

  if (modo === 'restaurar') {
    await fs.access('.entorno-ensayo-t20');

    const datos = JSON.parse(
      await fs.readFile(destino, 'utf8')
    );

    // Validar todas las fuentes antes de escribir.
    for (const a of datos.archivo) {
      if (!/^documentos\/(fuentes-t20\/)?[A-Za-z0-9_-]+\.pdf$/
        .test(a.fuente)) {
        throw Error('Fuente no autorizada');
      }

      if (!/^[0-9a-f-]{36}\.pdf$/.test(a.ruta)) {
        throw Error('Ruta privada no autorizada');
      }

      const bytes = await fs.readFile(a.fuente);

      if (hash(bytes) !== a.sha256 ||
          bytes.length !== Number(a.tamano_bytes)) {
        throw Error('Huella incorrecta: ' + a.fuente);
      }

      await validarArchivo({
        buffer: bytes,
        originalname: a.fuente,
        size: bytes.length
      });
    }

    await c.query('BEGIN');

    const control = await c.query(`
      SELECT
        (SELECT COUNT(*) FROM usuario)::int AS usuarios,
        (SELECT COUNT(*) FROM operacion)::int AS operaciones
    `);

    if (control.rows[0].usuarios ||
        control.rows[0].operaciones) {
      throw Error('La base auxiliar debe estar sin usuarios ni operaciones');
    }

    // Solo se ejecuta en la instalación auxiliar.
    await c.query(`
      TRUNCATE recurso, documento, archivo
      RESTART IDENTITY CASCADE
    `);

    await fs.mkdir(almacen, { recursive: true });

    for (const a of datos.archivo) {
      const bytes = await fs.readFile(a.fuente);
      const ruta = almacen + '/' + a.ruta;

      try {
        await fs.writeFile(ruta, bytes, { flag: 'wx' });
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;

        if (hash(await fs.readFile(ruta)) !== a.sha256) {
          throw Error('Archivo de ensayo incompatible');
        }
      }
    }

    for (const tabla of [
      'recurso', 'ejemplar', 'anuncio',
      'documento', 'archivo', 'documento_version'
    ]) {
      for (const fila of datos[tabla]) {
        const { fuente, ...registro } = fila;
        const columnas = Object.keys(registro);

        await c.query(
          `INSERT INTO ${tabla}
           (${columnas.join(',')})
           OVERRIDING SYSTEM VALUE
           VALUES (${columnas.map(
             (_, i) => '$' + (i + 1)
           ).join(',')})`,
          Object.values(registro)
        );
      }

      await c.query(`
        SELECT setval(
          pg_get_serial_sequence('${tabla}', 'id'),
          COALESCE(MAX(id), 1),
          COUNT(*) > 0
        ) FROM ${tabla}
      `);
    }

    await c.query('COMMIT');
    console.log('Catalogo T20 restaurado correctamente');
  }

} catch (e) {
  await c.query('ROLLBACK').catch(() => {});
  console.error(e.message);
  process.exitCode = 1;
} finally {
  c.release();
  await pool.end();
}
