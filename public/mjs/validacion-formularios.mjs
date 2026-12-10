/* Validación de los formularios de acceso y registro.
 * Vive aparte de login.mjs para poder probarse con `node --test`:
 * login.mjs importa shell.mjs y ese módulo necesita el navegador (document,
 * location) nada más cargarse, así que en Node no se puede importar.
 * Estas funciones no tocan el DOM: reciben los valores ya leídos.
 * Ayudan al usuario; quien decide de verdad es el servidor.
 */
const CORREO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const longitud = (texto) => [...texto].length;   // caracteres Unicode, no unidades UTF-16

export function validarAcceso({ correo = '', contrasena = '' } = {}) {
  const e = [];
  const textoCorreo = String(correo).trim();

  if (!textoCorreo) {
    e.push({ id: 'acc-correo', texto: 'Escribe tu correo.' });
  } else if (!CORREO.test(textoCorreo)) {
    e.push({ id: 'acc-correo', texto: 'El correo no tiene un formato válido.' });
  }

  if (!contrasena) {
    e.push({ id: 'acc-contrasena', texto: 'Escribe tu contraseña.' });
  }

  return e;
}

export function validarRegistro({ alias = '', correo = '', curso = '', contrasena = '' } = {}) {
  const e = [];

  if (!String(alias).trim()) e.push({ id: 'reg-alias', texto: 'Escribe un alias.' });

  const textoCorreo = String(correo).trim();
  if (!textoCorreo) e.push({ id: 'reg-correo', texto: 'Escribe tu correo.' });
  else if (!CORREO.test(textoCorreo)) e.push({ id: 'reg-correo', texto: 'El correo no tiene un formato válido.' });

  if (!curso) e.push({ id: 'reg-curso', texto: 'Elige el curso que solicitas.' });

  if (!contrasena) e.push({ id: 'reg-contrasena', texto: 'Escribe una contraseña.' });
  else if (longitud(contrasena) < 15) e.push({ id: 'reg-contrasena', texto: 'La contraseña debe tener al menos 15 caracteres.' });
  else if (longitud(contrasena) > 128) e.push({ id: 'reg-contrasena', texto: 'La contraseña admite 128 caracteres como máximo.' });

  return e;
}
