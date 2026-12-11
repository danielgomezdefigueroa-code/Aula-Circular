import {listo,pedir,enviar,leerJson} from './shell.mjs';
let pagina=1;
const lista=document.querySelector('#cola-anuncios'),estado=document.querySelector('#estado-revision'),siguiente=document.querySelector('#revision-siguiente');
async function cargar(acumular){
 if(!acumular){pagina=1;lista.replaceChildren();}
 siguiente.hidden=true;
 const r=await pedir('/gestion/anuncios?'+new URLSearchParams({pagina,limite:20})),b=await leerJson(r);
 if(!r.ok)throw Error(b?.error??'No se pudo cargar la revisión.');
 pagina+=1;siguiente.hidden=b.datos.length<20;
 estado.textContent=b.datos.length||acumular?'Revisa los datos y escribe un motivo breve al devolver.':'No hay anuncios pendientes.';
 for(const a of b.datos){const li=document.createElement('li');li.className='tarjeta';const h=document.createElement('h3'),p=document.createElement('p'),label=document.createElement('label'),motivo=document.createElement('input'),enlace=document.createElement('a');
 h.textContent=a.titulo;p.textContent=`Anuncio #${a.id} · ${a.asignatura} · edición ${a.edicion} · ${a.conservacion}`;
 enlace.href='libros.html?id='+encodeURIComponent(a.id);enlace.textContent='Consultar Libros';label.textContent='Motivo breve (obligatorio para devolver)';motivo.maxLength=1000;label.append(motivo);li.append(h,p,enlace,label);
 for(const [decision,texto] of [['aprobar','Aprobar anuncio'],['rechazar','Devolver con motivo']]){const btn=document.createElement('button');btn.textContent=texto;btn.onclick=async()=>{btn.disabled=true;try{const r=await enviar(`/gestion/anuncios/${a.id}/revision`,{version:a.version,decision,motivo:motivo.value}),b=await leerJson(r);if(!r.ok)throw Error(b?.error);await cargar();estado.textContent='Revisión registrada con responsable y fecha.';}catch(e){estado.textContent=e.message;btn.disabled=false;}};li.append(btn);}lista.append(li);
 }
}
siguiente.onclick=()=>cargar(true).catch(e=>{siguiente.hidden=false;estado.textContent=e.message;});
function iniciar(u){if(u?.estado==='activo'&&u.roles.includes('docente'))cargar().catch(e=>estado.textContent=e.message);else{lista.replaceChildren();estado.textContent='Necesitas permiso docente activo.';siguiente.hidden=true;}}
iniciar(await listo);document.addEventListener('aula:sesion',e=>iniciar(e.detail));
