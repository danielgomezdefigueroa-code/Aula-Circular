import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const datos = JSON.parse(readFileSync(
  new URL('../datos/catalogo-t20.json', import.meta.url),
  'utf8'
));

test('T20: inventario completo', () => {
  assert.equal(datos.recurso.length, 16);
  assert.equal(datos.ejemplar.length, 17);
  assert.equal(datos.anuncio.length, 7);
  assert.equal(datos.documento.length, 11);
  assert.equal(datos.documento_version.length, 16);
  assert.equal(datos.archivo.length, 16);
});

test('T20: fuentes existentes e integridad SHA-256', () => {
  for (const a of datos.archivo) {
    const bytes = readFileSync(
      new URL('../' + a.fuente, import.meta.url)
    );

    assert.equal(bytes.length, Number(a.tamano_bytes));

    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      a.sha256
    );

    assert.equal(a.almacenamiento_privado, true);
  }
});

test('T20: referencias entre entidades', () => {
  const recursos = new Set(datos.recurso.map(r => r.id));
  const ejemplares = new Set(datos.ejemplar.map(e => e.id));
  const documentos = new Set(datos.documento.map(d => d.id));
  const archivos = new Set(datos.archivo.map(a => a.id));

  for (const e of datos.ejemplar) {
    assert.ok(recursos.has(e.recurso_id));
  }

  for (const a of datos.anuncio) {
    assert.ok(ejemplares.has(a.ejemplar_id));
  }

  for (const v of datos.documento_version) {
    assert.ok(documentos.has(v.documento_id));
    assert.ok(archivos.has(v.archivo_id));
  }
});

test('T20: una sola version vigente por documento', () => {
  for (const d of datos.documento) {
    const versiones = datos.documento_version.filter(
      v => v.documento_id === d.id
    );

    assert.ok(versiones.filter(v => v.actual).length <= 1);

    for (const v of versiones) {
      assert.equal(v.actual, v.estado_version === 'vigente');
    }

    if (d.estado_editorial === 'publicado') {
      assert.equal(versiones.filter(v => v.actual).length, 1);
    }
  }
});

test('T20: recursos digitales sin ejemplares fisicos', () => {
  for (const r of datos.recurso.filter(r => r.tipo !== 'fisico')) {
    assert.ok(!datos.ejemplar.some(e => e.recurso_id === r.id));
  }
});

test('T20: codigos de ejemplar unicos', () => {
  const codigos = datos.ejemplar.map(
    e => e.codigo.trim().toUpperCase()
  );

  assert.equal(new Set(codigos).size, codigos.length);
});

test('T20: semilla sin cuentas ni credenciales', () => {
  assert.deepEqual(Object.keys(datos).sort(), [
    'recurso', 'ejemplar', 'anuncio',
    'documento', 'documento_version', 'archivo'
  ].sort());

  for (const e of datos.ejemplar) {
    assert.ok(!('propietario_usuario_id' in e));
  }
});
