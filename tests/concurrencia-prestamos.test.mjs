// Recupera los casos de ef86be5 con el contrato actual de integracion.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile,readdir } from 'node:fs/promises';
import { once } from 'node:events';
import pg from 'pg';
import { crearAplicacion } from '../src/app.mjs';
import { crearHash } from '../src/claves.mjs';

test('SP3 Fede: adjudicación concurrente y rollback de préstamos',async t => {
  const esquema='aula_test_'+randomBytes(8).toString('hex');
  const admin=new pg.Pool({max:1,connectionTimeoutMillis:3000});
  let pool,servidor,almacen;
  try {
    await admin.query(`CREATE SCHEMA ${esquema}`);
    pool=new pg.Pool({max:8,options:`-c search_path=${esquema}`,application_name:esquema,connectionTimeoutMillis:3000});
    const dir=new URL('../sql/migraciones/',import.meta.url);
    for (const n of (await readdir(dir)).filter(x=>x.endsWith('.sql')).sort()) await pool.query(await readFile(new URL(n,dir),'utf8'));
    const clave=randomBytes(24).toString('hex'),hash=await crearHash(clave),ids={},sesiones={};
    for (const [nombre,rol,estado] of [['doc','docente','activo'],['alumno','alumno','activo'],['doc2','docente','activo'],['alumno2','alumno','activo']]) {
      ids[nombre]=(await pool.query(`INSERT INTO usuario(alias,correo,hash,curso_solicitado_id,estado)
        VALUES($1,$2,$3,1,$4) RETURNING id`,[nombre,nombre+'@example.invalid',hash,estado])).rows[0].id;
      await pool.query('INSERT INTO usuario_rol VALUES($1,$2)',[ids[nombre],rol]);
    }
    const resultado=await crearAplicacion(pool,{origen:'http://127.0.0.1:3000',secreto:randomBytes(32).toString('hex'),esquema,limitar:false});
    almacen=resultado.almacen;servidor=resultado.app.listen(0,'127.0.0.1');await once(servidor,'listening');
    const base='http://127.0.0.1:'+servidor.address().port;
    async function pedir(s,ruta,body,csrf=true) {
      const r=await fetch(base+ruta,{method:body===undefined?'GET':'POST',headers:{Cookie:s.cookie??'',
        Origin:'http://127.0.0.1:3000','Content-Type':'application/json',...(csrf&&s.token?{'X-CSRF-Token':s.token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
      if(r.headers.getSetCookie().length)s.cookie=r.headers.getSetCookie()[0].split(';')[0];
      const b=await r.json();if(b.token)s.token=b.token;return {codigo:r.status,cuerpo:b};
    }
    for(const nombre of Object.keys(ids)) {
      const s={};await pedir(s,'/api/csrf');assert.equal((await pedir(s,'/api/acceso',{correo:nombre+'@example.invalid',clave})).codigo,200);sesiones[nombre]=s;
    }

    let numero=0;
    async function prepararSolicitudes() {
      const recurso=(await pool.query(`INSERT INTO recurso(origen,tipo,titulo,asignatura,edicion) VALUES('centro','fisico',$1,'General','2026') RETURNING id`,['Préstamo concurrente '+(++numero)])).rows[0].id;
      const ejemplar=(await pool.query(`INSERT INTO ejemplar(recurso_id,codigo,conservacion) VALUES($1,$2,'Bueno') RETURNING id`,[recurso,'CONC-'+numero])).rows[0].id;
      const solicitudes=[];
      for(const nombre of ['alumno','alumno2']) {
        const r=await pedir(sesiones[nombre],'/api/prestamos/solicitudes',{ejemplarId:ejemplar});
        assert.equal(r.codigo,201,JSON.stringify(r.cuerpo));solicitudes.push(r.cuerpo.datos.id);
      }
      return {ejemplar,solicitudes};
    }
    const datos={motivo:'Adjudicación de ensayo',vencimiento:new Date(Date.now()+7*86400000).toISOString()};
    const adjudicar=(s,id)=>pedir(s,`/api/gestion/prestamos/solicitudes/${id}/adjudicar`,datos);
    async function foto() {
      const resultado={};
      for(const tabla of ['solicitud','operacion','operacion_item','reserva_activa','evento_operacion','aviso'])
        resultado[tabla]=(await pool.query(`SELECT to_jsonb(t) AS fila FROM ${tabla} t ORDER BY to_jsonb(t)::text`)).rows;
      return resultado;
    }
    await t.test('Dos docentes esperan el mismo ejemplar; solo uno adjudica',async()=>{
      const x=await prepararSolicitudes();
      const bloqueo=await pool.connect();let pendientes;
      try {
        await bloqueo.query('BEGIN');
        await bloqueo.query('SELECT id FROM ejemplar WHERE id=$1 FOR UPDATE',[x.ejemplar]);
        pendientes=Promise.allSettled([
          adjudicar(sesiones.doc,x.solicitudes[0]),
          adjudicar(sesiones.doc2,x.solicitudes[1])
        ]);
        let esperando=0;const limite=Date.now()+2000;
        while(Date.now()<limite) {
          esperando=(await admin.query(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE application_name=$1 AND state='active' AND wait_event_type='Lock' AND query ILIKE '%ejemplar%' AND query ILIKE '%FOR UPDATE%'`,[esquema])).rows[0].n;
          if(esperando===2)break;
          await new Promise(r=>setTimeout(r,20));
        }
        assert.equal(esperando,2,'Deben observarse las dos peticiones bloqueadas');
      } finally {
        await bloqueo.query('ROLLBACK').catch(()=>{});bloqueo.release();
        if(pendientes)await pendientes;
      }
      const resultados=await pendientes;
      for(const r of resultados)assert.equal(r.status,'fulfilled',String(r.reason));
      assert.deepEqual(resultados.map(r=>r.value.codigo).sort(),[201,409]);
      const reservas=(await pool.query('SELECT * FROM reserva_activa WHERE ejemplar_id=$1',[x.ejemplar])).rows;
      assert.equal(reservas.length,1);
      const op=(await pool.query('SELECT * FROM operacion WHERE id=$1',[reservas[0].operacion_id])).rows[0];
      assert.equal(op.tipo,'prestamo');assert.equal(op.estado,'reservada');
      assert.equal((await pool.query('SELECT * FROM operacion')).rowCount,1);
      assert.equal((await pool.query('SELECT * FROM operacion_item')).rowCount,1);
      assert.equal((await pool.query("SELECT * FROM solicitud WHERE ejemplar_id=$1 AND estado='adjudicada'",[x.ejemplar])).rowCount,1);
      assert.equal((await pool.query("SELECT * FROM evento_operacion WHERE accion='adjudicar_prestamo'")).rowCount,1);
      t.diagnostic('Barrera SQL: dos docentes bloqueados; HTTP 201/409, una operación, un item y una reserva.');
    });
    await t.test('Fallo al escribir el aviso revierte adjudicación y permite reintentar',async()=>{
      const x=await prepararSolicitudes();const antes=await foto();
      await pool.query(`CREATE FUNCTION fallar_aviso_prestamo() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Fallo controlado de ensayo'; END; $$`);
      await pool.query('CREATE TRIGGER fallo_aviso_prestamo BEFORE INSERT ON aviso FOR EACH ROW EXECUTE FUNCTION fallar_aviso_prestamo()');
      try {
        const r=await adjudicar(sesiones.doc,x.solicitudes[0]);
        assert.equal(r.codigo,500);assert.deepEqual(await foto(),antes);
      } finally {
        await pool.query('DROP TRIGGER fallo_aviso_prestamo ON aviso');
        await pool.query('DROP FUNCTION fallar_aviso_prestamo()');
      }
      const r=await adjudicar(sesiones.doc,x.solicitudes[0]);assert.equal(r.codigo,201,JSON.stringify(r.cuerpo));
      assert.equal((await pool.query('SELECT * FROM reserva_activa WHERE ejemplar_id=$1',[x.ejemplar])).rowCount,1);
      t.diagnostic('Fallo provocado: HTTP 500, estado intacto. Reintento: HTTP 201, una reserva.');
    });
  } finally {
    if(servidor)await new Promise((ok,mal)=>servidor.close(e=>e?mal(e):ok()));
    if(almacen)await almacen.close();if(pool)await pool.end();
    if(/^aula_test_[a-f0-9]{16}$/.test(esquema))await admin.query(`DROP SCHEMA IF EXISTS ${esquema} CASCADE`);
    await admin.end();
  }
});
