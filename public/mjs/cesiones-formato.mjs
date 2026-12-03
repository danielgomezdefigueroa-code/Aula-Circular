/* Formato de las operaciones de cesión. Sin DOM para poder probarlo en Node. */
const ESTADOS = { reservada: 'Reservada', completada: 'Entregada', cancelada: 'Cancelada' };

function participante(alias, id, rol) {
  if (alias) return alias;
  if (id) return `${rol} #${id}`;
  return 'Centro';
}

export function textoOperacion(o = {}) {
  const partes = [
    `Operación #${o.id}`,
    o.titulo,
    ESTADOS[o.estado] ?? o.estado,
    'cede: ' + participante(o.origen_alias, o.origen_usuario_id, 'origen'),
    'recibe: ' + participante(o.destino_alias, o.destino_usuario_id, 'destinatario')
  ];
  if (o.entregada_en) partes.push('entrega: ' + new Date(o.entregada_en).toLocaleString('es-ES'));
  return partes.join(' · ');
}
