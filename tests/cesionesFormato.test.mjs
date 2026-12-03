import test from 'node:test';
import assert from 'node:assert/strict';
import { textoOperacion } from '../public/mjs/cesiones-formato.mjs';

test('textoOperacion muestra los alias de las dos partes', () => {
  const texto = textoOperacion({
    id: 1,
    titulo: 'Fundamentos de programación',
    estado: 'reservada',
    origen_usuario_id: 9,
    destino_usuario_id: 4,
    origen_alias: 'A09',
    destino_alias: 'Alumno Demo'
  });
  assert.equal(
    texto,
    'Operación #1 · Fundamentos de programación · Reservada · cede: A09 · recibe: Alumno Demo'
  );
});

test('sin alias conserva Centro y el identificador como respaldo', () => {
  assert.equal(
    textoOperacion({
      id: 2,
      titulo: 'Manual',
      estado: 'completada',
      origen_usuario_id: null,
      destino_usuario_id: 4
    }),
    'Operación #2 · Manual · Entregada · cede: Centro · recibe: destinatario #4'
  );
});

test('incluye la fecha de entrega cuando existe', () => {
  assert.match(
    textoOperacion({ id: 3, titulo: 'X', estado: 'completada', entregada_en: '2026-12-03T09:00:00Z' }),
    / · entrega: /
  );
});
