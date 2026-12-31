// Mis apuntes: el cuaderno personal de Andrés, lo que antes se escribía a sí mismo por WhatsApp (31/12/2026).
// Solo los ve él: no son las faltas ni los recados de la tienda, y el servidor no se los da a nadie más (`api/asistente.py`).
// Se ven al momento y se mandan después: sin cobertura esperan aquí (`cf27apuntes`) y salen solos cuando vuelve. Nada se pierde en silencio.
import {html,U,R,useState,ir,avisa,hoja,cierra,api,Ico,Cab,Largo,Vacio,isoDe,fDia,pl} from '../nucleo.js';
import {dias} from '../datos.js';

export const LISTA={traer:'Traer de Valdedo',llevar:'Llevar a Valdedo',hacer:'Por hacer'};
const K='cf27apuntes',lee=()=>{try{return JSON.parse(localStorage.getItem(K)||'[]')}catch{return[]}};
let ops=lee();
const guarda=()=>{try{localStorage.setItem(K,JSON.stringify(ops))}catch{avisa('Este aparato no tiene sitio para guardar el apunte',null,true)}};
/* Lo del servidor con lo que aún no se ha mandado encima */
const cambiado=(a,c)=>{const {id,hecho,...r}=c;return{...a,...r,...('dia' in r&&!r.dia&&!('hora' in r)?{hora:null}:{}),hecho_at:hecho===true?a.hecho_at||new Date().toISOString():hecho===false?null:a.hecho_at}};
const aplica=(L,o)=>o.q==='pon'?[...L,...o.A.filter(a=>!L.some(x=>x.clave===a.clave)).map(a=>({pide:null,dia:null,hora:null,...a,id:a.clave,created_at:o.at,hecho_at:null,sin:true}))]:o.q==='quita'?L.filter(a=>a.id!==o.id):L.map(a=>{const c=o.C.find(x=>x.id===a.id);return c?cambiado(a,c):a});
export const todos=()=>ops.reduce(aplica,[...(R.apuntes?.abiertos||[]),...(R.apuntes?.hechos||[])]);
/* Primero lo de hoy y lo atrasado (por hora), luego lo que no tiene día y al final lo de otros días */
const peso=a=>{const n=dias(a.dia);return n==null?1e6:n<=0?n*1440+(a.hora?+a.hora.slice(0,2)*60+ +a.hora.slice(3):1439):2e6+n*1440+(a.hora?+a.hora.slice(0,2)*60:0)};
export const abiertos=()=>todos().filter(a=>!a.hecho_at).sort((a,b)=>peso(a)-peso(b));
export const hechos=()=>todos().filter(a=>a.hecho_at).sort((a,b)=>a.hecho_at<b.hecho_at?1:-1);
export const enOrden=L=>[...L].sort((a,b)=>peso(a)-peso(b));
export const deHoy=a=>{const n=dias(a.dia);return n==null||n<=0};
export const porId=ids=>{const T=todos();return ids.map(i=>T.find(a=>a.id===i||a.clave===i)).filter(Boolean)};
const real=i=>porId([i])[0]?.id??i;

let mandando=false;
export async function manda(){
  if(mandando||!ops.length)return;mandando=true;
  try{while(ops.length){const o=ops[0];let r=[];
    try{if(o.q==='pon')r=(await api.api.post('/api/v27/apuntes',{apuntes:o.A})).data;else if(o.q==='cambia')r=(await api.api.put('/api/v27/apuntes',{cambios:o.C})).data;else await api.api.delete('/api/v27/apuntes/'+o.id)}
    catch(e){const s=e.response?.status;if(!s||s>=500||[401,403,408,429].includes(s))break;/* espera a que se pueda */
      ops.shift();guarda();if(s!==404)avisa((o.q==='pon'?`No se pudo guardar «${o.A[0].texto}». `:'')+api.describeApiError(e),null,true);continue}
    ops.shift();
    /* Ya tiene su número: lo que esperaba detrás de él lo coge */
    if(o.q==='pon')for(const a of r)for(const p of ops){if(p.id===a.clave)p.id=a.id;p.C?.forEach(c=>{if(c.id===a.clave)c.id=a.id})}
    guarda();R.apuntes||={abiertos:[],hechos:[]};const fuera=new Set([...r.map(a=>a.id),...(o.q==='quita'?[o.id]:[])]),T=[...R.apuntes.abiertos,...R.apuntes.hechos].filter(a=>!fuera.has(a.id)).concat(r);
    R.apuntes={abiertos:T.filter(a=>!a.hecho_at),hechos:T.filter(a=>a.hecho_at)}}}
  finally{mandando=false;U.pinta()}
}
const pon=o=>{ops.push(o);guarda();U.pinta();manda()};
let n=0;const clave=()=>'a'+Date.now().toString(36)+(n++).toString(36)+Math.random().toString(36).slice(2,5);
/* Apunta y devuelve con qué se reconoce cada uno (vale antes y después de llegar al servidor) */
export const apuntaYa=L=>{const A=L.map(a=>({texto:a.texto.trim(),lista:LISTA[a.lista]?a.lista:'hacer',pide:a.pide?.trim()||null,dia:a.dia||null,hora:a.hora||null,clave:clave()})).filter(a=>a.texto);if(A.length)pon({q:'pon',A,at:new Date().toISOString()});return A.map(a=>a.clave)};
export const cambiaYa=C=>pon({q:'cambia',C:C.map(c=>({...c,id:real(c.id)}))});
export const quitaYa=ids=>{for(const i of ids){const id=real(i),o=ops.find((x,k)=>x.q==='pon'&&!(mandando&&!k)&&x.A.some(a=>a.clave===id));if(o){o.A=o.A.filter(a=>a.clave!==id);ops=ops.filter(x=>x.q!=='pon'||x.A.length);guarda();U.pinta()}else pon({q:'quita',id})}};
export const vuelvePon=a=>apuntaYa([a]);
export function vigilaApuntes(){manda();const v=()=>{if(!document.hidden)manda()},t=setInterval(v,20000);addEventListener('online',v);document.addEventListener('visibilitychange',v);return()=>{clearInterval(t);removeEventListener('online',v);document.removeEventListener('visibilitychange',v)}}

/* ── Cómo se ven ── */
export const cuando=a=>{const d=dias(a.dia);if(d==null)return'';return(d<0?(d===-1?'era para ayer':`era ${fDia(d).replace('el ','para el ')}`):`para ${fDia(d)}`)+(a.hora?` a las ${a.hora.replace(/^0/,'')}`:'')};
const tacha=(a,callado)=>{const h=!a.hecho_at;cambiaYa([{id:a.id,hecho:h}]);if(!callado&&h)avisa('Hecho',()=>cambiaYa([{id:a.id,hecho:false}]))};
export const Apu=({a,conLista,callado})=>{const c=cuando(a),t=dias(a.dia)<0&&!a.hecho_at;return html`<div class=${'apu'+(a.hecho_at?' h':'')}><button class=${'chk'+(a.hecho_at?' on':'')} aria-label=${(a.hecho_at?'Volver a pendiente: ':'Hecho: ')+a.texto} aria-pressed=${!!a.hecho_at} onClick=${()=>tacha(a,callado)}>${a.hecho_at&&html`<${Ico} n="ok" t=${17} g=${3}/>`}</button><button class="apu-x" onClick=${()=>edita(a)}><b>${a.texto}</b>${(a.pide||c||conLista||a.sin)&&html`<span>${[conLista&&LISTA[a.lista],a.pide].filter(Boolean).join(' · ')}${c&&html`${(conLista||a.pide)&&' · '}<em class=${t?'r':''}>${c}</em>`}${a.sin&&html`${(conLista||a.pide||c)&&' · '}sin mandar`}</span>`}</button></div>`};

export const edita=(a,en)=>hoja(a?'Cambiar el apunte':'Apunte nuevo',()=>{const [d,sd]=useState(a?{texto:a.texto,lista:a.lista,pide:a.pide||'',dia:a.dia||'',hora:a.hora||''}:{texto:'',lista:en||'hacer',pide:'',dia:'',hora:''}),[otro,so]=useState(!!a?.dia&&![0,1].includes(dias(a.dia)));const P=[...new Set(todos().map(x=>x.pide).filter(Boolean))].slice(0,5);
  const dia=v=>sd({...d,dia:v,hora:v?d.hora:''}),va=()=>{if(!d.texto.trim())return avisa('Falta poner qué es');cierra();const x={texto:d.texto.trim(),lista:d.lista,pide:d.pide.trim(),dia:d.dia,hora:d.hora};if(a)cambiaYa([{id:a.id,...x,pide:x.pide||null,dia:x.dia||null,hora:x.hora||null}]);else{const c=apuntaYa([x]);avisa('Apuntado',()=>quitaYa(c))}};
  return html`<form class="pila" onSubmit=${e=>{e.preventDefault();va()}}><label class="campo"><span>Qué es</span><textarea id="apu-t" rows="2" value=${d.texto} onInput=${e=>sd({...d,texto:e.target.value})}></textarea></label>
   <div class="ops">${Object.entries(LISTA).map(([k,t])=>html`<button type="button" class=${d.lista===k?'on':''} aria-pressed=${d.lista===k} onClick=${()=>sd({...d,lista:k})}>${t}</button>`)}</div>
   <div class="campo"><span>Quién lo pide</span><input id="apu-p" aria-label="Quién lo pide" autocomplete="off" placeholder="Un cliente, Manolo… o nadie" value=${d.pide} onInput=${e=>sd({...d,pide:e.target.value})}/>${!d.pide&&P.length>0&&html`<div class="ops">${P.map(p=>html`<button type="button" onClick=${()=>sd({...d,pide:p})}>${p}</button>`)}</div>`}</div>
   <div class="campo"><span>Para cuándo</span><div class="ops">${[['Sin día',''],['Hoy',isoDe(0)],['Mañana',isoDe(1)]].map(([t,v])=>html`<button type="button" class=${!otro&&d.dia===v?'on':''} onClick=${()=>{so(false);dia(v)}}>${t}</button>`)}<button type="button" class=${otro?'on':''} onClick=${()=>so(true)}>Otro día</button></div>${otro&&html`<input id="apu-d" type="date" aria-label="Día" value=${d.dia} onInput=${e=>dia(e.target.value)}/>`}</div>
   ${d.dia&&html`<label class="campo"><span>A qué hora, si quieres que te avise</span><input id="apu-h" type="time" value=${d.hora} onInput=${e=>sd({...d,hora:e.target.value})}/></label><p class="nota">${d.hora?'Te suena el móvil a esa hora':'Te avisa por la mañana, a las 8'}, si tienes puestos los avisos en Más.</p>`}
   <button class="bt f g t">Guardar</button>${a&&html`<button type="button" class="bt r t" onClick=${()=>{cierra();quitaYa([a.id]);avisa('Borrado',()=>vuelvePon(a))}}><${Ico} n="bas"/>Borrar</button>`}</form>`});
export const nuevo=l=>edita(null,l);

/* ── La pantalla: todo junto o por listas. En Hoy, lo primero ── */
export function Apuntes({p}){const f=LISTA[p]?p:null,A=abiertos(),H=hechos(),[v,sv]=useState(false),de=k=>A.filter(a=>a.lista===k);
  return html`<${Cab} atras="Hoy" padre="hoy" t="Mis apuntes" sub="Solo los ves tú" der=${html`<button class="bt b" onClick=${()=>nuevo(f)}><${Ico} n="mas" g=${2.4}/>Apunte</button>`}/><div class="pag main"><div class="cuerpo">
   ${A.length>0&&html`<div class="pes" role="group" aria-label="Qué lista">${[[null,'Todo',A.length],...Object.entries({traer:'Traer',llevar:'Llevar',hacer:'Por hacer'}).map(([k,t])=>[k,t,de(k).length])].map(([k,t,c])=>html`<button class=${f===k?'on':''} aria-pressed=${f===k} onClick=${()=>ir(k&&k!==f?'apuntes-'+k:'apuntes')}>${t} <em>${c}</em></button>`)}</div>`}
   ${Object.entries(LISTA).filter(([k])=>(!f||f===k)&&de(k).length).map(([k,t])=>html`<section class="tar apus" key=${k}><h2 class="h2">${t}<small>${de(k).length}</small></h2><${Largo} items=${de(k)} n=${f?12:6} pinta=${a=>html`<${Apu} key=${a.id} a=${a}/>`}/></section>`)}
   ${!(f?de(f):A).length&&html`<${Vacio} p="nota" t=${f?`Nada en «${LISTA[f]}»`:'No tienes nada apuntado'} d="Díselo al asistente, abajo a la derecha: «Tengo que traer de Valdedo dos sacos de cal»."/>`}
   ${H.length>0&&html`<section class="pila"><h2 class="h2">Hechos <button class="bt lin" onClick=${()=>sv(!v)}>${v?'Esconder':`Ver ${H.length===1?'el último':`los ${H.length}`}`}</button></h2>${v&&html`<div class="tar apus"><${Largo} items=${H} n=${8} pinta=${a=>html`<${Apu} key=${a.id} a=${a} conLista/>`}/></div>`}</section>`}</div></div>`}

/* En Hoy: lo que toca, cinco como mucho */
export function EnHoy(){const A=abiertos(),T=A.filter(deHoy),L=T.slice(0,5),mas=A.length-L.length;if(!A.length)return null;
  return html`<section class="pila"><h2 class="h2">Mis apuntes <button class="bt lin" onClick=${()=>ir('apuntes')}>${mas>0?`Ver los ${A.length}`:'Ver todos'}</button></h2><div class="tar apus">${L.length?html`<div class="pila">${L.map(a=>html`<${Apu} key=${a.id} a=${a} conLista/>`)}</div>`:html`<p class="nota">Nada para hoy. ${pl(A.length,'apunte')} para otro día.</p>`}</div></section>`}
