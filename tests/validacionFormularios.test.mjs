/* Pruebas de la validación de los formularios de acceso y registro (tarea 4.8.1).
 * Se prueba la regla que se corrigió en el commit 414996f: el acceso exige un
 * correo con formato de correo antes de enviar la petición.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarAcceso, validarRegistro } from '../public/mjs/validacion-formularios.mjs';

const CLAVE = 'una frase de prueba larga';

test('acceso: un correo válido y la contraseña no dan errores', () => {
  assert.deepEqual(validarAcceso({ correo: 'alumno@centro.es', contrasena: CLAVE }), []);
});

test('acceso: el correo vacío se rechaza en su propio campo', () => {
  const errores = validarAcceso({ correo: '   ', contrasena: CLAVE });
  assert.deepEqual(errores, [{ id: 'acc-correo', texto: 'Escribe tu correo.' }]);
});

test('acceso: los correos sin formato válido se rechazan', () => {
  for (const correo of ['abc', 'alumno@', '@centro.es', 'alumno@centro', 'alu mno@centro.es', 'a@@centro.es']) {
    const errores = validarAcceso({ correo, contrasena: CLAVE });
    assert.deepEqual(
      errores,
      [{ id: 'acc-correo', texto: 'El correo no tiene un formato válido.' }],
      `Debería rechazar ${JSON.stringify(correo)}`
    );
  }
});

test('acceso: se aceptan los espacios alrededor de un correo válido', () => {
  assert.deepEqual(validarAcceso({ correo: '  alumno@centro.es  ', contrasena: CLAVE }), []);
});

test('acceso: sin contraseña falta el segundo campo', () => {
  const errores = validarAcceso({ correo: 'alumno@centro.es', contrasena: '' });
  assert.deepEqual(errores, [{ id: 'acc-contrasena', texto: 'Escribe tu contraseña.' }]);
});

test('acceso: los mensajes no repiten lo que se escribió', () => {
  const errores = validarAcceso({ correo: 'abc', contrasena: 'secreto-corto' });
  const textos = errores.map((error) => error.texto).join(' ');
  assert.ok(!textos.includes('abc'));
  assert.ok(!textos.includes('secreto-corto'));
});

test('registro: el traslado conserva sus reglas', () => {
  const base = { alias: 'alumno01', correo: 'alumno@centro.es', curso: '3' };

  assert.deepEqual(validarRegistro({ ...base, contrasena: 'a'.repeat(15) }), []);
  assert.deepEqual(validarRegistro({ ...base, alias: ' ', contrasena: CLAVE }), [{ id: 'reg-alias', texto: 'Escribe un alias.' }]);
  assert.deepEqual(validarRegistro({ ...base, curso: '', contrasena: CLAVE }), [{ id: 'reg-curso', texto: 'Elige el curso que solicitas.' }]);
  assert.deepEqual(validarRegistro({ ...base, correo: 'alumno@centro', contrasena: CLAVE }), [{ id: 'reg-correo', texto: 'El correo no tiene un formato válido.' }]);
  assert.deepEqual(validarRegistro({ ...base, contrasena: 'a'.repeat(14) }), [{ id: 'reg-contrasena', texto: 'La contraseña debe tener al menos 15 caracteres.' }]);
  assert.deepEqual(validarRegistro({ ...base, contrasena: 'a'.repeat(129) }), [{ id: 'reg-contrasena', texto: 'La contraseña admite 128 caracteres como máximo.' }]);
});
