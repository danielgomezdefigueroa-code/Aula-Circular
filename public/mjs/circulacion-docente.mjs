import {listo,pedir,enviar,leerJson} from './shell.mjs';
const ACCION={revisar:'pendiente de revisión',asignar:'pendiente de adjudicar',entregar:'pendiente de entrega',devolver:'pendiente de devolución'},TIPO={prestamo:'Préstamo',cesion:'Cesión',intercambio:'Intercambio'};
const lista=document.getElementById('cola-circulacion'),estado=document.getElementById('estado-cola'),form=document.getElementById('filtros-cola');
let pagina=1,turno=0;
async function cargar(){
 const actual=++turno;const q=new URLSearchParams(new FormData(form));for(const [k,v] of [...q])if(!v)q.delete(k);q.set('pagina',pagina);q.set('limite',10);
 const r=await pedir('/gestion/cola?'+q),b=await leerJson(r);if(actual!==turno)return;
 lista.replaceChildren();if(!r.ok)throw Error(b?.error??'No se pudo consultar la cola.');
 estado.textContent=b.total+' pendientes · Página '+pagina;
 document.getElementById('cola-anterior').disabled=pagina===1;document.getElementById('cola-siguiente').disabled=pagina*10>=b.total;
 document.getElementById('cola-anterior').parentElement.hidden=!b.datos.length&&pagina===1;
 for(const x of b.datos){const li=document.createElement('li'),h=document.createElement('h3'),p=document.createElement('p'),a=document.createElement('a');li.className='tarjeta';
 h.textContent=TIPO[x.modalidad]+' #'+x.id+' · '+ACCION[x.accion];p.textContent=x.materiales.map(m=>m.titulo).join(' / ')+' · '+x.estado+(x.faltan.length?' · '+x.faltan.join('; '):'');
 a.href=x.accion==='revisar'?'#cola-anuncios':x.modalidad==='prestamo'?'#titulo-cola':x.modalidad==='intercambio'?'intercambios.html':'cesiones.html';a.textContent=x.modalidad==='prestamo'?'Gestión del préstamo en esta tarjeta':'Abrir gestión';li.append(h,p,a);
 if(x.modalidad==='prestamo'){
  const label=document.createElement('label'),texto=document.createElement('input');texto.maxLength=500;label.textContent='Motivo o conservación ';label.append(texto);li.append(label);
  function boton(nombre,ruta,cuerpo){const b=document.createElement('button');b.type='button';b.textContent=nombre;b.onclick=async()=>{
   if(!confirm(nombre+' para préstamo/solicitud #'+x.id+'?'))return;b.disabled=true;
   try{const respuesta=await enviar(ruta,cuerpo()),datos=await leerJson(respuesta);if(!respuesta.ok)throw Error(datos?.error??'No se pudo confirmar.');await cargar();estado.textContent='Cambio confirmado por el servidor.';}
   catch(error){await actualizar();estado.textContent=error.message;}finally{b.disabled=false;}
  };li.append(b);}
  if(x.fuente==='solicitud'){
   const l=document.createElement('label'),fecha=document.createElement('input');fecha.type='datetime-local';l.textContent='Vencimiento ';l.append(fecha);li.append(l);
   boton('Adjudicar y reservar','/gestion/prestamos/solicitudes/'+x.id+'/adjudicar',()=>({motivo:texto.value,vencimiento:fecha.value?new Date(fecha.value).toISOString():''}));
  }else if(x.estado==='reservada'){
   boton('Confirmar entrega','/gestion/prestamos/'+x.id+'/entregar',()=>({}));
   boton('Cancelar reserva','/gestion/prestamos/'+x.id+'/cancelar',()=>({motivo:texto.value}));
  }else if(x.estado==='prestada'){
   const l=document.createElement('label'),confirma=document.createElement('input');confirma.type='checkbox';l.append(confirma,' He comprobado el buen estado');li.append(l);
   boton('Confirmar devolución','/gestion/prestamos/'+x.id+'/devolver',()=>({conservacion:texto.value,confirmoBuenEstado:confirma.checked}));
  }
 }
 lista.append(li);}
}
const actualizar=()=>cargar().catch(e=>{lista.replaceChildren();estado.textContent=e.message;document.getElementById('cola-anterior').parentElement.hidden=true;});
form.onsubmit=e=>{e.preventDefault();pagina=1;actualizar();};
document.getElementById('cola-anterior').onclick=()=>{pagina--;actualizar();};document.getElementById('cola-siguiente').onclick=()=>{pagina++;actualizar();};
function iniciar(u){turno++;lista.replaceChildren();if(u?.estado==='activo'&&u.roles.includes('docente'))actualizar();else{estado.textContent='Necesitas permiso docente activo.';document.getElementById('cola-anterior').parentElement.hidden=true;}}
iniciar(await listo);document.addEventListener('aula:sesion',e=>iniciar(e.detail));
