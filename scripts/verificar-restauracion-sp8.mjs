import pg from 'pg';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {randomBytes,createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {crearHash} from '../src/claves.mjs';
assert.match(process.env.PGDATABASE??'',/^aula_circular_restauracion_sp8_[a-z0-9_]+$/);
assert.ok(['127.0.0.1','localhost'].includes(process.env.PGHOST));
const base=new URL('../../respaldo/',import.meta.url);
const manifiesto=JSON.parse(await readFile(new URL('manifiesto.json',base),'utf8'));
const inventario=JSON.parse(await readFile(new URL('inventario_archivos.json',base),'utf8'));
const raiz=fileURLToPath(new URL('../almacen_privado/documentos/',import.meta.url));
const pool=new pg.Pool({max:1});
try{
 assert.equal((await pool.query('SELECT current_database() AS n')).rows[0].n,process.env.PGDATABASE);
 for(const [tabla,total] of Object.entries(manifiesto.conteos)){
  assert.match(tabla,/^[a-z_]+$/);
  assert.equal((await pool.query(`SELECT count(*)::int AS n FROM "${tabla}"`)).rows[0].n,total,tabla);
 }
 assert.deepEqual((await pool.query('SELECT nombre,hash FROM migracion ORDER BY nombre')).rows,manifiesto.migraciones);
 assert.deepEqual(JSON.parse(JSON.stringify((await pool.query('SELECT id,tipo,estado,entregada_en,vencimiento FROM operacion ORDER BY id')).rows)),manifiesto.operaciones);
 assert.deepEqual(JSON.parse(JSON.stringify((await pool.query('SELECT * FROM reserva_activa ORDER BY ejemplar_id')).rows)),manifiesto.reservas);
 assert.deepEqual((await pool.query('SELECT id,documento_id,numero_version,estado_version,actual,archivo_id FROM documento_version ORDER BY id')).rows,manifiesto.versiones);
 for(const f of inventario){const ruta=path.resolve(raiz,f.archivo);assert.ok(ruta.startsWith(path.resolve(raiz)+path.sep));const b=await readFile(ruta);assert.equal(b.length,f.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),f.sha256);}
 for(const r of (await pool.query('SELECT id,ruta,tamano_bytes,sha256 FROM archivo WHERE almacenamiento_privado=true ORDER BY id')).rows){const f=inventario.find(f=>f.archivo===r.ruta.replaceAll('\\','/'));assert.ok(f);assert.equal(Number(r.tamano_bytes),f.bytes);assert.equal(r.sha256,f.sha256);}
 console.log('RESTAURACION | conteos, migraciones, préstamo, reservas, versiones y archivos: coinciden');
 if(process.argv.includes('--crear-accesos-locales')){
  const destino=new URL('../.accesos-restauracion-local.json',import.meta.url);
  const cuentas=['docente','alumno','otrocurso'].map(alias=>({correo:alias+'@copia.invalid',clave:randomBytes(24).toString('base64url')}));
  // No se sobrescribe un archivo de accesos anterior.
  await writeFile(destino,JSON.stringify(cuentas,null,2),{flag:'wx'});
  const c=await pool.connect();try{await c.query('BEGIN');
   for(const u of cuentas){const r=await c.query('UPDATE usuario SET hash=$1,auth_version=auth_version+1 WHERE correo=$2 RETURNING id',[await crearHash(u.clave),u.correo]);assert.equal(r.rowCount,1);}
   await c.query('DELETE FROM sesion');await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
  console.log('Accesos nuevos guardados en .accesos-restauracion-local.json. No compartir ni capturar.');
 }
 console.log('PENDIENTE | arrancar aplicación y verificar préstamo y descarga por HTTP con sesiones nuevas');
}finally{await pool.end();}
