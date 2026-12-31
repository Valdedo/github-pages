// Lo que el asistente puede hacer en la app. La IA elige herramienta y datos; aquí se hace, con la sesión de quien habla, y los precios
// y las sumas se escriben aquí, nunca los dice ella. Cada mano devuelve: `texto` (lo que se le contesta a la IA), `sigue` (la IA tiene que
// seguir con eso), `parte` (la tarjeta que se enseña), `dice` (lo que se dice) y `r` (cómo se recuerda en las preguntas siguientes).
import {S,ir,api,cli,casa,llano,eur,fCorta,fDia,isoDe,nomDe,pl,abre,haz,esAdmin,GENTE} from '../nucleo.js';
import {DB,buscar,cargarPrecios,deId,entero,pvp,eur3,nomTar,verCuenta,porEl} from '../precios.js';
import {deEst,tarde,comoGuardar} from '../encargos.js';
import {porFirmar,porFacturar} from '../albaranes.js';
import {enCurso,pend,misRecados} from '../cargas.js';
import {turno,EQUIPO,proximo} from '../turnos.js';
import {facs,plazos,verFac} from '../venc.js';
import {claveCli,dias} from '../datos.js';
import {mesLargo} from '../../lib/tarifas';
import {LISTA,apuntaYa,cambiaYa,porId} from './apuntes.js';

const pct=v=>nn(Math.round(Math.abs(v)*10)/10)+' %';
/* «2026-10-09» → «el 9 de octubre»; «may-26» → «en mayo de 2026» */
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const elDia=f=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(f||'');if(m)return`el ${+m[3]} de ${MES[m[2]-1]}${+m[1]===new Date().getFullYear()?'':' de '+m[1]}`;return f?'en '+mesLargo(f):''};
export {pct};
export const nn=n=>String(Math.round(n*1000)/1000).replace('.',',');
const limpia=t=>String(t??'').replace(/\*\*?|__|^[-•]\s*/gm,'').trim();
/* Lo hecho ya se ve en la tarjeta: se dice lo mínimo (Andrés, 31/12/2026: «que me diga: vale, anotado… si no, se pone a hablar y no calla»). Solo pasa una frase corta o una duda */
export const corto=(t,si)=>{const d=limpia(t);return d&&(d.length<=44||/\?$/.test(d)&&d.length<=100)?d:si};
const espera=(si,ms)=>new Promise(ok=>{const t0=Date.now(),v=()=>si()||Date.now()-t0>ms?ok():setTimeout(v,150);v()});
const tras=n=>{const w=n.split(' ');return w.length>1?w:null};

/* ── Precios ── */
const linea=x=>[x.id,entero(x),nomTar(x.t),x.p==null?'sin precio':`${eur3(x.p)} ${porEl(x)}${x.a?' (calculado)':''}`,x.c&&'código '+x.c].filter(Boolean).join(' | ');
/* Si con todas las palabras no sale nada, se va quitando la que estorba y se dice que es parecido */
function busca(q){let r=buscar(q,10);if(r.length)return{r};const w=tras(llano(q).replace(/\b(de|del|la|el|para|con|un|una)\b/g,' ').replace(/\s+/g,' ').trim());if(!w)return{r:[]};r=buscar(w.join(' '),10);if(r.length)return{r};
  const o=w.map((_,i)=>buscar(w.filter((_,k)=>k!==i).join(' '),6)).filter(a=>a.length).sort((a,b)=>a.length-b.length)[0];return{r:o||[],cerca:!!o}}
async function buscar_precio({textos=[]},t){if(!DB.arts){cargarPrecios();await espera(()=>DB.arts?.length&&!DB.leyendo,20000)}if(!DB.arts)return{sigue:true,texto:'Ahora mismo no se han podido leer las tarifas.'};
  const nada=[];const o=textos.slice(0,16).map(q=>{let {r,cerca}=busca(limpia(q));if(textos.length>4)r=r.slice(0,6);if(!r.length||cerca)nada.push(q);return`«${q}»: ${r.length?(cerca?'nada igual; parecidos:\n':'\n')+r.map(linea).join('\n'):'nada'}`});
  if(nada.length===o.length)t.nada.push(...nada.slice(0,3));return{sigue:true,texto:o.join('\n\n')}}
const nom=x=>`${entero(x)} [id ${x.id}]`;
function ensenar_precio({lineas=[],decir}){const L=lineas.map(l=>({x:deId(String(l.id||'').trim()),n:l.cantidad>0?+l.cantidad:null})).filter(l=>l.x).slice(0,30);
  if(!L.length)return{sigue:true,texto:'Ninguno de esos id existe. Usa los que da buscar_precio.'};
  const con=L.some(l=>l.n),tot=L.reduce((a,l)=>a+(l.n||1)*pvp(l.x),0),falta=L.filter(l=>l.x.p==null),d=limpia(decir);let dice;
  if(L.length===1&&!con){const x=L[0].x;dice=x.p==null?`${entero(x)} no tiene precio puesto.`:`A ${eur3(x.p)} ${porEl(x)}, con IVA.${x.a?' Es calculado.':''}`}
  else if(con)dice=(falta.length?`Sin contar lo que no tiene precio, son ${eur(tot)}, con IVA.`:`${L.length===1&&L[0].n===1?'Es':'Son'} ${eur(tot)}, con IVA.`);
  else dice=corto(d,`Hay ${L.length}. ¿Cuál?`);
  return{texto:'Enseñado.',dice:L.length===1||con?[dice,d&&!/\d\s*€|\d,\d\d/.test(d)?corto(d,''):''].filter(Boolean).join(' '):dice,parte:{k:'precio',L:L.map(l=>({id:l.x.id,n:l.n})),con},r:`Enseñé ${L.map(l=>(l.n?nn(l.n)+' × ':'')+nom(l.x)).join('; ')}`}}
async function ultima_compra({id,texto}){let x=id&&deId(id.trim());
  /* Las compras de Zabaleta, Hierros y demás van con el artículo de su tarifa: se busca primero ahí. Mirando solo los albaranes decía que no había coste (31/12/2026) */
  if(!x&&limpia(texto)){if(!DB.arts){cargarPrecios();await espera(()=>DB.arts?.length&&!DB.leyendo,20000)}const {r,cerca}=DB.arts?busca(limpia(texto)):{r:[]},C=cerca?[]:r.filter(y=>y.co);
    if(C.length===1)x=C[0];else if(C.length)return{sigue:true,texto:`En las tarifas encajan ${C.length}:\n${C.map(linea).join('\n')}\n\nSi está claro cuál es, llama otra vez con su id. Si no, enséñalos con ensenar_precio y pregunta cuál.`}}
  if(x){if(!x.co)return{texto:'Solo tiene precio de venta.',dice:`De ${entero(x)} solo está puesto el precio de venta, no las compras.`,r:`Miré compras de ${nom(x)}: no hay`};
    /* Compra de verdad es la que trae factura o pedido; el resto son costes de una tarifa, y se dice */
    const d=(await api.getFichaTarifa(x.t,x.ref)).data,f=d.factura?.fecha&&d.factura.tipo!=='Presupuesto'?d.factura:null,de=(d.proveedor_nombre||nomTar(x.t)).replace(/\s*\(.*?\)/g,''),ud=d.ud_compra&&d.ud_compra!=='ud'?' el '+d.ud_compra:'',T=[...(d.historial||[])].reverse();
    const p=f?.precio??T.find(h=>h.fecha===f?.fecha)?.precio??d.coste,ant=f&&T.find(h=>h.fecha<f.fecha),ahora=f&&T[0]&&T[0].fecha>f.fecha&&Math.abs(T[0].precio-p)>.0005?T[0].precio:null,s=ant&&p?(p/ant.precio-1)*100:null;
    if(p==null)return{texto:'No hay compras apuntadas.',dice:`No tengo ninguna compra de ${entero(x)}.`,r:`Miré compras de ${nom(x)}: no hay`};
    const c=s!=null&&Math.abs(s)>=.5?` ${s>0?'Había subido':'Había bajado'} un ${pct(s)}.`:'';
    return{texto:'Enseñado.',dice:f?`La última, ${elDia(f.fecha)} a ${de}: ${f.cantidad>1?nn(f.cantidad)+' a ':''}${eur3(p)}${ud} sin IVA.${c}${ahora!=null?` Ahora en la tarifa está a ${eur3(ahora)}.`:''}`:`No tengo la compra exacta. El coste apuntado es ${eur3(p)}${ud} sin IVA, de ${de}.`,
      parte:{k:'compra',id:x.id,f:f?{fecha:f.fecha,p,s,n:f.cantidad||null,t:`${f.tipo||'Factura'} ${f.numero||''}`.trim(),u:f.enlace||null}:null,H:T.filter(h=>!f||h.fecha!==f.fecha).slice(0,4),o:f?'':d.origen||''},r:`Enseñé las compras de ${nom(x)}`}}
  const q=limpia(texto);if(!q)return{sigue:true,texto:'Falta el id o el texto.'};
  const I=((await api.api.get('/api/pda/precio',{params:{q}})).data.items||[]).filter(i=>i.origen==='albaran').slice(0,5);
  if(!I.length)return{sigue:true,texto:`«${q}» no sale en ningún albarán de compra que haya pasado por la app. Búscalo con buscar_precio en otras palabras y llama otra vez con el id que dé. Solo si tampoco sale, dile que no está.`};
  const i=I[0];return{texto:'Enseñado.',dice:I.length===1?`La última, ${elDia(i.fecha)} a ${i.proveedor}: ${eur3(i.coste)} sin IVA.`:`La más reciente, ${elDia(i.fecha)} a ${i.proveedor}: ${eur3(i.coste)} sin IVA.`,parte:{k:'compras',I},r:`Enseñé compras de «${q}»`}}

/* ── Apuntes ── */
/* A final de año la IA se equivoca de año («mañana», el 31 de diciembre, lo puso en enero de ese mismo año): si ya pasó y con un año más cae en los próximos dos meses, es ese */
export const buenDia=v=>{if(!/^\d{4}-\d\d-\d\d$/.test(v||''))return null;if(dias(v)<0){const o=`${+v.slice(0,4)+1}${v.slice(4)}`,n=dias(o);if(n>=0&&n<=60)return o}return v};
function apuntar({apuntes=[],decir}){const L=apuntes.filter(a=>limpia(a.texto)).map(a=>({...a,texto:limpia(a.texto),dia:buenDia(a.dia),hora:/^\d{1,2}:\d\d$/.test(a.hora||'')?a.hora.padStart(5,'0'):null}));if(!L.length)return{sigue:true,texto:'No venía ningún apunte.'};
  L.forEach(a=>{if(a.hora&&!a.dia)a.dia=isoDe(0)});const ids=apuntaYa(L);return{texto:'Guardado.',dice:corto(decir,'Anotado.'),parte:{k:'apuntado',ids},r:`Apunté: ${L.map(a=>`${LISTA[a.lista]||''}: ${a.texto}`).join('; ')}`}}
function ver_apuntes({ids=[],decir}){const L=porId(ids.map(Number));if(!L.length&&ids.length)return{sigue:true,texto:'Esos números no están en la lista.'};return{texto:'Enseñado.',dice:limpia(decir),parte:L.length?{k:'lista',ids:L.map(a=>a.id)}:null,r:`Enseñé los apuntes ${L.map(a=>`[${a.id}] ${a.texto}`).join('; ')}`}}
const nApunte=i=>/^\d+$/.test(String(i).trim())?+i:String(i).replace(/[\[\]\s]/g,'');      // uno recién puesto aún no tiene número
function cambiar_apuntes({cambios=[],decir}){const C=cambios.map(c=>({...c,id:nApunte(c.id)})).filter(c=>porId([c.id]).length);if(!C.length)return{sigue:true,texto:'Esos números no están en la lista.'};
  const antes=porId(C.map(c=>c.id)).map(a=>({id:a.id,texto:a.texto,lista:a.lista,pide:a.pide,dia:a.dia,hora:a.hora,hecho:!!a.hecho_at}));
  const L=C.map(c=>{const o={id:c.id};if('hecho' in c)o.hecho=!!c.hecho;if(limpia(c.texto))o.texto=limpia(c.texto);if(LISTA[c.lista])o.lista=c.lista;if('pide' in c)o.pide=limpia(c.pide)||null;if('dia' in c)o.dia=buenDia(c.dia);if('hora' in c)o.hora=/^\d{1,2}:\d\d$/.test(c.hora||'')?c.hora.padStart(5,'0'):null;if(o.hora&&!o.dia&&!antes.find(a=>a.id===c.id)?.dia)o.dia=isoDe(0);return o});
  cambiaYa(L);return{texto:'Hecho.',dice:corto(decir,'Hecho.'),parte:{k:'cambiado',ids:C.map(c=>c.id),antes},r:`Cambié los apuntes ${antes.map(a=>`[${a.id}] ${a.texto}`).join('; ')}`}}

/* ── La tienda: lo que falta y los recados ── Se guarda al momento. Lo que ya estaba apuntado no se repite, y lo que no se pudo guardar se queda en la tarjeta */
const mayus=t=>t?t[0].toUpperCase()+t.slice(1):t,PARA=['andres','patricia','oscar','melchor','tienda'];
export async function guardaDejado(I){for(const i of I){if(i.v||i.ya)continue;const g=comoGuardar(i.d);i.v=await haz({api:g.api,toca:g.toca})||null;if(!i.v)break}return I}
async function dejar({apuntes=[],decir}){const L=apuntes.filter(a=>limpia(a.texto)).slice(0,20).map(a=>{const rec=a.tipo==='recado';return{d:{tipo:rec?'recado':'falta',que:mayus(limpia(a.texto)).slice(0,300),cli:'',tel:'',prov:rec?'':limpia(a.proveedor),para:rec?(a.para==='yo'?'':PARA.includes(a.para)?a.para:'andres'):''}}});
  if(!L.length)return{sigue:true,texto:'No venía nada que apuntar.'};
  for(const i of L)if(i.d.tipo==='falta'&&S.faltas.some(f=>llano(f.que)===llano(i.d.que)))i.ya=true;
  await guardaDejado(L);const mal=L.some(i=>!i.v&&!i.ya),F=L.filter(i=>i.d.tipo==='falta'),R=L.filter(i=>i.d.tipo==='recado');
  const si=mal?'No se ha podido guardar. Lo tienes ahí para probar otra vez.':L.every(i=>i.ya)?'Ya estaba apuntado.':F.length&&!R.length?'Apuntado. Se lo digo a Andrés.':R.length&&!F.length?R.every(i=>!i.d.para)?'Apuntado.':'Recado dejado.':'Apuntado todo.';
  return{texto:mal?'No se ha podido guardar.':'Guardado.',dice:mal||L.some(i=>i.ya)?si:corto(decir,si),parte:{k:'dejado',I:L},r:`${mal?'No pude apuntar':'Apunté'}: ${L.map(i=>`${i.d.tipo==='falta'?'falta':'recado para '+(i.d.para?nomDe(i.d.para):'sí mismo')}, ${i.d.que}`).join('; ')}`}}

/* ── Lo demás de la app ── */
const quien=x=>cli(x.cli).n,hechoEnc=x=>`${x.id} | ${x.tipo==='pedido'?'pedido':'reparación'} de ${quien(x)}: ${x.que}${x.averia?' ('+x.averia+')':''} | ${deEst[x.est](x)}${x.est==='pedir'?`, falta ${x.tipo==='pedido'?'pedirlo a '+x.prov:'llevarla al taller'}`:x.est==='llegado'?', falta avisar al cliente':x.est==='avisado'?', falta que venga a por ello':''}`;
const TOPE=15,lista=(t,L,f)=>`${t}: ${L.length?`${L.length}\n${L.slice(0,TOPE).map(f).join('\n')}${L.length>TOPE?`\n(y ${L.length-TOPE} más)`:''}`:'nada'}`;
const vale=(q,...c)=>!q||casa(c.join(' '),q);
const cargaDe=c=>`carga-${c.id} | ${c.nom} | ${pend(c).length} por entregar${c.enviada?', mandada a Melchor':''} | ${c.ent.map(e=>`${quien(e)}${e.hecho?' (entregado)':''}: ${e.lin.slice(0,6).map(l=>`${l.c??''} ${l.u} ${l.d}`.trim()).join(', ')}`).join(' / ')}`;
const VER={
  pedidos:q=>lista('Pedidos',S.encargos.filter(x=>x.tipo==='pedido'&&(q||x.est!=='entregado')&&vale(q,x.que,quien(x),x.prov,x.notas)),hechoEnc),
  reparaciones:q=>lista('Reparaciones',S.encargos.filter(x=>x.tipo==='reparacion'&&(q||x.est!=='entregado')&&vale(q,x.que,quien(x),x.prov,x.averia)),hechoEnc),
  albaranes:q=>{const L=q?S.ventas.filter(x=>vale(q,x.num,quien(x),x.obra)).sort((a,b)=>b.dia-a.dia):porFirmar();return lista(q?'Albaranes de venta':'Albaranes de venta sin firmar',L,x=>`${x.id} | ${x.num} de ${quien(x)}${x.obra?', '+x.obra:''} | ${fCorta(x.dia)} | ${x.total!=null?eur(x.total):''} | ${!x.firmado?'sin firmar':x.firmado.sin?'entregado sin firma':'firmado'}${x.firmado?x.facturado?', facturado':', sin facturar':''}${x.firmado&&!x.copia?', sin copia':''}`)+(q?'':`\nPor facturar: ${porFacturar().length}`)},
  cargas:q=>lista(q?'Cargas':'Cargas en curso',(q?S.cargas:enCurso()).filter(c=>vale(q,c.nom,...c.ent.map(e=>quien(e)+' '+e.obra+' '+e.num))),cargaDe),
  clientes:q=>lista('Clientes',S.clientes.filter(c=>vale(q,c.n,c.tel)),c=>`cli-${c.id} | ${c.n} | ${c.tel?'tel. '+c.tel:'sin teléfono'} | ${S.encargos.filter(x=>x.cli===c.id&&x.est!=='entregado').length} encargos abiertos, ${porFirmar().filter(x=>x.cli===c.id).length} albaranes sin firmar, ${porFacturar().filter(x=>x.cli===c.id).length} por facturar, ${S.patatas.filter(x=>x.cli===c.id&&x.lin.some(l=>!l.llevado_at)).length} de patatas`),
  patatas:q=>lista('Patatas de siembra',S.patatas.filter(x=>q?vale(q,quien(x),...x.lin.map(l=>l.variedad)):x.lin.some(l=>!l.llevado_at)),x=>`pat-${x.id} | ${quien(x)}: ${x.lin.map(l=>`${l.sacos} de ${l.variedad}${l.llevado_at?l.cobrado?' (llevados y cobrados)':' (llevados, sin pagar)':''}`).join(', ')}`),
  faltas:q=>lista('Faltan en la tienda',S.faltas.filter(x=>vale(q,x.que,x.prov)),x=>`falta-${x.id} | ${x.que} | ${x.prov} | lo dijo ${nomDe(x.de)}, ${fCorta(x.dia)}`),
  recados:q=>lista('Recados que le han dejado otros',misRecados().filter(x=>vale(q,x.txt)),x=>`rec-${x.id} | ${x.txt} | de ${nomDe(x.de)}, ${fCorta(x.dia)}`),
  compras:q=>lista(q?'Albaranes de compra':'Albaranes de compra por colocar',S.compras.filter(x=>q?vale(q,x.prov,x.num):x.est==='colocar'),x=>`doc-${x.id} | ${x.prov||'sin proveedor'} ${x.num} | ${fCorta(x.dia)} | ${pl(x.n||0,'artículo')} | ${x.est==='colocar'?'por colocar':'colocado'}`),
  turnos:q=>{if(!S.rot)return'Turnos: no se han podido leer.';q=buenDia(q)||q;const n=/^\d{4}-\d\d-\d\d$/.test(q)?dias(q):0,D=/^\d{4}/.test(q)?[n]:[0,1,2,3,4,5,6];const G=EQUIPO().filter(k=>/^\d{4}/.test(q)||!q||casa(GENTE[k]?.n||k,q)),L=G.length?G:EQUIPO();
    /* Quién trabaja y quién no, por separado: con todo seguido llegó a decir «mañana es festivo: estáis Andrés, Patricia…» */
    return'Turnos:\n'+D.map(d=>{const T=L.map(k=>[GENTE[k]?.n||k,turno(k,isoDe(d))]),si=T.filter(x=>x[1].clase==='trabajo').map(([n,t])=>`${n} ${t.tr.map(x=>x.map(h=>`${Math.floor(h)}:${String(Math.round(h%1*60)).padStart(2,'0')}`).join('-')).join(' y ')}`),no=T.filter(x=>x[1].clase!=='trabajo').map(([n,t])=>[n,t.n.toLowerCase()]),un=new Set(no.map(x=>x[1])).size===1;
      return`${fDia(d)} (${isoDe(d)}): `+[si.length?`trabaja${si.length>1?'n':''} ${si.join('; ')}`:L.length>1&&`no trabaja nadie${un?` (${no[0][1]})`:''}`,no.length&&!(un&&!si.length&&L.length>1)&&`no trabaja${no.length>1?'n':''}: ${no.map(([n,m])=>`${n} (${m})`).join(', ')}`].filter(Boolean).join('. ')}).join('\n')+(S.vac.filter(v=>v.fin>=isoDe(0)).length?'\nVacaciones: '+S.vac.filter(v=>v.fin>=isoDe(0)).map(v=>`${GENTE[v.k]?.n||v.k} del ${v.ini} al ${v.fin}`).join('; '):'')},
  vencimientos:q=>{if(!S.facturas)return'Vencimientos: no se han podido leer.';const V=plazos(facs()).filter(x=>x.d>=0&&(q?vale(q,x.p,x.num):x.d<=14));return lista(q?'Vencimientos por cargar':'Vencimientos de aquí a dos semanas',V,x=>`fac-${x.id} | ${x.p} | ${eur(x.t)} | ${fDia(x.d)} (${isoDe(x.d)})`)+`\nTotal: ${eur(V.reduce((a,x)=>a+x.t,0))}`}};
function mirar({que=[],texto}){const q=limpia(texto);const o=que.filter(k=>VER[k]).map(k=>{try{return VER[k](q)}catch{return k+': no se ha podido mirar.'}});return{sigue:true,texto:(S.listo?'':'(Todavía se están cargando los datos.)\n')+(o.join('\n\n')||'No hay nada de eso.')}}
export const REF={cli:id=>S.clientes.find(c=>c.id===id),carga:id=>S.cargas.find(c=>c.id===id),pat:id=>S.patatas.find(x=>String(x.id)===id),falta:id=>S.faltas.find(x=>String(x.id)===id),rec:id=>S.recados.find(x=>String(x.id)===id),doc:id=>S.compras.find(x=>String(x.id)===id),fac:id=>facs().find(x=>String(x.id)===id)};
/* De «cli-perez_jose» o «p12» a la cosa de verdad */
export function deRef(r){r=String(r||'').trim();const e=S.encargos.find(x=>x.id===r);if(e)return{k:'enc',x:e};const v=S.ventas.find(x=>x.id===r);if(v)return{k:'alb',x:v};const m=/^(cli|carga|pat|falta|rec|doc|fac)-(.+)$/.exec(r),x=m&&REF[m[1]](m[2]);return x?{k:m[1],x}:null}
function ensenar({refs=[],decir}){const L=refs.filter(deRef).slice(0,20);if(!L.length&&refs.length)return{sigue:true,texto:'Esas referencias no existen. Usa las que da mirar.'};return{texto:'Enseñado.',dice:limpia(decir),parte:L.length?{k:'filas',refs:L}:null,r:`Enseñé ${L.join(', ')}`}}
/* El cliente, si ya está en la app; si no, el nombre tal cual */
const elCli=n=>{n=limpia(n);if(!n)return'';const k=claveCli(n),c=S.clientes.find(x=>x.id===k);if(c)return c.id;const L=S.clientes.filter(x=>casa(x.n,n));return L.length===1?L[0].id:n};
function preparar({tipo,que,cliente,telefono,a_quien,averia,para,decir}){const d={tipo:['pedido','reparacion','falta','recado'].includes(tipo)?tipo:'recado',que:limpia(que),cli:elCli(cliente),prov:limpia(a_quien),averia:limpia(averia),tel:String(telefono||'').replace(/\D/g,'').slice(-9),para:para||''};
  return{texto:'Preparado. Falta que toque Guardar.',dice:corto(decir,'Lo tienes en pantalla. ¿Lo guardo?'),parte:{k:'prepara',d},r:`Preparé (sin guardar) ${d.tipo}: ${d.que}${cliente?' de '+cliente:''}`}}
const VA={compras:'compras',cierre:'cierre',cuenta:null};
function abrir({pantalla,ref}){const d=ref&&deRef(ref);const va=()=>{if(d){if(d.k==='enc')return ir('encargo-'+d.x.id);if(d.k==='alb')return ir('albaran-'+d.x.id);if(d.k==='cli')return ir('cliente-'+d.x.id);if(d.k==='carga')return ir('carga-'+d.x.id);if(d.k==='doc')return abre('/documento/'+d.x.id);if(d.k==='fac')return ir('vencimientos')}if(pantalla==='cuenta')return verCuenta();ir(VA[pantalla]||pantalla||'hoy')};
  return{texto:'Abierto.',dice:'',va,r:`Abrí ${ref||pantalla}`}}
export {verFac,tarde};
/* En la tienda suele haber un cliente delante: el coste se ve en la tarjeta, pero ni se dice ni se escribe en la respuesta */
export const sinCoste=t=>{const m=/^(La (?:última|más reciente), .*?): /.exec(t||'');return m?m[1].replace(/\.$/,'')+'. El coste lo tienes en la tarjeta.':/€/.test(t||'')?[...t.split(/(?<=\.) (?=[A-ZÁÉÍÓÚ])/).filter(s=>!/€/.test(s)),'El coste lo tienes en la tarjeta.'].join(' '):t};
const suyo=f=>p=>esAdmin()?f(p):{sigue:true,texto:'Eso no existe.'};
export const MANOS={apuntar:p=>esAdmin()?apuntar(p):dejar(p),ver_apuntes:suyo(ver_apuntes),cambiar_apuntes:suyo(cambiar_apuntes),buscar_precio,ensenar_precio,ultima_compra:async p=>{const o=await ultima_compra(p);return esAdmin()?o:{...o,dice:sinCoste(o.dice)}},mirar,ensenar,preparar,abrir};
