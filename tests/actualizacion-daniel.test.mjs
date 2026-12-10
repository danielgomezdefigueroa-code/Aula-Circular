import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import pg from 'pg';

// Actualización de una instalación con datos, no solo creación de esquemas vacíos.
test('Migraciones 015–017: continuidad de la base anterior y segunda ejecución sin cambios',async()=>{
 const esquema='aula_actualizacion_'+randomBytes(8).toString('hex');
 const admin=new pg.Pool({max:1,connectionTimeoutMillis:3000});let pool;
 try {
  await admin.query(`CREATE SCHEMA ${esquema}`);
  pool=new pg.Pool({max:1,options:`-c search_path=${esquema}`,connectionTimeoutMillis:3000});
  await pool.query('CREATE TABLE migracion(nombre text PRIMARY KEY,hash text NOT NULL,aplicada_en timestamptz NOT NULL DEFAULT now())');
  const carpeta=new URL('../sql/migraciones/',import.meta.url);
  const nombres=(await readdir(carpeta)).filter(n=>n.endsWith('.sql')).sort();
  for(const nombre of nombres.filter(n=>n<'015')) {
   const sql=await readFile(new URL(nombre,carpeta),'utf8');await pool.query(sql);
   await pool.query('INSERT INTO migracion(nombre,hash) VALUES($1,$2)',[nombre,createHash('sha256').update(sql).digest('hex')]);
  }
  const alumno=(await pool.query("INSERT INTO usuario(alias,correo,hash,curso_solicitado_id,estado) VALUES('Cuenta ficticia','actualizacion@example.invalid','hash ficticio no utilizable',1,'activo') RETURNING id")).rows[0].id;
  await pool.query("INSERT INTO usuario_rol VALUES($1,'alumno')",[alumno]);
  const recurso=(await pool.query("INSERT INTO recurso(origen,tipo,titulo,curso_id,asignatura,edicion) VALUES('centro','fisico','Continuidad de ensayo',1,'Pruebas','2026') RETURNING id")).rows[0].id;
  const ejemplar=(await pool.query("INSERT INTO ejemplar(recurso_id,codigo,conservacion) VALUES($1,'MIG-01','bueno') RETURNING id",[recurso])).rows[0].id;
  const operacion=(await pool.query("INSERT INTO operacion(tipo,estado,vencimiento,entregada_en) VALUES('prestamo','prestada',now()+interval '7 days',now()) RETURNING id")).rows[0].id;
  await pool.query('INSERT INTO operacion_item VALUES($1,$2,NULL,$3)',[operacion,ejemplar,alumno]);
  await pool.query('INSERT INTO reserva_activa VALUES($1,$2)',[ejemplar,operacion]);
  await pool.query("INSERT INTO evento_operacion(operacion_id,actor_id,accion) VALUES($1,$2,'entregar_prestamo')",[operacion,alumno]);
  await pool.query("INSERT INTO aviso(destinatario_id,mensaje,operacion_id,leido) VALUES($1,'Aviso anterior leído',$2,true)",[alumno,operacion]);
  async function foto(){const datos={};for(const tabla of ['usuario','recurso','ejemplar','operacion','operacion_item','reserva_activa','evento_operacion'])datos[tabla]=(await pool.query(`SELECT * FROM ${tabla} ORDER BY 1`)).rows;datos.categorias=(await pool.query('SELECT id,nombre,ambito,activo FROM categoria ORDER BY id')).rows;return datos;}
  const antes=await foto();
  async function migrar(){
   const hijo=spawn(process.execPath,['scripts/migrar.mjs'],{env:{...process.env,PGOPTIONS:`-c search_path=${esquema}`},stdio:['ignore','pipe','pipe']});
   let salida='';hijo.stdout.on('data',b=>salida+=b);hijo.stderr.on('data',b=>salida+=b);
   const codigo=await new Promise((ok,mal)=>{hijo.on('error',mal);hijo.on('exit',ok);});assert.equal(codigo,0,salida);return salida;
  }
  const primera=await migrar();assert.match(primera,/Aplicada: 015_cambios_curso.sql/);assert.match(primera,/Aplicada: 016_administracion.sql/);assert.match(primera,/Aplicada: 017_historial_avisos.sql/);
  assert.deepEqual(await foto(),antes);
  const aviso=(await pool.query('SELECT leido,leido_en FROM aviso')).rows[0];assert.equal(aviso.leido,true);assert.equal(aviso.leido_en,null); // No inventar la fecha de lectura histórica.
  const registro=(await pool.query('SELECT * FROM migracion ORDER BY nombre')).rows;
  const segunda=await migrar();assert.doesNotMatch(segunda,/Aplicada:/);
  assert.deepEqual((await pool.query('SELECT * FROM migracion ORDER BY nombre')).rows,registro);assert.deepEqual(await foto(),antes);
 } finally {
  await pool?.end();if(/^aula_actualizacion_[a-f0-9]{16}$/.test(esquema))await admin.query(`DROP SCHEMA IF EXISTS ${esquema} CASCADE`);await admin.end();
 }
});
