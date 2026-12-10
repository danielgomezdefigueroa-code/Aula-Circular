import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

const codigo = readFileSync(
  new URL('../scripts/migrar.mjs', import.meta.url),
  'utf8'
);

const inicio = codigo.indexOf('const normalizarSQL');
const fin = codigo.indexOf('const pool = new pg.Pool');

assert.ok(inicio >= 0 && fin > inicio);

const { calcularHash, hashCompatible, normalizarSQL } =
  runInNewContext(
    codigo.slice(inicio, fin) +
    '\n({ calcularHash, hashCompatible, normalizarSQL })',
    { createHash }
  );

const lf = 'CREATE TABLE ejemplo (\n id integer\n);\n';
const crlf = lf.replace(/\n/g, '\r\n');

test('Migraciones: acepta una huella original LF', () => {
  assert.ok(hashCompatible(crlf, calcularHash(lf)));
});

test('Migraciones: acepta una huella original CRLF', () => {
  assert.ok(hashCompatible(lf, calcularHash(crlf)));
});

test('Migraciones: normaliza nuevas huellas', () => {
  assert.equal(
    calcularHash(normalizarSQL(lf)),
    calcularHash(normalizarSQL(crlf))
  );
});

test('Migraciones: rechaza cambios reales del SQL', () => {
  const alterado = lf.replace('integer', 'text');

  assert.equal(
    hashCompatible(alterado, calcularHash(lf)),
    false
  );
});
