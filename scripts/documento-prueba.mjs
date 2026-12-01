// Crea documentos PDF ficticios publicados para probar el listado y la
// descarga de Documentación. Solo base local de desarrollo.
// Reejecutable: omite los documentos que ya existen.
import pg from 'pg';
import { randomUUID, createHash } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { PDFDocument, StandardFonts } from 'pdf-lib';

if (process.env.NODE_ENV !== 'development' ||
    !['127.0.0.1', 'localhost'].includes(process.env.PGHOST) ||
    !String(process.env.PGDATABASE ?? '').startsWith('aula_circular')) {
  throw new Error('Usa exclusivamente una base local de desarrollo de Aula Circular');
}

const documentos = [
  { codigo: 'DOC-TEST', titulo: 'Documento de prueba', descripcion: 'PDF ficticio para comprobar el listado y la descarga de Documentacion.' },
  { codigo: 'DOC-TEST-2', titulo: 'Acta de prueba', descripcion: 'Segundo PDF ficticio de prueba del area de Documentacion.' },
  { codigo: 'DOC-TEST-3', titulo: 'Circular de prueba', descripcion: 'Tercer PDF ficticio de prueba del area de Documentacion.' }
];

const carpeta = fileURLToPath(
  new URL('../almacen_privado/documentos/', import.meta.url)
);
const pool = new pg.Pool({ connectionTimeoutMillis: 3000 });
const cliente = await pool.connect();
let nombreInterno = null;
try {
  await mkdir(carpeta, { recursive: true, mode: 0o700 });
  for (const documento of documentos) {
    nombreInterno = null;
    await cliente.query('BEGIN');
    const existe = await cliente.query(
      'SELECT 1 FROM documento WHERE codigo = $1',
      [documento.codigo]
    );
    if (existe.rowCount) {
      await cliente.query('ROLLBACK');
      console.log(`${documento.codigo} ya existe; no se ha cambiado nada.`);
      continue;
    }
    // PDF mínimo generado en memoria: no depende de archivos del repositorio.
    const pdf = await PDFDocument.create();
    const fuente = await pdf.embedFont(StandardFonts.Helvetica);
    const pagina = pdf.addPage([595, 842]);
    pagina.drawText(documento.titulo, { x: 60, y: 760, size: 24, font: fuente });
    pagina.drawText(documento.descripcion, {
      x: 60, y: 730, size: 12, font: fuente, maxWidth: 475
    });
    const contenido = Buffer.from(await pdf.save());
    const sha256 = createHash('sha256').update(contenido).digest('hex');

    const nombre = randomUUID() + '.pdf';
    nombreInterno = nombre;
    await writeFile(path.join(carpeta, nombre), contenido, {
      flag: 'wx',
      mode: 0o600
    });

    // Mismas columnas y restricciones que rellena POST /api/documentos.
    const archivo = await cliente.query(
      `INSERT INTO archivo
         (nombre, tipo_mime, ruta, almacenamiento_privado,
          tamano_bytes, formato, paginas, sha256)
       VALUES ($1, 'application/pdf', $2, true, $3, 'PDF', 1, $4)
       RETURNING id`,
      [documento.titulo + '.pdf', nombre, contenido.length, sha256]
    );
    const registro = await cliente.query(
      `INSERT INTO documento
         (codigo, titulo, propietario, procedencia, curso_id, estado_editorial)
       VALUES ($1, $2, 'Centro educativo', 'Centro', NULL, 'publicado')
       RETURNING id`,
      [documento.codigo, documento.titulo]
    );
    const version = await cliente.query(
      `INSERT INTO documento_version
         (documento_id, numero_version, fecha, archivo_id, actual, estado_version)
       VALUES ($1, 1, CURRENT_DATE, $2, true, 'vigente')
       RETURNING id`,
      [registro.rows[0].id, archivo.rows[0].id]
    );
    await cliente.query('COMMIT');
    nombreInterno = null;
    console.log(`${documento.codigo} publicado (versión ${version.rows[0].id}).`);
  }
} catch (error) {
  await cliente.query('ROLLBACK').catch(() => {});
  // Solo se borra el archivo de la transacción fallida, no los ya confirmados.
  if (nombreInterno) await unlink(path.join(carpeta, nombreInterno)).catch(() => {});
  throw error;
} finally {
  cliente.release();
  await pool.end();
}
