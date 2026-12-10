import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { once } from 'node:events';
import pg from 'pg';
import { PDFDocument } from 'pdf-lib';
import { crearAplicacion } from '../src/app.mjs';
import { crearHash } from '../src/claves.mjs';
import { eliminarArchivoPrivado } from '../src/documentos/archivos.mjs';

const ORIGEN = 'http://127.0.0.1:3000';
const huella = bytes => createHash('sha256').update(bytes).digest('hex');
async function pdf(texto) {
  const doc = await PDFDocument.create();
  doc.addPage([500, 300]).drawText(texto, { x: 30, y: 220, size: 18 });
  return Buffer.from(await doc.save());
}

test('T19 - Defensa de una aportacion y resolucion de variante', async () => {
  const esquema = 'aula_t19_' + randomBytes(8).toString('hex');
  const admin = new pg.Pool({ max: 1 });
  let pool, servidor, almacen, creado = false;
  try {
    await admin.query(`CREATE SCHEMA "${esquema}"`);
    creado = true;
    pool = new pg.Pool({ max: 5, options: `-c search_path=${esquema}` });
    const carpeta = new URL('../sql/migraciones/', import.meta.url);
    for (const nombre of (await readdir(carpeta)).filter(n => n.endsWith('.sql')).sort()) {
      await pool.query(await readFile(new URL(nombre, carpeta), 'utf8'));
    }
    const clave = 'Frase segura para pruebas T19 2026';
    const hash = await crearHash(clave);
    for (const [alias, rol, curso] of [['docente','docente',1], ['alumno','alumno',1], ['otro','alumno',2]]) {
      const r = await pool.query(`INSERT INTO usuario(alias,correo,hash,curso_solicitado_id,curso_confirmado_id,estado)
        VALUES ($1,$2,$3,$4,$4,'activo') RETURNING id`, [alias, `${alias}@example.invalid`, hash, curso]);
      await pool.query('INSERT INTO usuario_rol(usuario_id,rol) VALUES ($1,$2)', [r.rows[0].id, rol]);
    }
    const aplicacion = await crearAplicacion(pool, { origen: ORIGEN, secreto: randomBytes(32).toString('hex'), esquema, limitar: false });
    almacen = aplicacion.almacen;
    servidor = aplicacion.app.listen(0, '127.0.0.1');
    await once(servidor, 'listening');
    const base = `http://127.0.0.1:${servidor.address().port}`;
    async function pedir(sesion, ruta, opciones = {}) {
      const r = await fetch(base + ruta, { ...opciones, headers: { Cookie: sesion.cookie ?? '', ...opciones.headers } });
      const cookie = r.headers.getSetCookie()[0];
      if (cookie) sesion.cookie = cookie.split(';')[0];
      const bytes = Buffer.from(await r.arrayBuffer());
      const datos = r.headers.get('content-type')?.includes('application/json') ? JSON.parse(bytes.toString()) : bytes;
      if (datos?.token) sesion.token = datos.token;
      return { status: r.status, datos, bytes, headers: r.headers, url: r.url };
    }
    async function acceder(alias) {
      const s = {};
      await pedir(s, '/api/csrf');
      const r = await pedir(s, '/api/acceso', { method: 'POST', headers: { Origin: ORIGEN, 'Content-Type': 'application/json', 'X-CSRF-Token': s.token }, body: JSON.stringify({ correo: `${alias}@example.invalid`, clave }) });
      assert.equal(r.status, 200, JSON.stringify(r.datos));
      return s;
    }
    function escribir(s, ruta, method, body) {
      return pedir(s, ruta, { method, headers: { Origin: ORIGEN, 'X-CSRF-Token': s.token }, ...(body ? { body } : {}) });
    }
    function estado(r, esperado) { assert.equal(r.status, esperado, JSON.stringify(r.datos)); }
    function cache(r) {
      assert.match(r.headers.get('cache-control') ?? '', /\bprivate\b/i);
      assert.match(r.headers.get('cache-control') ?? '', /\bno-store\b/i);
    }
    function descarga(r, esperado, etiqueta) {
      estado(r, 200); cache(r);
      assert.match(r.headers.get('content-type') ?? '', /application\/pdf/i);
      assert.equal(huella(r.bytes), huella(esperado));
      assert.deepEqual(r.bytes, esperado);
      console.log(`${etiqueta}: HTTP 200 | SHA-256 ${huella(r.bytes)} | ${r.headers.get('cache-control')}`);
    }
    function rechazo(r, codigo, etiqueta) {
      estado(r, codigo);
      assert.doesNotMatch(r.headers.get('content-type') ?? '', /application\/pdf/i);
      assert.notEqual(r.bytes.subarray(0, 5).toString(), '%PDF-');
      console.log(`${etiqueta}: HTTP ${r.status} | sin PDF`);
    }
    const docente = await acceder('docente');
    const alumno = await acceder('alumno');
    const otro = await acceder('otro');
    const v1 = await pdf('T19 - D10 DAW1 - V1');
    const v2 = await pdf('T19 - D10 DAW1 - V2');
    assert.notEqual(huella(v1), huella(v2));
    async function alta(titulo, curso, bytes) {
      const f = new FormData();
      f.set('titulo', titulo); f.set('version', 'v1');
      if (curso !== null) f.set('cursoId', String(curso));
      f.set('archivo', new Blob([bytes], { type: 'application/pdf' }), `${titulo.split(' ')[0]}-v1.pdf`);
      const r = await escribir(docente, '/api/documentos', 'POST', f);
      estado(r, 201);
      const id = r.datos.datos.documentoId;
      estado(await escribir(docente, `/api/documentos/${id}/publicar`, 'PATCH'), 200);
      return id;
    }
    async function versiones(id) {
      return (await pool.query(`SELECT v.id, v.documento_id, v.numero_version, v.actual, v.estado_version,
        a.id AS archivo_id, a.ruta, a.sha256,
        to_jsonb(v) - 'actual' - 'estado_version' AS metadatos_version,
        to_jsonb(a) AS metadatos_archivo
        FROM documento_version v JOIN archivo a ON a.id=v.archivo_id
        WHERE v.documento_id=$1 ORDER BY v.numero_version`, [id])).rows;
    }
    const d10 = await alta('D10 T19 DAW1', 1, v1);

    const f = new FormData();
    f.set('archivo', new Blob([v2], {
      type: 'application/pdf'
    }), 'D10-T19-v2.pdf');

    estado(await escribir(
      docente,
      `/api/documentos/${d10}/versiones`,
      'POST',
      f
    ), 201);

    const antes = await versiones(d10);
    const [a, b] = antes;

    assert.deepEqual(
      antes.map(v => [v.numero_version, v.estado_version, v.actual]),
      [[1, 'vigente', true], [2, 'borrador', false]]
    );

    const rutaV = id =>
      `/api/documentos/versiones/${id}/descargar`;

    const publicar =
      `/api/documentos/${d10}/versiones/${b.id}/publicar`;

    console.log('\n========================================');
    console.log('T19 - DEFENSA DE UNA APORTACION');
    console.log('Documento:', d10);
    console.log('Esquema temporal:', esquema);
    console.log('========================================');

    console.log('\n--- ESTADO INICIAL ---');

    console.table(antes.map(v => ({
      id: v.id,
      version: v.numero_version,
      estado: v.estado_version,
      actual: v.actual
    })));

    console.log('\n--- CASO ORIGINAL ---');

    descarga(
      await pedir(alumno, rutaV(a.id)),
      v1,
      'P1 - Alumno DAW1 descarga V1'
    );

    rechazo(
      await pedir(alumno, rutaV(b.id)),
      404,
      'P2 - Alumno DAW1 no descarga borrador'
    );

    console.log('\n--- VARIANTE: CAMBIO DE CURSO ---');
    console.log('Prediccion: DAW2 no accede al documento DAW1.');

    rechazo(
      await pedir(otro, rutaV(a.id)),
      403,
      'P3 - Alumno DAW2 no descarga V1'
    );

    rechazo(
      await escribir(otro, publicar, 'PATCH'),
      403,
      'P4 - Alumno DAW2 no publica V2'
    );

    assert.deepEqual(await versiones(d10), antes);

    console.log('\n--- CAMBIO DE ESTADO ---');
    console.log('Prediccion: V2 vigente y V1 historica.');

    estado(await escribir(
      docente,
      publicar,
      'PATCH'
    ), 200);

    console.log('P5 - Docente publica V2: HTTP 200');

    const despues = await versiones(d10);

    assert.deepEqual(
      despues.map(v => [v.numero_version, v.estado_version, v.actual]),
      [[1, 'historica', false], [2, 'vigente', true]]
    );

    console.table(despues.map(v => ({
      id: v.id,
      version: v.numero_version,
      estado: v.estado_version,
      actual: v.actual
    })));

    console.log('\n--- COMPROBACION DE LA VARIANTE ---');

    rechazo(
      await pedir(alumno, rutaV(a.id)),
      404,
      'P6 - Alumno DAW1 no descarga V1 historica'
    );

    descarga(
      await pedir(alumno, rutaV(b.id)),
      v2,
      'P7 - Alumno DAW1 descarga V2'
    );

    rechazo(
      await pedir(otro, rutaV(b.id)),
      403,
      'P8 - Alumno DAW2 sigue sin acceso'
    );

    descarga(
      await pedir(docente, rutaV(a.id)),
      v1,
      'P9 - Docente recupera V1 historica'
    );

    const historial = await pedir(
      docente,
      `/api/documentos/${d10}/versiones`
    );

    estado(historial, 200);
    assert.equal(historial.datos.datos.versiones.length, 2);

    assert.equal(despues.filter(v => v.actual).length, 1);

    console.log('\n========================================');
    console.log('T19: 9 comprobaciones superadas.');
    console.log('Predicciones verificadas.');
    console.log('Permisos por curso conservados.');
    console.log('Historico documental conservado.');
    console.log('========================================');

  } finally {
    try {
      if (servidor) await new Promise((ok, fallo) => {
        servidor.close(e => e ? fallo(e) : ok());
        servidor.closeAllConnections();
      });

      almacen?.stopExpiringSessions?.();

      if (pool) {
        try {
          const r = await pool.query(
            'SELECT ruta FROM archivo WHERE almacenamiento_privado=true'
          );

          for (const { ruta } of r.rows) {
            await eliminarArchivoPrivado(ruta);
          }
        } finally {
          await pool.end();
        }
      }
    } finally {
      try {
        if (creado) {
          await admin.query(`DROP SCHEMA "${esquema}" CASCADE`);
        }
      } finally {
        await admin.end();
      }
    }

    console.log('T19: esquema temporal eliminado.');
  }
});
