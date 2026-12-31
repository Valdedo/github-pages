// Javi, el asistente (forma A, «De cristal», elegida el 30/12/2026): el botón, la conversación y la escucha. Su cara, en `javi.js`.
// Andrés tiene el suyo, con sus apuntes; Patricia, Oscar y la tienda, otro que en vez de apuntes tiene lo que falta y los recados (31/12/2026).
// Tocar = escribir; mantener pulsado = hablarle. Responde desde que se pone el dedo (`va`) y al saltar (`pulsa`) ya está escuchando, sin soltar.
// El micro de la ventana, de un toque, abre la conversación: hablar y que conteste, sin tocar nada más (`charla.js`).
// Una pregunta puede llevar varias vueltas: la IA pide algo (`manos.js`), aquí se hace y se le devuelve. Diseño en `asis.css`.
import {flushSync} from 'react-dom';
import {html,S,U,useState,useEffect,useRef,ir,abre,haz,avisa,hoja,api,Ico,Fila,ruta,cli,eur,pl,pon,nomDe,esAdmin,enTienda,yo,GENTE,fCorta,casa,isoDe,cierra} from '../nucleo.js';
import {deId,entero,pvp,sinIva,eur3,detalle,porUd,porEl,Foto,Art} from '../precios.js';
import {FilaEnc,comoGuardar,rellena,entender} from '../encargos.js';
import {FilaV,FilaCli} from '../albaranes.js';
import {mesLargo} from '../../lib/tarifas';
import {MANOS,deRef,verFac,pct,corto,nn,guardaDejado} from './manos.js';
import {Apu,abiertos,hechos,deHoy,cuando,LISTA,apuntaYa,cambiaYa,quitaYa,porId,enOrden} from './apuntes.js';
import {puedeGrabar,graba,para,tira,segundos,aTexto,di,habla,calla,prepara,lee,ponLee,ponPersona,abreSonido,salta} from './voz.js';
import {hablado} from './dicho.js';
import * as propia from './charla.js';
import * as agente from './agente.js';
import {Javi,sinTocar,SUEÑO} from './javi.js';
import {toca as tocaLeccion,siguiente,callado,yaHablo,alasPacas,seEcha,yaEchado,quiereSabias,ponSabias} from './sabias.js';
/* Con el agente de voz puesto habla él; si no, la conversación hecha aquí, que necesita `VOZ_CLAVE` en el servidor */
const {C}=propia,quienHabla=()=>(C.en?C.suya:A.est?.agente)?agente:propia,termina=()=>quienHabla().termina(),toca=()=>quienHabla().toca();

/* Para quién: Andrés y la tienda. Andrés se lo puede quitar a cada uno (Más, «Quién tiene la 2027»). El servidor lo comprueba también (`api/asistente.py`) */
export const conAsistente=()=>enTienda(),javiQuitado=()=>!esAdmin()&&A.est?.puesto===false;
/* Con el código compartido no se sabe quién es */
const nombre=()=>GENTE[S.quien]?.n||(esAdmin()?'Andrés':'');
const A={abierto:false,M:[],ult:0,est:null,oye:null,texto:'',alegre:0,cuenta:null,dedo:false,pulsa:'',suelta:0,brota:false};
/* Algo ha quedado apuntado o guardado: sonríe un momento */
const sonrie=()=>{A.alegre=Date.now()+2300},seAlegra=p=>/^(apuntado|cambiado)$/.test(p?.k)||p?.k==='dejado'&&p.I.every(i=>i.v||i.ya);
const baja=()=>{const e=document.querySelector('.as-m');if(!e)return;const q=[...e.querySelectorAll('.as-yo')].pop(),fin=e.scrollHeight-e.clientHeight;e.scrollTop=q?Math.min(fin,q.offsetTop-e.offsetTop-10):fin};
const repinta=()=>{U.pinta();requestAnimationFrame(()=>requestAnimationFrame(()=>{baja()}))};
const estado=async()=>{try{A.est=(await api.api.get('/api/v27/asistente')).data;try{localStorage.setItem('cf27asis',JSON.stringify({de:yo().n,voz:A.est.voz,habla:A.est.habla,agente:A.est.agente,rama:A.est.rama,puesto:A.est.puesto}))}catch{/* nada */}}catch{try{const g=JSON.parse(localStorage.getItem('cf27asis')||'null');/* en un aparato compartido, lo guardado puede ser de otro */if(g&&(g.de||'Andrés')===yo().n)A.est||=g}catch{/* nada */}}ponPersona(A.est?.habla);U.pinta();return A.est};

/* ── Dónde está, para preguntar sin nombrarlo ── */
export function donde(){const p=location.pathname;if(p.startsWith('/documento/')){const d=S.compras.find(x=>x.id===+p.split('/')[2]);return d?{t:`el albarán de compra ${d.num} de ${d.prov}`}:null}
  const [s,...q]=ruta().split('-'),id=q.join('-');
  if(s==='precio'){const x=deId(id);return x&&{t:`la ficha del artículo «${entero(x)}» [id ${x.id}]. Si no nombra otro, pregunta por este`,x}}
  if(s==='encargo'){const x=S.encargos.find(e=>e.id===id);return x&&{t:`el encargo ${x.id}: ${x.que}, de ${cli(x.cli).n}`,q:cli(x.cli).n}}
  if(s==='albaran'){const x=S.ventas.find(e=>e.id===id);return x&&{t:`el albarán de venta ${x.num} [${x.id}] de ${cli(x.cli).n}`,q:cli(x.cli).n}}
  if(s==='cliente'){const c=cli(id);return c.id&&{t:`la ficha del cliente ${c.n} [cli-${c.id}]`,q:c.n}}
  return{t:{apuntes:'sus apuntes',hoy:'Hoy, la primera pantalla'}[s]||'el apartado '+s,s}}

/* ── Preguntar ── */
const NOTA=/\b(traer|llevar|pendiente|apuntad[oa]s?|anotad[oa]s?|apuntes)\b/i,PREG=/^\s*[¿?]|\?\s*$|^\s*(qu[eé]|cu[aá]nt[oa]s?|cu[aá]ndo|cu[aá]l|qui[eé]n|d[oó]nde|c[oó]mo|a c[oó]mo|a cu[aá]nto|tengo algo|hay|ens[eé]ñame|dime|busca|abre)\b/i;
/* Sin IA (sin cobertura, o no contesta): lo que es un apunte se guarda tal cual y lo que pregunta por ellos se enseña. Nada se pierde */
/* La tienda no tiene cuaderno: sale la tarjeta rellena con lo que ha entendido la app, y se guarda tocándola */
function aOjo(t,por){if(!esAdmin())return PREG.test(t)?{dice:por+' Pregúntamelo otra vez en un momento.',otra:true}:{dice:por+' Mira si es esto y guárdalo.',parte:{k:'prepara',d:entender(t)}};
  if(PREG.test(t)){const L=abiertos().filter(a=>(/tra(er|igo)/i.test(t)?a.lista==='traer':/llev(ar|o)/i.test(t)?a.lista==='llevar':true)&&(!/hoy/i.test(t)||deHoy(a)));
    if(NOTA.test(t))return{dice:L.length?`${por} Esto es lo que tienes apuntado.`:`${por} No tienes nada apuntado de eso.`,parte:L.length?{k:'lista',ids:L.map(a=>a.id)}:null};return{dice:por+' Pregúntamelo otra vez en un momento.',otra:true}}
  const lista=/\b(traer|traigo|trae)\b|\bde (valdedo|val de do|baldedo)\b/i.test(t)?'traer':/\b(a|para) (valdedo|val de do|baldedo)\b/i.test(t)?'llevar':'hacer';return{dice:por+' Lo he apuntado tal cual, para que no se pierda.',parte:{k:'apuntado',ids:apuntaYa([{texto:t,lista}])}}}
const viejo=m=>({de:m.q==='yo'?'yo':'app',t:(m.q==='yo'?m.t:[m.dice,...m.r.map(x=>`(${x})`)].filter(Boolean).join(' ')).slice(0,3500)});
export async function pregunta(t,{voz,charla}={}){t=t.trim();if(!t)return;
  const antes=A.M.filter(m=>m.q==='yo'||m.dice||m.r.length).slice(-14).map(viejo),pantalla=donde()?.t||'';
  const m={q:'app',dice:'',partes:[],r:[],piensa:true};A.M.push({q:'yo',t,voz},m);A.ult=Date.now();A.texto='';repinta();
  const turno={nada:[]},V=[];let situacion,modelo,va=null,cuantas=0;const dichos=[];
  try{for(;;){
    const d=(await api.api.post('/api/v27/asistente',{pregunta:t,historial:antes,pantalla,situacion,modelo,vueltas:V,nada:turno.nada.splice(0),hablando:!!charla},{timeout:90000})).data;situacion=d.situacion;modelo=d.modelo;
    const uso=d.contenido.filter(b=>b.type==='tool_use'),suelto=d.contenido.filter(b=>b.type==='text').map(b=>b.text.replace(/\*\*?/g,'').trim()).filter(Boolean).join(' ');
    if(!uso.length){dichos.push(suelto);break}
    let sigue=false;const res=[];
    for(const u of uso){let o;try{o=MANOS[u.name]?await MANOS[u.name](u.input||{},turno):{sigue:true,texto:'Eso no existe.'}}catch(e){o={sigue:true,texto:'No se ha podido: '+api.describeApiError(e)}}
      res.push({id:u.id,texto:o.texto||'Hecho.'});if(o.sigue)sigue=true;if(o.parte)m.partes.push(o.parte);if(seAlegra(o.parte))sonrie();if(o.dice)dichos.push(o.dice);if(o.r)m.r.push(o.r);if(o.va)va=o.va}
    if(m.partes.length){m.dice=dichos.join(' ');repinta()}
    if(!sigue)break;
    if(++cuantas>=5){if(!m.partes.length)dichos.push('No he sabido encontrarlo. Dímelo de otra forma.');break}
    V.push({contenido:d.contenido,resultados:res});
  }m.dice=[...new Set(dichos.filter(Boolean))].join(' ')||(m.partes.length||va?'':'No he entendido. Dímelo de otra forma.')}
  catch(e){const s=e.response?.status;if(m.partes.length){m.dice=m.dice||'';m.fallo='Me he quedado a medias: '+api.describeApiError(e)}else{const o=aOjo(t,s?api.describeApiError(e).replace(/[.\s]*$/,'.'):'No hay cobertura.');m.dice=o.dice;if(o.parte)m.partes.push(o.parte);m.otra=o.otra?t:null}}
  m.piensa=false;A.ult=Date.now();repinta();
  if(charla){if(va)setTimeout(()=>{cierraAsis();va()},0);return{dice:m.dice,va:!!va,otra:!!m.otra}}
  if(m.dice&&(lee()==='si'||voz&&lee()!=='no'))di(m.dice);
  if(va)setTimeout(()=>{cierraAsis();va()},m.dice?900:0);
  else if(!A.abierto&&m.dice)avisa(m.dice.length>90?'Javi ya te ha contestado':m.dice);
}

/* ── Abrir y cerrar ── */
/* La conversación sigue si se vuelve enseguida; pasado un rato, o en la ficha de otra cosa, empieza de cero */
const limpia=()=>{const d=donde(),en=d?.x?.id||d?.q||'';if((Date.now()-A.ult>18e4||en&&en!==A.en)&&!A.M.some(m=>m.piensa))A.M=[];A.en=en};
export function abreAsis(hablar){dejaCuento();limpia();U.aviso=null;flushSync(()=>{A.abierto=true;U.pinta()});if(hablar!==true)document.getElementById('asis-t')?.focus({preventScroll:true});baja();if(A.est?.agente)agente.calienta();else estado()}
export function cierraAsis(){termina();calla();A.pulsa='';if(!A.abierto)return;A.abierto=A.brota=false;A.texto='';document.activeElement?.blur?.();U.pinta()}
export const asisAbierto=()=>A.abierto||!!A.oye||C.en;

/* ── Hablar ── */
const nivel=v=>document.querySelector('.as-oye')?.style.setProperty('--niv',(.35+v*.95).toFixed(2));
async function escucha(desde){dejaCuento();calla();prepara();A.oye={desde,fijo:false,t:Date.now()};U.pinta();
  try{await graba(nivel);if(A.oye)U.pinta()}catch(e){A.oye=null;avisa(e?.name==='NotAllowedError'?'No hay permiso para el micrófono. Ponlo en los ajustes del móvil':'No se pudo abrir el micrófono',null,true)}}
function dejaVoz(){tira();A.oye=null;U.pinta()}
async function mandaVoz(){const o=A.oye;if(!o)return;A.oye=null;const x=await para();if(!x){U.pinta();if(Date.now()-o.t<900)avisa('Mantén pulsado mientras hablas');return}
  if(!A.abierto){limpia();A.abierto=true}const m={q:'yo',t:'',voz:x.seg,oyendo:true};A.M.push(m);repinta();
  try{const t=await aTexto(x);A.M=A.M.filter(y=>y!==m);if(!t){avisa('No se oyó nada');return repinta()}await pregunta(t,{voz:x.seg})}
  catch(e){m.oyendo=false;m.t='No se pudo pasar a texto.';m.x=x;m.mal=true;repinta()}}
const repiteVoz=async m=>{m.mal=false;m.oyendo=true;m.t='';repinta();try{const t=await aTexto(m.x);A.M=A.M.filter(y=>y!==m);if(t)await pregunta(t,{voz:m.x.seg});else repinta()}catch(e){m.oyendo=false;m.mal=true;m.t=api.describeApiError(e);repinta()}};
/* Hablando con el agente: lo que dice cada uno se va escribiendo, y lo que pide se hace aquí y sale en su tarjeta */
const deElla=()=>{const m=A.M[A.M.length-1];if(m?.q==='app')return m;const n={q:'app',dice:'',partes:[],r:[],piensa:true};A.M.push(n);return n};
const acaba=()=>{for(const m of A.M)if(m.q==='app')m.piensa=false;A.M=A.M.filter(m=>m.q==='yo'||m.dice||m.partes.length||m.fallo)};
const lin=a=>`[${a.id}] ${LISTA[a.lista]}: ${a.texto}${a.pide?` (lo pidió ${a.pide})`:''}${a.hecho_at?', hecho':cuando(a)?', '+cuando(a):''}`;
function verVoz({lista,texto,hechos:H}){const T=(H?hechos().slice(0,40):abiertos()).filter(a=>!LISTA[lista]||a.lista===lista),q=String(texto||'').trim(),L=q?T.filter(a=>casa(`${a.texto} ${a.pide||''}`,q)):T,que=H?'hechos':'pendientes';
  if(!T.length)return{texto:`No tiene apuntes ${que}${LISTA[lista]?` en «${LISTA[lista]}»`:''}.`};
  if(!L.length)return{texto:`Con «${q}» no sale ninguno. Los ${que} son:\n${T.slice(0,40).map(lin).join('\n')}`};
  return{texto:`Apuntes ${que} (${L.length}), ya los ve en la pantalla:\n${L.slice(0,40).map(lin).join('\n')}`,parte:{k:'lista',ids:L.map(a=>a.id)},r:`Enseñé los apuntes ${L.slice(0,12).map(a=>`[${a.id}] ${a.texto}`).join('; ')}`}}
const visto={nada:[],n:0};
async function manoVoz(n,p){const m=deElla();let o;try{o=n==='ver_apuntes'&&esAdmin()?verVoz(p):MANOS[n]?await MANOS[n](p,visto):{texto:'Eso no existe.'}}catch(e){return'No se ha podido: '+api.describeApiError(e)}
  if(o.parte?.k==='prepara')for(const x of A.M)if(x.partes)x.partes=x.partes.filter(p=>p.k!=='prepara'||p.ok||p.hace);     // la de antes ya no vale: queda la corregida
  if(o.parte)m.partes.push(o.parte);if(seAlegra(o.parte))sonrie();if(o.r)m.r.push(o.r);A.ult=Date.now();repinta();
  if(o.va){setTimeout(()=>{cierraAsis();o.va()},0);return'Abierto.'}if(n==='buscar_precio')return o.texto+(/ \| /.test(o.texto)?'\n\nAhora enséñalos con ensenar_precio, antes de contestar.':'');if(n==='mirar')return o.texto+(/ \| /.test(o.texto)?'\n\nAhora enséñale con ensenar lo que venga al caso, sin decir nada todavía, y habla una sola vez, después.':'');if(o.sigue||n==='ver_apuntes')return o.texto;
  if(o.parte?.k==='dejado')return`${o.texto} Ya lo está viendo en la pantalla. Di solo: «${o.dice}»`;
  if(n==='apuntar')return`Apuntado, y ya lo está viendo en la pantalla:\n${porId(o.parte.ids).map(lin).join('\n')}\n\nDi solo «Anotado», sin repetir nada de esto.`;if(n==='cambiar_apuntes')return`Hecho, y ya lo está viendo:\n${porId(o.parte.ids).map(lin).join('\n')}\n\nDi solo «Hecho», sin repetir nada de esto.`;
  if(n==='ensenar_precio'&&o.parte.L.length>1&&!o.parte.con)return`Enseñados ${o.parte.L.length} en la pantalla, con su precio. Pregúntale cuál en menos de diez palabras.`;
  if(n==='ensenar_precio'||n==='ultima_compra')return`Enseñado. Dile solo: ${hablado(o.dice)}`;
  if(n==='preparar'){const e=comoGuardar(o.parte.d).error;return e?`Está en la pantalla, pero así no se puede guardar: ${e}. Pregúntaselo y prepáralo otra vez entero.`:'Preparado y en la pantalla, sin guardar. Di solo: «Lo tienes en pantalla, ¿lo guardo?»'}
  return n==='guardar'?(/^Guardado/.test(o.texto)?'Guardado. Di solo «Guardado».':o.dice):'Enseñado en la pantalla. No lo leas entero: di lo que importa en una frase.'}
/* Lo que sabe al empezar: qué día es, qué está viendo y de qué se venía hablando */
const alEmpezar=()=>{const h=new Date();return{momento:`${h.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} (${isoDe(0)}), las ${h.getHours()}:${String(h.getMinutes()).padStart(2,'0')}`,pantalla:donde()?.t||'la app',
  antes:A.M.filter(m=>m.q==='yo'?m.t&&!m.mal:m.dice||m.r.length).slice(-8).map(viejo).map(x=>`${x.de==='yo'?nombre()||'La tienda':'Tú'}: ${x.t.slice(0,400)}`).join('\n')||'Nada, acaba de empezar.',
  /* Solo la versión de la tienda lo mira */quien:nombre()?`${nombre()}${S.quien==='patricia'?', que está en caja':''}`:'alguien de la tienda, desde el aparato que comparten: no sabes quién es, así que no llames a nadie por su nombre'}};
const conAgente=()=>({id:A.est.agente,rama:A.est.rama,datos:alEmpezar,mano:manoVoz,
  yo:t=>{acaba();visto.n++;A.M.push({q:'yo',t},{q:'app',dice:'',partes:[],r:[],piensa:true});A.ult=Date.now();repinta()},
  ella:t=>{const m=deElla();m.piensa=false;m.dice=[m.dice,t].filter(Boolean).join(' ');A.ult=Date.now();repinta()},
  fin:()=>{acaba();if(visto.n)api.api.post('/api/v27/asistente/hablado',{preguntas:visto.n,nada:visto.nada.slice(0,8)}).catch(()=>{});visto.n=0;visto.nada=[]}});
/* La conversación: se queda abierta la ventana y las tarjetas van saliendo encima de él */
const conversa=()=>{A.pista=false;document.activeElement?.blur?.();if(A.est?.agente)return agente.empieza(conAgente());C.suya=false;propia.empieza({pregunta:(t,seg)=>pregunta(t,{voz:seg,charla:true}),falla:(x,e)=>{A.M.push({q:'yo',t:api.describeApiError(e),voz:x.seg,x,mal:true});repinta()}})};
const hayVoz=()=>!!(A.est?.agente?navigator.mediaDevices?.getUserMedia:A.est?.voz&&puedeGrabar());
const puedeHablar=()=>!!navigator.mediaDevices?.getUserMedia;
export const seHabla=()=>puedeHablar()&&!!A.est?.agente;
/* El micro sale siempre. Si aún no se ha puesto el agente, aquí mismo: el enlace del chat abre Safari, que en el iPhone no es la app */
async function falta(){if(!puedeHablar()){A.pista=true;return abreAsis()}await estado();if(hayVoz()){if(!A.abierto)abreAsis(true);return conversa()}
  if(!esAdmin()){A.pista=true;abreAsis();return avisa('Todavía no se le puede hablar. Escríbele, que contesta igual')}
  cierraAsis();hoja('Falta un paso para hablar',()=>{const [m,sm]=useState(''),[va,sv]=useState(false);
    const pone=async t=>{const id=/agent_[a-z0-9]{10,60}/.exec(t||'')?.[0];if(!id)return sm('Eso no es el enlace. Cópialo otra vez en el chat y vuelve.');sm('');sv(true);
      try{await api.api.put('/api/v27/asistente/agente',{id});await estado();cierra();abreAsis(true);avisa('Hecho. Toca el micro y háblale')}catch(e){sm(api.describeApiError(e));sv(false)}};
    const pega=async()=>{try{pone(await navigator.clipboard.readText())}catch{sm('El móvil no deja pegar solo. Mantén pulsado el hueco de abajo y dale a Pegar.')}};
    return html`<div class="pila"><p class="nota">Copia el enlace que te mandó Claude en el chat y toca aquí. Si el móvil pregunta, dale a «Pegar».</p><button class="bt f g t" disabled=${va} onClick=${pega}>${va?'Poniéndolo…':'Pegar el enlace'}</button><label class="campo"><span>O pégalo aquí</span><input id="asis-en" autocomplete="off" autocapitalize="off" spellcheck="false" onInput=${e=>{if(/agent_/.test(e.target.value))pone(e.target.value)}}/></label>${m&&html`<p class="tar" role="alert">${m}</p>`}<p class="nota">Solo hay que hacerlo una vez. Vale para todos tus aparatos.</p></div>`})}
const sinVoz=()=>falta();
/* Al mantener pulsado salta, suena y empieza ya, con el dedo puesto: antes esperaba a que se soltara y parecía que no hacía nada (Andrés, 31/12/2026).
   Lo que se pulsa no se quita hasta soltar: si no, ese mismo toque caería en lo que hubiera debajo («Terminar») */
function mantiene(desde){A.pulsa=desde;U.pinta();setTimeout(()=>{if(desde==='app'&&!A.abierto){A.brota=true;abreAsis(true)}if(A.abierto)conversa()},desde==='app'?110:0)}
const traga=()=>{const f=e=>{e.preventDefault();e.stopPropagation()};addEventListener('click',f,{capture:true,once:true});setTimeout(()=>removeEventListener('click',f,true),400)};
function suelta(otra){if(!A.pulsa)return;A.pulsa='';A.suelta=Date.now();traga();agente.suenaYa();U.pinta();setTimeout(()=>U.pinta(),260);
  /* Sin permiso porque el móvil lo quería pedir con un toque de verdad: soltar lo es */
  if(otra&&C.sinPermiso&&!C.en&&A.abierto){C.sinPermiso=false;conversa()}}
/* El dedo en el botón o en el micrófono. `espera`: cuánto hay que mantenerlo para que escuche */
function gesto(desde,espera){const g=gesto,fuera=()=>{clearTimeout(g.h);A.dedo=false;g.en?.classList.remove('va')};return{
  onPointerDown:e=>{if(e.button)return;if(A.oye?.fijo){g.toque=true;return}g.x=e.clientX;g.y=e.clientY;g.largo=false;g.fuera=false;g.vivo=true;try{e.currentTarget.setPointerCapture(e.pointerId)}catch{/* nada */}
    fuera();g.en=e.currentTarget.closest('.as-b')||e.currentTarget;g.en.classList.add('va');A.dedo=true;C.sinPermiso=false;abreSonido();if(A.est?.agente)agente.calienta();
    g.h=setTimeout(()=>{if(!g.vivo)return;g.largo=true;fuera();if(!hayVoz())return;salta();try{navigator.vibrate?.(18)}catch{/* el iPhone no deja */}if(A.est?.agente)mantiene(desde);else escucha(desde)},espera)},
  onPointerMove:e=>{if(!g.vivo||!g.largo||!A.oye)return;if(g.x-e.clientX>80){g.vivo=false;g.fuera=true;dejaVoz()}else if(g.y-e.clientY>60){g.vivo=false;g.fuera=true;A.oye.fijo=true;U.pinta()}},
  onPointerUp:()=>{fuera();if(g.toque){g.toque=false;g.hecho=Date.now();mandaVoz();return}if(!g.vivo){if(g.fuera)g.hecho=Date.now();return}g.vivo=false;if(!g.largo)return;/* un toque: lo lleva onClick, que en el iPhone es el único que abre el teclado */g.hecho=Date.now();if(A.oye)mandaVoz();else if(A.pulsa)suelta(true);else if(!hayVoz())sinVoz()},
  onPointerCancel:()=>{fuera();if(g.toque){g.toque=false;return}if(g.vivo&&g.largo&&A.oye)dejaVoz();suelta();g.vivo=false},
  onContextMenu:e=>e.preventDefault(),
  onClick:e=>{if(Date.now()-(g.hecho||0)<600)return;e.preventDefault();if(A.oye?.fijo)return mandaVoz();if(desde==='app')abreAsis();else if(hayVoz())conversa();else falta()}}}

/* ── Sus lecciones: en Hoy, si nadie le hace caso, cuenta algo en un bocadillo (`sabias.js`) ── */
const LETRA=26,sinMover=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Mientras van saliendo las letras mueve la boca; luego se queda lo que se tarda en leerlo con calma */
const contando=()=>!!A.cuenta&&!A.cuenta.ya;
export const boca=()=>{const t=Date.now()/1000;return .34+.3*Math.sin(t*17)+.24*Math.sin(t*7.3+1)};
const dejaCuento=()=>{if(!A.cuenta)return;clearTimeout(A.cuenta.h);A.cuenta.luz?.then(l=>l?.release?.()).catch(()=>{});A.cuenta=null};
function cuenta(nuevo,pacas){const t=nuevo?nuevo.t:pacas?alasPacas(esAdmin()):siguiente(),q=sinMover();if(nuevo)yaHablo();if(pacas)yaEchado();A.cuenta={t,nuevo,pacas,ya:q,/* que el móvil no apague la pantalla a media frase */luz:navigator.wakeLock?.request('screen').catch(()=>null)};A.cuenta.h=setTimeout(()=>{if(!A.cuenta)return;A.cuenta.ya=true;if(!pacas)A.alegre=Date.now()+1400;if(nuevo)anotaDicho(nuevo);A.cuenta.h=setTimeout(()=>{dejaCuento();U.pinta()},(nuevo?12000:4500)+t.length*55);U.pinta()},q?0:t.length*LETRA+150);U.pinta()}
/* Solo si está a la vista y no hay nada encima: ni una ventana, ni la animación de abrir, ni el salvapantallas, ni alguien escribiendo */
/* En el ordenador, Hoy deja el cursor en el buscador: eso no es estar escribiendo */
const escribiendo=()=>{const e=document.activeElement;return!!e?.matches?.('input,textarea,select')&&(!!e.value||innerWidth<1000)};
const libre=s=>!A.cuenta&&!document.hidden&&!A.abierto&&!A.oye&&!U.aviso&&!U.sobre&&sinTocar()>=s&&!document.querySelector('.arr,.salva,.mom,.cae-sobre,.velo,.as-b.baja')&&!escribiendo();
const puedeContar=()=>libre(callado())&&tocaLeccion();
/* ── Lo que le dicen los demás a Andrés ── «Que Oscar, Patricia y los demás pueden decirme cosas que faltan, pero que eso me salga a mí» (31/12/2026).
   Se lo dice Javi en Hoy en cuanto lo abre, o al llegar si ya está ahí, una vez en cada aparato. Al tocarlo, salen */
const DICHO='cf27dicho',leido=()=>{try{return+localStorage.getItem(DICHO)||0}catch{return 0}},anotaDicho=n=>{try{localStorage.setItem(DICHO,String(Math.max(leido(),n.id)))}catch{/* lo repetirá */}};
export const deOtros=()=>!esAdmin()?[]:[...S.faltas.map(x=>({r:'falta-'+x.id,id:x.id,de:x.de,q:x.que,dia:x.dia,falta:true})),...S.recados.filter(x=>x.para==='andres').map(x=>({r:'rec-'+x.id,id:x.id,de:x.de,q:x.txt,dia:x.dia}))].filter(x=>x.de&&x.de!=='andres').sort((a,b)=>b.id-a.id);
const mayus=t=>t[0].toUpperCase()+t.slice(1),dela=t=>/^[A-ZÁÉÍÓÚÑ]{2}/.test(t)?t:t[0].toLowerCase()+t.slice(1),yMas=(L,n)=>L.length>n?`${L.slice(0,n-1).join(', ')} y ${L.length-n+1} más`:L.length>1?`${L.slice(0,-1).join(', ')} y ${L.at(-1)}`:L[0];
export function loNuevo(){const L=deOtros().filter(x=>x.id>leido()&&x.dia>=-7);if(!L.length)return null;const Q=[...new Set(L.map(x=>x.de))],F=L.filter(x=>x.falta),una=Q.length===1,q=Q[0]==='tienda'?'En la tienda me han dicho':`Me ha dicho ${nomDe(Q[0])}`,c=x=>dela(x.q).replace(/[.\s]+$/,'');
  const t=una&&F.length===L.length?L.length===1?`${q} que falta esto: ${c(L[0])}.`:`${q} que faltan ${L.length} cosas: ${yMas(F.map(c),3)}.`
    :L.length===1?`${Q[0]==='tienda'?'En la tienda te han dejado':nomDe(Q[0])+' te ha dejado'} un recado: «${L[0].q.replace(/[.\s]+$/,'')}».`
    :`${una?q.replace('me han dicho','me han dejado').replace('Me ha dicho','Me ha dejado'):`${mayus(yMas(Q.map(k=>k==='tienda'?'la tienda':nomDe(k)),4))} me han dejado`} ${L.length} cosas para ti: ${[F.length&&(F.length===1?'una que falta en la tienda':`${F.length} que faltan en la tienda`),L.length-F.length&&(L.length-F.length===1?'un recado':`${L.length-F.length} recados`)].filter(Boolean).join(' y ')}.`;
  return{t,id:Math.max(...L.map(x=>x.id)),refs:L.map(x=>x.r)}}

/* Al tocarlo, la conversación se abre con lo que ha dicho y se le puede pedir más */
const sigueContando=()=>{const {t,nuevo,pacas}=A.cuenta||{};if(!t)return;dejaCuento();if(pacas)return abreAsis();if(nuevo)anotaDicho(nuevo);const m=nuevo?{q:'app',dice:t,partes:[{k:'filas',refs:nuevo.refs}],r:[`Enseñé ${nuevo.refs.join(', ')}`]}:{q:'app',dice:t,partes:[],r:[],mas:true};if(Date.now()-A.ult>18e4)A.M=[m];else A.M.push(m);A.ult=Date.now();abreAsis(true)};
function Bocadillo({c}){const [n,sn]=useState(c.ya?c.t.length:0);useEffect(()=>{if(c.ya)return sn(c.t.length);const t0=Date.now(),i=setInterval(()=>{const k=Math.min(c.t.length,Math.floor((Date.now()-t0)/LETRA));sn(k);if(k>=c.t.length)clearInterval(i)},50);return()=>clearInterval(i)},[c,c.ya]);
  /* Las letras que faltan ya ocupan su sitio, para que no se mueva */
  return html`<div class="as-bo"><button onClick=${sigueContando} aria-label=${`Javi dice: ${c.t} ${c.nuevo?'Toca para verlo':c.pacas?'Toca para despertarlo':'Toca para que te cuente más'}`}>${c.t.slice(0,n)}<i>${c.t.slice(n)}</i></button></div>`}

/* ── Cómo está Javi en cada sitio ── */
const pensando=()=>A.M.some(m=>m.piensa||m.oyendo),enBoton=()=>({est:A.oye||A.dedo||A.pulsa?'oye':contando()?'habla':pensando()?'piensa':'calma',niv:A.oye||A.pulsa?.6:contando()?boca():0,hasta:A.alegre,duerme:!A.cuenta||A.cuenta.pacas&&A.cuenta.ya});
const enChat=()=>({est:pensando()?'piensa':A.pacas?'duerme':'calma',hasta:A.alegre}),dormido=()=>({est:'duerme'}),pensativo=()=>({est:'piensa'});
const hablando=()=>({est:{abre:'oye',oye:'oye',piensa:'piensa',habla:'habla',pausa:'duerme'}[C.est]||'calma',niv:C.niv||0,hasta:A.alegre});
const ALT=[2,3,5,11,3,7,4,2,22,21,14,13,8,20,34,4,33,9,4,37,26,34,33,7,16,34,13,38,15,9,20,12,31,28,6,4,11,10,18,5,7,3,3,7,5];
const Escucha=()=>{const o=A.oye,[,p]=useState(0);useEffect(()=>{const t=setInterval(()=>p(x=>x+1),500);return()=>clearInterval(t)},[]);const s=Math.floor(segundos());
  return html`<div class="as-oye" role="status"><h2>Te escucho${s>0&&html`<small>${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}</small>`}</h2><p>${o.fijo?'Ya puedes soltar. Toca la flecha para mandarlo.':'Suelta para mandarlo.'}</p>
   ${o.fijo?html`<button class="bt as-deja" onClick=${dejaVoz}>Dejarlo</button>`:html`<span class="as-iz"><${Ico} n="ant" t=${20} g=${2.2}/>Desliza para dejarlo</span><span class="as-ar" aria-hidden="true"><${Ico} n="arr" t=${20} g=${2.2}/><${Ico} n="candado" t=${20} g=${2}/></span>`}
   <svg class="as-bar" viewBox="0 0 324 44" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ALT.map((h,i)=>html`<path key=${i} class=${i%3?'':'c'} style=${`transform-origin:${3.6+i*7.2}px 22px`} d=${`M${3.6+i*7.2} ${22-h/2}v${h}`}/>`)}</svg></div>`};

/* ── Las tarjetas ── */
const Bts=({children})=>html`<div class="as-bts">${children}</div>`;
const alaCuenta=L=>{pon(s=>{for(const l of L){const y=s.cuenta.find(z=>z.id===l.id);if(y)y.n+=l.n||1;else s.cuenta.push({id:l.id,n:l.n||1,ok:false})}},L.length===1?'Sumado a la cuenta':'Sumado todo a la cuenta')};
function Precio({p}){const L=p.L.map(l=>({...l,x:deId(l.id)})).filter(l=>l.x);if(!L.length)return null;
  if(L.length===1&&!p.con){const x=L[0].x;return html`<div class="as-tj"><div class="as-art"><span class="im"><${Foto} x=${x}/></span><span class="x"><b>${entero(x)}</b><span>${[detalle(x)&&porUd(x),x.c].filter(Boolean).join(' · ')||porUd(x)}</span></span>${x.p!=null&&html`<span class="pr"><b>${x.a?'≈ ':''}${eur3(x.p)}</b><span>${eur3(sinIva(x))} sin IVA</span></span>`}</div><${Bts}>${x.p!=null&&html`<button class="v" onClick=${()=>alaCuenta(L)}>Sumar a la cuenta</button>`}<button onClick=${()=>ir('precio-'+x.id)}>Ver ficha</button><//></div>`}
  if(!p.con)return html`<div class="as-tj l">${L.map(l=>html`<${Art} key=${l.id} x=${l.x} on=${()=>ir('precio-'+l.id)}/>`)}</div>`;
  const con=L.filter(l=>l.x.p!=null);return html`<div class="as-tj l">${L.map(l=>html`<button class="par t-b" onClick=${()=>ir('precio-'+l.id)}><span>${entero(l.x)}<small class="cu">${nn(l.n||1)} × ${l.x.p!=null?`${eur3(pvp(l.x))} ${porEl(l.x)}`:'sin precio'}</small></span><span>${l.x.p!=null?(l.x.a?'≈ ':'')+eur((l.n||1)*pvp(l.x)):'—'}</span></button>`)}${L.length>1&&html`<div class="par as-tot"><span>Total</span><span>${con.some(l=>l.x.a)?'≈ ':''}${eur(con.reduce((a,l)=>a+(l.n||1)*pvp(l.x),0))}</span></div>`}${con.length>0&&html`<${Bts}><button class="v" onClick=${()=>alaCuenta(con)}>Pasar a la cuenta</button><//>`}</div>`}
function Compra({p}){const x=deId(p.id);if(!x)return null;return html`<div class="as-tj l"><div class="as-art"><span class="im"><${Foto} x=${x}/></span><span class="x"><b>${entero(x)}</b><span>${x.p!=null?`Se vende a ${eur3(x.p)} con IVA`:'Sin precio de venta'}</span></span></div>${p.f&&html`<div class="par"><span><b>${mesLargo(p.f.fecha)}</b><small>${[p.f.n&&pl(p.f.n,'unidad','unidades'),p.f.t].filter(Boolean).join(' · ')}</small></span><span>${eur3(p.f.p)}${p.f.s!=null&&Math.abs(p.f.s)>=.5&&html`<small class=${p.f.s>0?'r':''}>${p.f.s>0?'Subió':'Bajó'} un ${pct(p.f.s)}</small>`}</span></div>`}${p.H.map(h=>html`<div class="par"><span>${mesLargo(h.fecha)}</span><span>${eur3(h.precio)}</span></div>`)}<${Bts}>${p.f?.u&&html`<a href=${p.f.u} target="_blank" rel="noopener">${/file\/d\//.test(p.f.u)?"Abrir ":"Buscar "}${/^Pedido/.test(p.f.t)?"pedido":/^Albar/.test(p.f.t)?"albarán":"factura"}</a>`}<button onClick=${()=>ir('precio-'+x.id)}>Ver ficha</button><//></div><p class="nota as-pie">${p.o||'Costes sin IVA. Solo sé las compras que han pasado por la app.'}</p>`}
const Compras=({p})=>html`<div class="as-tj l">${p.I.map(i=>html`<div class="par"><span><b>${i.nombre}</b><small>${[i.proveedor,mesLargo(i.fecha),i.compras>1&&pl(i.compras,'compra')].filter(Boolean).join(' · ')}</small></span><span>${eur3(i.coste)}${i.pvp_iva!=null&&html`<small>se vende a ${eur(i.pvp_iva)}</small>`}</span></div>`)}</div><p class="nota as-pie">Coste sin IVA. Solo sé las compras que han pasado por la app.</p>`;
function Lista({ids,p}){const L=enOrden(porId(ids));if(p.quitado)return html`<div class="as-tj"><p class="nota">Quitado.</p></div>`;if(!L.length)return null;const G=Object.keys(LISTA).map(k=>[k,L.filter(a=>a.lista===k)]).filter(g=>g[1].length);
  return html`<div class="as-tj l apus">${G.map(([k,l])=>html`<div key=${k}><h3>${LISTA[k]}</h3>${l.map(a=>html`<${Apu} key=${a.id} a=${a} callado/>`)}</div>`)}${p.k==='apuntado'&&html`<${Bts}><button onClick=${()=>{quitaYa(ids);p.quitado=true;U.pinta()}}>Deshacer</button><//>`}${p.k==='cambiado'&&!p.vuelto&&html`<${Bts}><button onClick=${()=>{cambiaYa(p.antes);p.vuelto=true;U.pinta()}}>Deshacer</button><//>`}</div>`}
const UnaRef=({r})=>{const o=deRef(r);if(!o)return null;const {k,x}=o;
  if(k==='enc')return html`<${FilaEnc} x=${x}/>`;if(k==='alb')return html`<${FilaV} x=${x}/>`;if(k==='cli')return html`<${FilaCli} c=${x}/>`;
  if(k==='carga')return html`<${Fila} i="camion" t=${x.nom} d=${`${x.ent.filter(e=>!e.hecho).length} por entregar`} a=${'carga-'+x.id}/>`;if(k==='pat')return html`<${Fila} i="brote" t=${cli(x.cli).n} d=${x.lin.map(l=>`${l.sacos} de ${l.variedad}`).join(', ')} a="patatas"/>`;
  if(k==='falta')return html`<${Fila} i="falta" t=${x.que} d=${`Lo dijo ${nomDe(x.de)}, ${fCorta(x.dia)}${/^Sin /.test(x.prov)?'':'. '+x.prov}`} a="faltas"/>`;if(k==='rec')return html`<${Fila} i="nota" t=${x.txt} d=${`De ${nomDe(x.de)}, ${fCorta(x.dia)}`} a="hoy"/>`;
  if(k==='doc')return html`<${Fila} i="compra" t=${x.prov||'Sin proveedor'} d=${`${x.num} · ${fCorta(x.dia)}`} on=${()=>abre('/documento/'+x.id)}/>`;
  return html`<${Fila} i="banco" t=${x.p} d=${`${eur(x.t)} · ${x.num||'sin número'}`} on=${()=>{cierraAsis();verFac(x.id)}}/>`};
/* Guardar lo preparado: con el botón o diciendo que sí */
async function guardaP(p){const g=comoGuardar(p.d);if(g.error)return g.error;p.hace=true;U.pinta();const v=await haz({api:g.api,toca:g.toca});p.hace=false;if(v){p.v=v;p.ok=true;sonrie()}repinta();return v?'':'no ha contestado el servidor'}
MANOS.guardar=async({decir})=>{const p=A.M.flatMap(m=>m.partes||[]).filter(x=>x.k==='prepara').pop();if(!p)return{sigue:true,texto:'No hay nada preparado. Usa preparar.'};if(p.ok)return{texto:'Ya estaba guardado.',dice:'Ya estaba guardado.'};
  const e=await guardaP(p);return e?{texto:e,dice:`No se ha podido guardar: ${e.toLowerCase()}.`}:{texto:'Guardado.',dice:corto(decir,'Guardado.'),r:'Guardé lo que estaba preparado'}};
const TIPO={pedido:['encargos','Pedido nuevo'],reparacion:['her','Reparación nueva'],falta:['falta','Falta en la tienda'],recado:['nota','Recado']};
function Prepara({p}){const d=p.d,[i,t]=TIPO[d.tipo],F=[d.cli&&['Cliente',cli(d.cli).n||d.cli],d.tipo==='recado'&&['Para',d.para==='tienda'?'La tienda':nomDe(d.para||S.quien)],[d.tipo==='reparacion'?'Qué máquina':d.tipo==='recado'?'Recado':'Qué',d.que],d.averia&&['Qué le pasa',d.averia],d.prov&&[d.tipo==='reparacion'?'Taller':'Se pide a',d.prov],d.tel&&['Teléfono',d.tel]].filter(Boolean);
  const g=comoGuardar(d),va=()=>guardaP(p),no=async()=>{p.ok=false;U.pinta();await haz({api:()=>g.des(p.v),toca:g.toca})};
  return html`<div class="as-tj"><div class="as-tt"><span class="av v"><${Ico} n=${i}/></span><b>${t}</b></div><dl>${F.map(([a,b])=>html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>
   ${p.ok?html`<div class="as-ok"><${Ico} n="ok" g=${2.4}/><span>Guardado</span><button onClick=${no}>Deshacer</button></div>`:html`${g.error&&html`<p class="nota">${g.error}.</p>`}<${Bts}><button class="v" disabled=${!!g.error||p.hace} onClick=${va}>${p.hace?'Guardando…':'Guardar'}</button><button onClick=${()=>rellena(d)}>${g.error?'Completarlo':'Cambiar'}</button><//>`}</div>`}
/* Lo que ha apuntado la tienda: ya está guardado, y se puede quitar */
function Dejado({p}){if(p.quitado)return html`<div class="as-tj"><p class="nota">Quitado.</p></div>`;const mal=p.I.filter(i=>!i.v&&!i.ya),bien=p.I.filter(i=>i.v),[va,sv]=useState(false);
  const quita=async()=>{sv(true);for(const i of bien)await haz({api:()=>comoGuardar(i.d).des(i.v),toca:['notas']});p.quitado=true;sv(false);U.pinta()},otra=async()=>{sv(true);await guardaDejado(p.I);sv(false);if(p.I.every(i=>i.v||i.ya))sonrie();U.pinta()};
  return html`<div class="as-tj l">${p.I.map(i=>html`<div class="par"><span><b>${i.d.que}</b><small>${i.d.tipo==='recado'?i.d.para?`Recado para ${i.d.para==='tienda'?'la tienda':nomDe(i.d.para)}`:'Te sale en Hoy':i.ya?'Ya estaba apuntado':`Falta en la tienda${i.d.prov?'. Se pide a '+i.d.prov:''}`}</small></span>${!i.v&&!i.ya&&html`<span>Sin guardar</span>`}</div>`)}${(mal.length>0||bien.length>0)&&html`<${Bts}>${mal.length>0?html`<button class="v" disabled=${va} onClick=${otra}>${va?'Guardando…':'Probar otra vez'}</button>`:html`<button disabled=${va} onClick=${quita}>Deshacer</button>`}<//>`}</div>`}
const PARTE={dejado:Dejado,precio:Precio,compra:Compra,compras:Compras,apuntado:({p})=>html`<${Lista} ids=${p.ids} p=${p}/>`,lista:({p})=>html`<${Lista} ids=${p.ids} p=${p}/>`,cambiado:({p})=>html`<${Lista} ids=${p.ids} p=${p}/>`,filas:({p})=>html`<div class="as-tj l">${p.refs.map(r=>html`<${UnaRef} key=${r} r=${r}/>`)}</div>`,prepara:Prepara};

/* ── Hablando: Javi en grande, que mueve la boca con su voz ── */
const DICE={abre:'Un momento…',oye:'Te escucho',piensa:'Mirándolo…',habla:'Toca para cortarme',pausa:'Estoy en las pacas de paja. Tócame y seguimos'},QUE={abre:'Abriendo el micrófono',oye:'Tócalo si ya has acabado',piensa:'Mirándolo',habla:'Cortar y hablar',pausa:'Seguir hablando'};
const Charla=()=>html`<div class=${'as-ch '+C.est}><p role="status">${C.est==='pausa'&&C.por?html`${C.por}<br/>`:''}${A.pulsa?'Ya puedes soltar':C.suya&&C.est==='habla'?'Puedes cortarme hablando':DICE[C.est]}</p><button class="as-l" onClick=${()=>{flushSync(termina);document.getElementById('asis-t')?.focus()}}><${Ico} n="edi" t=${21} g=${2}/><span>Escribir</span></button><button class="as-orbe" aria-label=${C.suya&&C.est==='oye'?'Dejar de escuchar':C.suya&&C.est==='habla'?'Cortar':QUE[C.est]} onClick=${toca}><i/><i/><${Javi} lee=${hablando}/></button><button class="as-l" onClick=${termina}><${Ico} n="x" t=${22} g=${2.2}/><span>Terminar</span></button></div>`;

/* ── La conversación ── */
const Msg=({m})=>m.q==='yo'?html`<div class=${'as-yo'+(m.mal?' mal':'')}>${m.voz&&html`<small><${Ico} n="mic" t=${15} g=${2.2}/>Hablado, ${pl(Math.max(1,Math.round(m.voz)),'segundo')}</small>`}${m.oyendo?html`<span class="as-pts2"><i/><i/><i/></span>`:m.t}${m.mal&&html`<button onClick=${()=>repiteVoz(m)}>Probar otra vez</button>`}</div>`
  :html`${m.dice&&html`<p class="as-di">${m.dice}</p>`}${m.partes.map((p,i)=>{const P=PARTE[p.k];return html`<${P} key=${i} p=${p}/>`})}${m.fallo&&html`<p class="nota as-pie">${m.fallo}</p>`}${m.otra&&html`<button class="as-otra" onClick=${()=>pregunta(m.otra)}>Preguntar otra vez</button>`}${m.mas&&A.M[A.M.length-1]===m&&html`<button class="as-otra" onClick=${()=>pregunta('Cuéntame más')}>Cuéntame más</button>`}${m.piensa&&html`<div role="status" aria-label="Mirándolo" style="padding-left:4px">${C.en?html`<span class="as-pts2"><i/><i/><i/></span>`:html`<${Javi} lee=${pensativo} clase="mini"/>`}</div>`}`;
/* Con `esc`, el ejemplo se queda escrito sin mandar: es para que lo cambie, no para que se guarde de verdad */
function ejemplos(d){if(d?.x)return[['reloj','¿Cuándo se compró por última vez?'],['precios','¿A cuánto salen 50?'],['falta','Apunta que falta en la tienda']];if(d?.q)return[['gente',`¿Qué tiene pendiente ${d.q}?`],['nota',esAdmin()?`Apúntame llamar a ${d.q} mañana`:`Recuérdame llamar a ${d.q}`]];
  if(!esAdmin())return[['falta','No quedan racores macho de 20',true],['precios','¿A cómo está el saco de cemento?'],['nota','Dile a Andrés que ha llamado el de Roca',true]];
  const L=abiertos();return[...(deOtros().length?[['gente','¿Qué me han dicho los demás?']]:[]),L.length?['nota','¿Qué tengo pendiente?']:['nota','Traer de Valdedo dos sacos de cal'],L.some(a=>a.lista==='traer')?['nota','¿Qué tenía que traer de Valdedo?']:['nota','Manolo me pidió que llame a Roca'],['precios','¿A cómo está el saco de cemento?']].slice(0,3)}
function Chat(){const [t,st]=useState(A.texto),d=donde(),r=useRef(),pc=matchMedia('(min-width:1000px)').matches,[leer,sl]=useState(lee()==='si');
  /* El teclado del móvil tapa lo de abajo: la ventana se sube lo que ocupe */
  useEffect(()=>{const v=window.visualViewport;if(!v||pc)return;const f=()=>{const e=r.current;if(!e)return;const k=Math.max(0,innerHeight-v.height-v.offsetTop);e.style.setProperty('--tecla',k+'px');e.style.setProperty('--alto-v',v.height+'px');e.classList.toggle('tecl',k>80);baja()};f();v.addEventListener('resize',f);v.addEventListener('scroll',f);return()=>{v.removeEventListener('resize',f);v.removeEventListener('scroll',f)}},[]);
  useEffect(()=>{const k=e=>{if(e.key==='Escape'){e.stopPropagation();cierraAsis()}};addEventListener('keydown',k,true);return()=>removeEventListener('keydown',k,true)},[]);
  /* Con la ventana abierta y sin decirle nada, a las pacas (antes de que salga el salvapantallas, que es al minuto). Se despierta al tocar cualquier cosa */
  const [pac,sp]=useState('');useEffect(()=>{const i=setInterval(()=>{const s=Math.min(sinTocar(),(Date.now()-A.ult)/1000),si=s>=SUEÑO&&!C.en&&!A.texto.trim()&&!pensando();
    if(si&&!A.pacas){A.pacas=alasPacas(esAdmin());sp(A.pacas);requestAnimationFrame(()=>{const e=document.querySelector('.as-m');e?.scrollTo({top:e.scrollHeight,behavior:'smooth'})})}else if(!si&&A.pacas&&s>.5){A.pacas='';sp('')}},400);return()=>{clearInterval(i);A.pacas=''}},[]);
  const va=()=>{const x=t.trim();if(!x)return;prepara();st('');A.pista=false;const e=document.getElementById('asis-t');if(e)e.style.height='';pregunta(x)};
  const crece=e=>{st(e.target.value);A.texto=e.target.value;e.target.style.height='';e.target.style.height=Math.min(132,e.target.scrollHeight)+'px'};
  return html`<div class="as-velo" onClick=${cierraAsis}/><section class=${'asis'+(A.brota?' brota':'')} ref=${r} role="dialog" aria-label="Javi, el asistente"><header>${!C.en&&A.M.length>0&&html`<span class="as-jv"><${Javi} lee=${enChat} clip=${[27,31.5,20]}/></span>`}<h1>Javi${d?.x?html`<span>Sobre ${entero(d.x)}</span>`:d?.q?html`<span>Sobre ${d.q}</span>`:''}</h1>${!C.en&&html`<button aria-label=${leer?'Dejar de leer en alto':'Leer en alto lo que contesta'} aria-pressed=${leer} onClick=${()=>{prepara();ponLee(!leer);sl(!leer);avisa(leer?'Ya no lee en alto':'Te lo leerá en alto')}}><${Ico} n=${leer?'voz':'novoz'} t=${20} g=${2}/></button>`}<button aria-label="Cerrar" onClick=${cierraAsis}><${Ico} n="x" t=${20} g=${2.2}/></button></header>
   <div class="as-m" aria-live="polite">${A.M.length?html`${A.M.map((m,i)=>html`<${Msg} key=${i} m=${m}/>`)}${pac&&!C.en&&html`<div class="as-pac" key="pac"><p class="as-di">${pac}</p><${Javi} lee=${dormido}/></div>`}`:html`<div class="as-ini">${d?.x&&html`<span class="im"><${Foto} x=${d.x}/></span>`}<h2>${!C.en&&d?.x?'¿Qué quieres saber?':nombre()?`¿Qué hay, ${nombre()}?`:'¿Qué hay?'}</h2><p>${pac&&!C.en?pac:C.en?C.suya?'Háblame normal, como a una persona. Si me enrollo, córtame.':'Háblame normal. Cuando te calles un momento, te contesto.':d?.x?'Pregunta por este artículo sin nombrarlo, o por cualquier otra cosa.':esAdmin()?'Tú dirás: un apunte, un precio, una compra o lo que tienes pendiente.':'Tú dirás: un precio, una cuenta, un pedido o algo que falta.'}</p>${!C.en&&!d?.x&&html`<${Javi} lee=${enChat} clase="asoma"/>`}</div>${!C.en&&html`<div class="as-tj l as-ej">${ejemplos(d).map(([i,x,esc])=>html`<button key=${x} onClick=${()=>{if(esc){st(x);A.texto=x;return document.getElementById('asis-t')?.focus()}prepara();pregunta(x)}}><${Ico} n=${i}/><span>${x}</span></button>`)}</div>`}`}</div>
   ${C.en&&A.pulsa!=='chat'?html`<${Charla}/>`:html`<form class="as-pie-f" onSubmit=${e=>{e.preventDefault();va()}}>${A.pista&&html`<p class="nota">Para hablar, toca el micrófono del teclado.</p>`}<div class="as-caja"><textarea id="asis-t" rows="1" aria-label="Escribe a Javi" enterkeyhint="send" autocomplete="off" placeholder=${A.pulsa?'Ya puedes soltar':puedeHablar()?'Escribe o toca el micro':'Escribe o dicta'} value=${t} onInput=${crece} onKeyDown=${e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent?.isComposing){e.preventDefault();va()}}}></textarea>${t.trim()?html`<button class="v" key="m" aria-label="Mandar"><${Ico} n="arr" t=${22} g=${2.4}/></button>`:puedeHablar()?html`<button type="button" class=${'mic'+(A.pulsa?' pulsa':'')} key="h" aria-label=${A.est?.agente?'Hablar':'Hablar. Mantén pulsado para decir solo una cosa'} ...${gesto('chat',260)}><${Ico} n="mic" t=${22} g=${2.1}/></button>`:html`<span class="as-hu" key="s"/>`}</div></form>`}</section>`}

/* Se esconde al bajar una lista y vuelve al subir. No sale al firmar, con la cámara, en el modo tableta ni con otra ventana abierta */
export function Asistente({pantalla,llena}){const [baja,sb]=useState(false);
  useEffect(()=>{estado();addEventListener('click',()=>abreSonido(300),{capture:true,once:true});let y0=scrollY;const f=()=>{const y=Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight)),d=y-y0;if(Math.abs(d)<6&&y>8)return;y0=y;sb(d>0&&y>30)};addEventListener('scroll',f,{passive:true});return()=>removeEventListener('scroll',f)},[]);
  useEffect(()=>{sb(false);dejaCuento();if(A.abierto)cierraAsis();if(A.oye)dejaVoz();
    /* El enlace que pone la voz («/#hablar-agent_…»): se toca una vez y vale para todos los aparatos */
    const id=/^hablar-(agent_\w+)$/.exec(pantalla)?.[1];if(id)api.api.put('/api/v27/asistente/agente',{id}).then(estado).then(()=>avisa('Hecho. Ya puedes hablar con Javi')).catch(e=>avisa(api.describeApiError(e),null,true)).finally(()=>ir('hoy'))},[pantalla]);
  const tapa=llena||U.hoja||U.camara||U.momento||U.hola,oye=!!A.oye,yendose=A.abierto&&!A.pulsa&&Date.now()-A.suelta<240;
  useEffect(()=>{if(tapa||javiQuitado()||pantalla!=='hoy')return;const i=setInterval(()=>{const n=S.listo&&libre(2)&&loNuevo();if(n)cuenta(n);else if(puedeContar())cuenta();else if(seEcha()&&libre(SUEÑO-4))cuenta(null,true)},1000);return()=>{clearInterval(i);dejaCuento()}},[!!tapa,pantalla]);
  if(javiQuitado()||tapa&&!A.abierto&&!oye)return null;
  return html`${A.abierto&&html`<${Chat}/>`}${oye&&html`<${Escucha}/>`}${(!A.abierto||oye||A.pulsa==='app'||yendose)&&html`<div class=${'as-b'+(baja&&!oye?' baja':'')+(oye?' oye':'')+(A.pulsa==='app'?' pulsa':yendose?' se-va':'')+(U.aviso?' con-av':'')} key="b">${(oye||A.pulsa==='app')&&html`<i class="as-onda"/>`}<button aria-label=${oye&&A.oye.fijo?'Mandar':'Javi, el asistente. Toca para escribir, mantén pulsado para hablar'} ...${gesto('app',300)}>${oye&&A.oye.fijo?html`<${Ico} n="arr" t=${30} g=${2.3}/>`:html`<svg class="as-aro" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="35"/></svg><${Javi} lee=${enBoton} clip=${[40,48,31]}/>`}</button>${A.cuenta&&!oye&&html`<${Bocadillo} key=${A.cuenta.t} c=${A.cuenta}/>`}</div>`}`}

/* ── En Más: lo que gasta y lo que no encontró ── */
const sueltas=(sab,ssab)=>html`<button class="bt t" onClick=${()=>{ponSabias(!sab);ssab(!sab);cierra();avisa(sab?'Ya no cuenta cosas solo en este aparato':'Vuelve a contar cosas en Hoy')}}>${sab?'Que no cuente cosas solo':'Que cuente cosas en Hoy'}</button>`;
/* Para la tienda: qué se le puede pedir. Lo mismo que dice él en la presentación (`hola.js`) */
export const PARA_QUE=[['precios','«¿A cuánto salen 8 tornillos del 6 con tuerca?»','El precio y la suma.'],['falta','«No quedan racores de 20»','Lo apunta y se lo dice a Andrés.'],['encargos','«Para José, 4 rejillas de 20»','Te prepara el pedido.'],['nota','«Dile a Andrés que ha llamado el de Roca»','Le deja el recado.']];
const verTienda=()=>hoja('Javi, el asistente',()=>{const [sab,ssab]=useState(quiereSabias());return html`<div class="pila"><p>Está abajo, a la derecha. ${seHabla()?'Tócalo para escribirle o mantenlo pulsado para hablarle.':'Tócalo y escríbele lo que necesites.'}</p><ol class="hola-p">${PARA_QUE.map(([i,a,b])=>html`<li><span class="av v"><${Ico} n=${i} t=${24} g=${2.2}/></span><span><b>${a}</b><small>${b}</small></span></li>`)}</ol><p class="nota">No firma, no borra, no cambia precios ni manda mensajes. Si apunta algo mal, dale a «Deshacer».</p><button class="bt f g t" onClick=${()=>{cierra();abreAsis()}}>Preguntarle algo</button>${sueltas(sab,ssab)}</div>`});
export const verAsis=()=>!esAdmin()?verTienda():hoja('Javi, el asistente',()=>{const [e,se]=useState(A.est),[sab,ssab]=useState(quiereSabias());useEffect(()=>{estado().then(se)},[]);if(!e||e.gasto==null)return html`<p class="nota">Mirándolo…</p>`;const g=e.gasto<.01&&e.gasto>0?'menos de 0,01 $':`${e.gasto.toFixed(2).replace('.',',')} $`;
  return html`<div class="pila"><dl class="datos"><div class="dato"><dt>Preguntas este mes</dt><dd>${e.preguntas}</dd></div><div class="dato"><dt>Gastado este mes</dt><dd>${g} de ${String(e.tope).replace('.',',')}</dd></div><div class="dato"><dt>Hablarle</dt><dd>${e.agente||e.voz?'Puesto':'Falta un paso'}</dd></div>${!e.agente&&html`<div class="dato"><dt>Su voz</dt><dd>${e.habla?e.voz_nombre||'La primera de la lista':'La del aparato'}</dd></div>`}</dl>${!e.agente&&!e.voz&&html`<button class="bt g t" onClick=${falta}>Ponerlo</button>`}${e.agente&&html`<p class="nota">Lo gastado es de lo que le escribes. Hablar va en tu plan de ElevenLabs.</p>`}${!e.agente&&e.habla&&html`<button class="bt t" onClick=${()=>{prepara();verVoces()}}>Elegir su voz</button>`}${!e.ia&&html`<p class="tar">Falta la clave de la IA en el servidor.</p>`}
   ${e.nada.length>0&&html`<section class="pila"><h2 class="h2">Lo que buscaste y no está</h2><p class="nota">Por si conviene meterlo en alguna tarifa.</p><div>${e.nada.map(t=>html`<div class="par"><span style="color:var(--t)">${t}</span></div>`)}</div></section>`}${sueltas(sab,ssab)}<p class="nota">Tus apuntes solo los ves tú. Patricia, Oscar y la tienda tienen a Javi sin nada de eso; se lo puedes quitar a cada uno en «Quién tiene la 2027».</p></div>`});

/* Elegir la voz: se oye la muestra y, al ponerla, saluda con ella */
const EDAD={young:'joven',middle_aged:'de mediana edad',old:'mayor'};
export const verVoces=()=>hoja('Su voz',()=>{const [d,sd]=useState(null),[mal,sm]=useState(''),[son,ss]=useState(null),a=useRef();
  useEffect(()=>{api.api.get('/api/v27/asistente/voces').then(r=>sd(r.data)).catch(e=>sm(api.describeApiError(e)));return()=>a.current?.pause()},[]);
  const oir=v=>{a.current?.pause();if(son===v.id)return ss(null);const x=a.current=new Audio(v.muestra);x.onended=()=>ss(null);x.onerror=()=>{ss(null);avisa('No se pudo oír esa muestra',null,true)};ss(v.id);x.play().catch(()=>ss(null))};
  const pone=async v=>{a.current?.pause();ss(null);prepara();try{await api.api.put('/api/v27/asistente/voces',{id:v.id,de:v.de,nombre:v.nombre});sd({...d,puesta:v.id});if(A.est)A.est.voz_nombre=v.nombre;U.pinta();habla('Hola, Andrés. Desde ahora te contesto yo.',m=>avisa(m,null,true))}catch(e){avisa(api.describeApiError(e),null,true)}};
  return html`<div class="pila">${mal?html`<p class="tar">${mal}</p>`:!d?html`<p class="nota">Buscando tus voces y las de España…</p>`:html`<p class="nota">Toca el altavoz para oírla y el nombre para ponerla.</p><div class="as-voces">${d.voces.map(v=>html`<div key=${v.id} class=${v.id===d.puesta?'si':''}><button class="oir" aria-label=${`${son===v.id?'Parar':'Oír'} a ${v.nombre}`} disabled=${!v.muestra} onClick=${()=>oir(v)}><${Ico} n=${son===v.id?'x':'voz'} t=${20} g=${2}/></button><button class="pon" aria-pressed=${v.id===d.puesta} onClick=${()=>pone(v)}><b>${v.nombre}</b><span>${[v.mujer==null?'':v.mujer?'Mujer':'Hombre',EDAD[v.edad],v.mia&&'de tu cuenta'].filter(Boolean).join(', ').replace(/^d/,'D')}</span></button>${v.id===d.puesta&&html`<${Ico} n="ok" t=${20} g=${2.4}/>`}</div>`)}</div>`}</div>`});
