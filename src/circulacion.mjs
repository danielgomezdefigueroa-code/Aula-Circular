import { Router } from 'express';
const idValido = n => Number.isSafeInteger(n) && n > 0 && n <= 2147483647;
const fallo = (codigo,mensaje) => Object.assign(new Error(mensaje),{codigo});
export function rutasCirculacion(pool,sesion,activa) {
 const r=Router();
 const docente=[sesion,activa,(req,res,next)=>req.usuario.roles.includes('docente')?next():res.status(403).json({error:'PERMISO_DOCENTE_NECESARIO'})];
 const ruta=f=>async(req,res,next)=>{try{await f(req,res);}catch(e){if(e.codigo)return res.status(e.codigo).json({error:e.message});next(e);}};
 r.get('/gestion/cola',...docente,ruta(async(req,res)=>{
  const q=req.query,p=Number(q.pagina??1),l=Number(q.limite??20);
  if(Object.keys(q).some(k=>!['pagina','limite','accion','modalidad','curso','estado','vencido'].includes(k))||!idValido(p)||p>100000||!idValido(l)||l>20||q.accion!==undefined&&!['revisar','asignar','entregar','devolver'].includes(q.accion)||q.modalidad!==undefined&&!['cesion','prestamo','intercambio'].includes(q.modalidad)||q.curso!==undefined&&!idValido(Number(q.curso))||q.estado!==undefined&&!['pendiente','propuesta','reservada','prestada'].includes(q.estado)||q.vencido!==undefined&&!['si','no'].includes(q.vencido))throw fallo(422,'FILTROS_INVALIDOS');
  // One row per operation; aggregate items before pagination and counting.
  const consulta=`WITH cola AS (
   SELECT 'anuncio'::text AS fuente,'revisar' AS accion,a.id,a.version,a.modalidad,a.estado_revision AS estado,a.creada_en AS fecha,NULL::timestamptz AS vencimiento,
    jsonb_build_array(jsonb_build_object('ejemplar',e.id,'titulo',r.titulo,'curso',r.curso_id)) AS materiales,
    'Anuncio pendiente, ficha completa y propietario activo' AS condicion
   FROM anuncio a JOIN ejemplar e ON e.id=a.ejemplar_id JOIN recurso r ON r.id=e.recurso_id WHERE a.estado_revision='pendiente'
   UNION ALL
   SELECT 'solicitud','asignar',s.id,NULL::integer,COALESCE(a.modalidad,'prestamo'),s.estado,s.creada_en,NULL::timestamptz,
    jsonb_build_array(jsonb_build_object('ejemplar',e.id,'titulo',r.titulo,'curso',r.curso_id,'destinatario',s.solicitante_id,'origen',e.propietario_usuario_id)),
    'Ejemplar disponible y participantes activos; la solicitud no reserva'
   FROM solicitud s JOIN ejemplar e ON e.id=s.ejemplar_id JOIN recurso r ON r.id=e.recurso_id LEFT JOIN anuncio a ON a.ejemplar_id=e.id WHERE s.estado='pendiente'
   UNION ALL
   SELECT 'operacion',CASE WHEN o.estado='propuesta' THEN 'asignar' WHEN o.estado='reservada' THEN 'entregar' ELSE 'devolver' END,
    o.id,NULL::integer AS version,o.tipo,o.estado,o.creada_en,o.vencimiento,
    jsonb_agg(jsonb_build_object('ejemplar',e.id,'titulo',r.titulo,'curso',r.curso_id,'origen',i.origen_usuario_id,'destinatario',i.destino_usuario_id) ORDER BY e.id),
    CASE WHEN o.estado='propuesta' THEN 'Dos aceptaciones vigentes y ambos ejemplares disponibles' WHEN o.estado='reservada' THEN 'Reserva vigente y participantes activos' ELSE 'Préstamo entregado; conservación apta y sin incidencia pendiente' END
   FROM operacion o JOIN operacion_item i ON i.operacion_id=o.id JOIN ejemplar e ON e.id=i.ejemplar_id JOIN recurso r ON r.id=e.recurso_id
   WHERE o.estado IN ('propuesta','reservada','prestada') GROUP BY o.id
  ) SELECT * FROM cola WHERE ($1::text IS NULL OR accion=$1) AND ($2::text IS NULL OR modalidad=$2)
   AND ($3::integer IS NULL OR EXISTS(SELECT 1 FROM jsonb_array_elements(materiales) m WHERE (m->>'curso')::integer=$3))
   AND ($4::text IS NULL OR estado=$4) AND ($5::text IS NULL OR (vencimiento IS NOT NULL AND vencimiento<now())=($5='si'))`;
  const valores=[q.accion??null,q.modalidad??null,q.curso?Number(q.curso):null,q.estado??null,q.vencido??null];
  // A single statement gives total and page from the same snapshot, including empty pages.
  const resultado=await pool.query(`WITH filtrada AS (${consulta}) SELECT (SELECT count(*)::integer FROM filtrada) AS total,
   COALESCE((SELECT jsonb_agg(x) FROM (SELECT * FROM filtrada ORDER BY accion,fecha,id,fuente LIMIT $6 OFFSET $7) x),'[]'::jsonb) AS datos`,[...valores,l,(p-1)*l]);
  for(const x of resultado.rows[0].datos){
   const faltan=[];
   const fichas=(await pool.query(`SELECT e.id,e.estado_servicio,e.conservacion,r.edicion,c.activo AS curso_activo,
    a.estado_revision,a.modalidad,u.estado AS propietario_estado,ra.operacion_id AS reserva
    FROM ejemplar e JOIN recurso r ON r.id=e.recurso_id LEFT JOIN curso c ON c.id=r.curso_id
    LEFT JOIN anuncio a ON a.ejemplar_id=e.id LEFT JOIN usuario u ON u.id=e.propietario_usuario_id
    LEFT JOIN reserva_activa ra ON ra.ejemplar_id=e.id WHERE e.id=ANY($1::integer[])`,[x.materiales.map(m=>m.ejemplar)])).rows;
   for(const f of fichas){
    const m=x.materiales.find(m=>m.ejemplar===f.id);m.conservacion=f.conservacion;m.edicion=f.edicion;
    if(['revisar','asignar'].includes(x.accion)&&f.estado_servicio!=='habilitado')faltan.push(`Ejemplar ${f.id} retirado`);
    if(x.accion==='revisar'&&(!f.curso_activo||!f.conservacion.trim()||!f.edicion.trim()))faltan.push('Ficha o curso incompleto');
    if(x.accion==='asignar'&&(f.reserva||f.estado_revision&&f.estado_revision!=='publicado'))faltan.push(`Ejemplar ${f.id} ocupado o sin publicar`);
   }
   const participantes=x.materiales.flatMap(m=>[m.origen,m.destinatario]).filter(Boolean);
   if(x.accion==='revisar'){
    if(fichas.some(f=>f.propietario_estado!=='activo'))faltan.push('Propietario inactivo');
   }else if(participantes.length&&(await pool.query("SELECT 1 FROM usuario WHERE id=ANY($1::integer[]) AND estado<>'activo'",[participantes])).rowCount)faltan.push('Participante inactivo');
   if(x.estado==='propuesta'){
    const aceptaciones=(await pool.query('SELECT usuario_id FROM aceptacion_intercambio WHERE operacion_id=$1',[x.id])).rows;
    if(!x.materiales.every(m=>aceptaciones.some(a=>a.usuario_id===m.origen)))faltan.push('Falta la aceptación de un propietario');
   }
   if(x.modalidad==='prestamo' && (await pool.query('SELECT 1 FROM incidencia WHERE operacion_id=$1 AND resuelta_en IS NULL',[x.id])).rowCount) faltan.push('Incidencia pendiente de resolución');
   x.faltan=[...new Set(faltan)];x.habilitada=!faltan.length;
  }
  res.json({...resultado.rows[0],pagina:p,limite:l});
 }));
 return r;
}
