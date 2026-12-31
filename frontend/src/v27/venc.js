// Vencimientos (Andrés; Manolo solo lo mira): cuándo sale el dinero, a quién se le paga y qué facturas hay que mirar.
import { html, S, haz, avisa, hoja, cierra, api, Ico, Cab, Av, Seccion, Largo, Vacio, Girando, useState, useRef, esAdmin, esManolo, eur, pl, casa, fecha, fLarga, fCorta, mes } from './nucleo.js';
const TV=['venc'];const VACIAS=[];
/* ── Cuentas ── */
const dif=iso=>Math.round((new Date(iso+'T12:00:00')-fecha(0))/864e5);
const iso=n=>{const d=fecha(n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
export const facs=()=>(S.facturas||VACIAS).filter(f=>f.estado!=='quita');
export const plazos=F=>F.flatMap(f=>f.pz.map((x,k)=>({f,id:f.id,p:f.p,num:f.num,d:x.d,t:x.t,k:k+1,K:f.pz.length}))).sort((a,b)=>a.d-b.d||b.t-a.t);
const suma=(V,a=-1e9,b=1e9)=>V.reduce((s,x)=>x.d>=a&&x.d<=b?s+x.t:s,0);
/* Desde cuándo hay facturas apuntadas (en días): las cuentas de «lo normal» no pueden ir más atrás */
const desdeH=()=>{const F=facs();return F.length?Math.max(-365,Math.min(...F.flatMap(f=>f.pz.map(x=>x.d)),0)):0};
const mesesH=()=>Math.max(1,Math.min(12,-desdeH()/30.4));
const enMeses=()=>desdeH()<=-355?'En los últimos 12 meses':'Desde '+mes(desdeH())+(fecha(desdeH()).getFullYear()<fecha(0).getFullYear()&&fecha(0).getMonth()<=fecha(desdeH()).getMonth()?' de '+fecha(desdeH()).getFullYear():'');
const medio=L=>{const a=[...L].sort((x,y)=>x-y);return a.length?a[a.length>>1]:0};
const LU=()=>-((fecha(0).getDay()+6)%7);
/* Primer y último día (en días desde hoy) del mes que está a n meses de este */
const elMes=n=>{const h=fecha(0),a=new Date(h.getFullYear(),h.getMonth()+n,1,12),b=new Date(h.getFullYear(),h.getMonth()+n+1,0,12);return[Math.round((a-h)/864e5),Math.round((b-h)/864e5)]};
/* Lo normal de un proveedor: importe del medio y a cuántos días suele vencer */
const normal=p=>{const L=facs().filter(f=>f.p===p&&f.t>0);const D=L.filter(f=>f.pz.length&&f.pz.at(-1).d>=f.fd&&f.pz.at(-1).d-f.fd<=365).map(f=>f.pz.at(-1).d-f.fd);return{t:medio(L.map(f=>f.t)),dias:D.length?medio(D):null,n:L.length}};
const grande=x=>x.t>=S.vaj.umbral;
const e0=v=>eur(Math.round(v),0).replace("-","−");
const n0=v=>Math.round(v).toLocaleString('es-ES',{useGrouping:'always'});
const cap=s=>s[0].toUpperCase()+s.slice(1);
const m3=n=>mes(n).slice(0,3);
const rango=(a,b)=>a===b?fLarga(a).toLowerCase():mes(a)===mes(b)?`del ${fecha(a).getDate()} al ${fecha(b).getDate()} de ${mes(b)}`:`del ${fecha(a).getDate()} de ${mes(a)} al ${fecha(b).getDate()} de ${mes(b)}`;
/* «hoy», «mañana», «el domingo 17 de enero» */
const elDia=d=>d>=0&&d<2||d===-1?cuando(d).toLowerCase():'el '+fLarga(d).toLowerCase();
const cuando=d=>d===0?'Hoy':d===1?'Mañana':d===-1?'Ayer':fLarga(d);
/* Lo que se carga ya: hoy, mañana y pasado; los viernes, hasta el lunes. Para la pantalla de Hoy */
export function vencen(){if(!S.facturas)return{V:[],t:0,hasta:''};const v=fecha(0).getDay()===5,V=plazos(facs()).filter(x=>x.d>=0&&x.d<=(v?3:2));return{V,t:suma(V),hasta:v?'el lunes':'pasado mañana'}}

/* ── Lo que conviene mirar ── */
function raras(){const F=facs(),vis=new Set();return F.filter(f=>f.fd>-120&&f.estado!=='ok'&&!f.cambiada).map(f=>{const n=normal(f.p),kd=[f.p,f.t,f.fd].join('|'),o=f.t>0&&F.find(x=>x!==f&&x.p===f.p&&x.t===f.t&&x.fd===f.fd&&x.num!==f.num);
  const prop=n.dias!=null&&n.n>1?f.fd+n.dias:null,su=f.pz.reduce((a,x)=>a+x.t,0);
  if(!f.pz.length)return f.fd<-45?null:{f,k:'sin',m:'No dice cuándo se carga.',prop,dias:n.dias};
  if(f.pz[0].d<f.fd-1)return{f,k:'antes',m:'La fecha del vencimiento es anterior a la de la factura: se leyó mal.',prop,dias:n.dias};
  if(f.pz.at(-1).d>f.fd+180)return{f,k:'lejos',m:'Vence a más de seis meses: puede que se leyera mal.',prop,dias:n.dias};
  if(f.pz.some(x=>!x.t))return{f,k:'importe',m:'No se ha leído el importe de algún plazo.'};
  if(f.pz.length>1&&f.t&&Math.abs(su-f.t)>1)return{f,k:'suma',m:`Los plazos suman ${eur(su)} y la factura es de ${eur(f.t)}.`};
  if(o&&!vis.has(kd)){vis.add(kd);return{f,k:'dup',m:`Parece repetida: hay otra igual, la n.º ${o.num||'sin número'}, del mismo día.`}}
  if(f.pz.at(-1).d>=0&&n.n>3&&f.t>1.8*n.t&&f.t>800)return{f,k:'alta',m:`Es ${(f.t/n.t).toLocaleString('es-ES',{maximumFractionDigits:1})} veces lo normal en ${f.p}, que son unos ${e0(n.t)}.`};
  return null}).filter(Boolean)}
const corrige=(f,d,msg,ya)=>haz({msg,ya,api:()=>api.api.post('/api/v27/vencimientos/corregir',{file_id:f.id,...d}),des:()=>api.api.post('/api/v27/vencimientos/corregir',{file_id:f.id,deshacer:true}),toca:TV});
const ponFecha=(f,d)=>{const n=typeof d==='number'?d:dif(d);return corrige(f,{fecha:iso(n)},`${f.p}: se carga ${elDia(n)}`,()=>{f.pz=[{d:n,t:f.t}];f.cambiada=true})};

/* ── Hojas: una factura y un proveedor ── */
const otraFecha=f=>hoja('¿Cuándo se carga?',()=>{const [v,sv]=useState(f.pz[0]&&f.pz[0].d>=f.fd?iso(f.pz[0].d):'');return html`<div class="pila"><p class="nota">${f.p}, ${eur(f.t)}. Factura del ${fLarga(f.fd).toLowerCase()}.</p><label class="campo"><span>Fecha</span><input id="v-f" type="date" min=${iso(f.fd)} value=${v} onInput=${e=>sv(e.target.value)}/></label><button class="bt f g t" disabled=${!v} onClick=${()=>{cierra();ponFecha(f,v)}}>Guardar</button></div>`});
export const verFac=id=>{const f=facs().find(x=>x.id===id);if(!f)return;hoja(f.p,()=>{const n=normal(f.p);return html`<div class="pila"><p class="v-gr">${eur(f.t)}</p><div class="datos"><div class="dato"><dt>Factura</dt><dd>${f.num||'Sin número'}</dd></div><div class="dato"><dt>Fecha</dt><dd>${fLarga(f.fd)}</dd></div>${f.pz.length?f.pz.map((x,i)=>html`<div class="dato"><dt>${f.pz.length>1?`Plazo ${i+1} de ${f.pz.length}`:x.d<0?'Se cargó':'Se carga'}</dt><dd>${f.pz.length>1?`${eur(x.t)}, `:''}${x.d<0&&f.pz.length>1?'cargado el ':''}${f.pz.length>1?fCorta(x.d):fLarga(x.d)}</dd></div>`):html`<div class="dato"><dt>Se carga</dt><dd class="rojo-t">No lo dice</dd></div>`}${n.n>2&&html`<div class="dato"><dt>Lo normal en este proveedor</dt><dd>${e0(n.t)}</dd></div>`}${f.forma&&html`<div class="dato"><dt>Cómo se paga</dt><dd>${f.forma}</dd></div>`}</div>${f.cambiada&&html`<p class="nota">${esAdmin()?'La fecha la pusiste tú.':'La fecha la puso Andrés.'} ${esAdmin()&&html`<button class="lnk" onClick=${()=>{cierra();haz({msg:'Vuelve la fecha de la factura',api:()=>api.api.post('/api/v27/vencimientos/corregir',{file_id:f.id,deshacer:true}),toca:TV})}}>Volver a la de la factura</button>`}</p>`}
  ${f.url&&html`<a class="bt f g t" href=${f.url} target="_blank" rel="noopener"><${Ico} n="factura"/>Abrir la factura</a>`}<div class="bts">${esAdmin()&&html`<button class="bt" onClick=${()=>otraFecha(f)}>Cambiar la fecha</button>`}<button class="bt" onClick=${()=>verProv(f.p)}>Ver proveedor</button></div></div>`})};
export const verProv=p=>hoja(p,()=>{const F=facs().filter(f=>f.p===p),V=plazos(F),n=normal(p),q=V.filter(x=>x.d>=0),h=V.filter(x=>x.d<0).reverse(),anio=suma(V,-365,-1),tot=suma(plazos(facs()),-365,-1),fm=[...new Set(F.map(f=>f.forma).filter(Boolean))][0];const M=[-5,-4,-3,-2,-1,0,1,2].map(i=>{const [a,b]=elMes(i);return{k:i,a,b,hecho:suma(V,a,Math.min(b,-1)),por:suma(V,Math.max(a,0),b),et:m3(a)}});
  return html`<div class="pila"><div><p class="v-gr">${eur(suma(q))}</p><p class="nota">${q.length?`por cargar en ${pl(q.length,'recibo')}. El próximo, ${fCorta(q[0].d)}`:'Ahora mismo no se le debe nada'}</p></div><${Cols} items=${M} alto=${110}/><${Clave}/>
  <div class="datos">${n.dias!=null&&html`<div class="dato"><dt>Suele vencer</dt><dd>${`a ${n.dias} días`}</dd></div>`}${fm&&html`<div class="dato"><dt>Cómo se paga</dt><dd>${fm}</dd></div>`}<div class="dato"><dt>Una factura normal</dt><dd>${e0(n.t)}</dd></div><div class="dato"><dt>${enMeses()}</dt><dd>${e0(anio)}</dd></div>${tot>0&&anio>0&&html`<div class="dato"><dt>De todo lo que se paga</dt><dd>${`${Math.max(1,Math.round(anio/tot*100))} de cada 100 €`}</dd></div>`}</div>
  ${q.length>0&&html`<${Seccion} t="Por cargar"><${Largo} items=${q} n=${5} pinta=${x=>html`<${Rec} x=${x} con/>`}/><//>`}${h.length>0&&html`<${Seccion} t="Ya cargado"><${Largo} items=${h} n=${3} pinta=${x=>html`<${Rec} x=${x} con/>`}/><//>`}</div>`});

/* Un recibo: quién, qué factura y cuánto */
const Rec=({x,con})=>html`<button class="rec" onClick=${()=>verFac(x.id)}>${!con&&html`<${Av} n=${x.p}/>`}<span class="x"><b>${con?cap(cuando(x.d)):x.p}</b><span>${x.num?`n.º ${x.num}`:'Sin número'}${x.K>1?`, plazo ${x.k} de ${x.K}`:''}</span></span><span class=${'im-e'+(x.d>=0&&grande(x)?' gr':'')}>${eur(x.t)}</span></button>`;

/* ── Barras: una por semana o por mes. Claro, lo ya cargado; fuerte, lo que falta; raya, lo normal ── */
function Cols({items,refe,sel,on,alto=150}){const M=Math.max(...items.map(x=>x.hecho+x.por),refe||0,1),pc=v=>v/M*84;
  return html`<div class="vc" style=${`--n:${items.length};--h:${alto}px`}>${refe>0&&html`<span class="vc-r" style=${`bottom:calc(26px + var(--h)*${pc(refe)/100})`}></span>`}${items.map(x=>{const t=x.hecho+x.por,T=on?'button':'div';return html`<${T} class=${'vc-c'+(sel===x.k?' sel':'')+(sel!=null&&sel!==x.k?' otra':'')} aria-pressed=${on?sel===x.k:undefined} aria-label=${`${cap(rango(x.a,x.b))}: ${eur(t)}`} title=${`${cap(rango(x.a,x.b))}: ${eur(t)}`} onClick=${on?()=>on(x):undefined}><span class="vc-z"><span class="vc-v" style=${`bottom:${pc(t)}%`}>${t?n0(t):'0'}</span>${x.hecho>0&&html`<i class="he" style=${`height:${pc(x.hecho)}%;bottom:0${x.por>0?';border-radius:0':''}`}></i>`}${x.por>0&&html`<i style=${`height:${pc(x.por)}%;bottom:${x.hecho>0?`calc(${pc(x.hecho)}% + 2px)`:0}`}></i>`}</span><span class="vc-e">${x.et}</span><//>`})}</div>`}
const Clave=({refe,q})=>html`<div class="leye"><span><i class="k-he"></i>Ya cargado</span><span><i class="k-po"></i>Por cargar</span>${refe>0&&html`<span><i class="k-re"></i>Lo normal en ${q}: ${e0(refe)}</span>`}</div>`;

/* ── El mes en calendario: más oscuro, más dinero ese día ── */
const tono=t=>{const u=S.vaj.umbral;return t<=0?0:t<u*.25?1:t<u*.6?2:t<u?3:4};
function Calen({V,n,sn,sel,on}){const [a,b]=elMes(n),d0=a-((fecha(a).getDay()+6)%7),N=Math.ceil((b-d0+1)/7)*7;
  return html`<div class="mando-f"><h2>${`${cap(mes(a))} de ${fecha(a).getFullYear()}`}</h2><button class="fle" aria-label="Mes anterior" disabled=${elMes(n)[0]<=desdeH()} onClick=${()=>sn(n-1)}><${Ico} n="ant"/></button><button class="fle" aria-label="Mes siguiente" disabled=${n>=3} onClick=${()=>sn(n+1)}><${Ico} n="sig"/></button></div>
  <div class="vk">${['L','M','X','J','V','S','D'].map(x=>html`<span class="cm-l">${x}</span>`)}${Array.from({length:N},(_,i)=>{const d=d0+i,t=suma(V,d,d),fu=d<a||d>b;return fu?html`<span></span>`:html`<button class=${`vk-d t${tono(t)}${d<0?' ya':''}${d===0?' hoy':''}${sel===d?' sel':''}`} disabled=${!t} aria-label=${`${fLarga(d)}: ${t?eur(t):'nada'}`} title=${t?eur(t):''} onClick=${()=>on(d)}><b>${fecha(d).getDate()}</b>${t>0&&html`<span>${n0(t)}</span>`}</button>`})}</div>
  <div class="leye"><span><span class="esc"><i class="t1"></i><i class="t2"></i><i class="t3"></i><i class="t4"></i></span>De poco a ${e0(S.vaj.umbral)} o más en un día</span></div>`}

/* ── Día a día ── */
function DiaADia({V,sel,quita}){const [ya,sya]=useState(false);const L=V.filter(x=>sel?x.d>=sel.a&&x.d<=sel.b:ya?x.d<0&&x.d>=-45:x.d>=0);const G=[];(ya&&!sel?[...L].reverse():L).forEach(x=>{if(G.at(-1)?.d!==x.d)G.push({d:x.d,L:[]});G.at(-1).L.push(x)});
  return html`<section class="pila dad" id="dad"><h2 class="h2">${sel?cap(rango(sel.a,sel.b)):'Día a día'}${sel&&html`<small>${eur(suma(L))}</small>`}</h2><div class="pes">${sel?html`<button class="on" onClick=${quita}>Quitar el filtro<${Ico} n="x" t=${16}/></button>`:[[false,'Por cargar'],[true,'Ya cargado']].map(([k,t])=>html`<button class=${ya===k?'on':''} aria-pressed=${ya===k} onClick=${()=>sya(k)}>${t}</button>`)}</div>
  ${G.length?html`<${Largo} key=${(sel?sel.a+'/'+sel.b:'')+ya} items=${G} n=${5} pinta=${g=>html`<div class="dd">${!(sel&&sel.a===sel.b)&&html`<div class="dd-c"><b>${cuando(g.d)}</b><span>${g.L.length>1?eur(suma(g.L)):''}</span></div>`}${g.L.map(x=>html`<${Rec} x=${x}/>`)}</div>`}/>`:html`<p class="nota">No se carga nada.</p>`}</section>`}

/* ── Tres pestañas: cuándo, a quién y facturas ── */
function Cuando({V}){const [z,sz]=useState('semanas'),[sel,ss]=useState(null),[n,sn]=useState(0);const lu=LU();
  const W=Array.from({length:8},(_,i)=>{const a=lu+7*i,b=a+6;return{k:i,a,b,hecho:suma(V,a,Math.min(b,-1)),por:suma(V,Math.max(a,0),b),et:i?html`${fecha(a).getDate()}<small>${m3(a)}</small>`:html`Esta<small>semana</small>`}}),sw=Math.min(12,Math.floor((lu-desdeH())/7)),rw=sw>=4?suma(V,lu-7*sw,lu-1)/sw:0;
  const M=[-4,-3,-2,-1,0,1,2].map(i=>{const [a,b]=elMes(i);return{k:i,a,b,hecho:suma(V,a,Math.min(b,-1)),por:suma(V,Math.max(a,0),b),et:html`${cap(m3(a))}`}}),mm=[1,2,3,4,5,6].filter(i=>elMes(-i)[0]>=desdeH()),rm=mm.length>=2?mm.reduce((s,i)=>s+suma(V,...elMes(-i)),0)/mm.length:0;
  const fu=W.reduce((x,y)=>y.por>x.por?y:x),px=M[fecha(0).getDate()<15?4:5];const elige=x=>{ss(sel&&sel.k===x.k?null:{k:x.k,a:x.a,b:x.b});if(innerWidth<1000&&!(sel&&sel.k===x.k))setTimeout(()=>document.getElementById('dad')?.scrollIntoView({behavior:'smooth',block:'start'}),60)};
  const G=V.filter(x=>x.d>=0&&x.d<=S.vaj.dias&&grande(x));
  return html`<div class="cuerpo dos"><div class="pila v-iz">${G.length>0&&html`<div class="pila">${G.map(x=>html`<button class="avi gra" onClick=${()=>verFac(x.id)}><${Ico} n="aviso" t=${20}/><span><b>${x.p}, ${eur(x.t)}</b><br/>Se carga ${elDia(x.d)}</span></button>`)}</div>`}
   <section class="pila"><div class="seg tres" role="tablist" aria-label="Cómo verlo">${[['semanas','Semanas'],['cal','Calendario'],['meses','Meses']].map(([k,t])=>html`<button role="tab" aria-selected=${z===k} class=${z===k?'on':''} onClick=${()=>{sz(k);ss(null)}}>${t}</button>`)}</div>
   ${z==='semanas'?html`<p class="v-fr">${fu.por>0?html`La semana más fuerte es ${fu.k?rango(fu.a,fu.b):'esta'}: <b>${e0(fu.por)}</b>.`:'No hay nada por cargar.'}</p><${Cols} items=${W} refe=${rw} sel=${sel?.k} on=${elige}/><${Clave} refe=${rw} q="una semana"/>`
    :z==='meses'?html`<p class="v-fr">${cap(mes(px.a))} lleva <b>${e0(px.hecho+px.por)}</b>${!rm?'.':px.hecho+px.por<rm*.9?`. Lo normal son ${e0(rm)}: aún faltan facturas por llegar.`:px.hecho+px.por>rm*1.15?`, más de lo normal, que son ${e0(rm)}.`:', más o menos lo normal.'}</p><${Cols} items=${M} refe=${rm} sel=${sel?.k} on=${elige}/><${Clave} refe=${rm} q="un mes"/>`
    :html`<${Calen} V=${V} n=${n} sn=${x=>{sn(x);ss(null)}} sel=${sel?.k} on=${d=>elige({k:d,a:d,b:d})}/>`}</section></div>
   <${DiaADia} V=${V} sel=${sel} quita=${()=>ss(null)}/></div>`}

function AQuien({V}){const [z,sz]=useState('por');const m={};V.forEach(x=>{if(z==='por'?x.d>=0:x.d<0&&x.d>=-365){const o=m[x.p]||(m[x.p]={p:x.p,t:0,n:0,pr:x.d});o.t+=x.t;o.n++}});const L=Object.values(m).sort((a,b)=>b.t-a.t),T=L.reduce((a,x)=>a+x.t,0),M=L[0]?.t||1;let ac=0,k=0;while(k<L.length&&ac<T/2)ac+=L[k++].t;
  return html`<div class="cuerpo"><section class="pila"><div class="seg v-seg" role="tablist" aria-label="Qué ver">${[['por','Por cargar'],['anio',enMeses().replace('En los últimos','Últimos')]].map(([i,t])=>html`<button role="tab" aria-selected=${z===i} class=${z===i?'on':''} onClick=${()=>sz(i)}>${t}</button>`)}</div>
  ${!L.length?html`<p class="v-fr">No hay nada.</p>`:html`<p class="v-fr"><b>${e0(T)}</b> entre ${pl(L.length,'proveedor','proveedores')}. ${k<L.length?`La mitad se va en ${k===1?'uno':k}: ${L.slice(0,k).map(x=>x.p).join(', ').replace(/, ([^,]*)$/,' y $1')}.`:''}</p>`}
  <${Largo} key=${z} items=${L} n=${6} cols pinta=${x=>html`<button class="vp" onClick=${()=>verProv(x.p)}><${Av} n=${x.p}/><span class="x"><span class="vp-1"><b>${x.p}</b><b>${z==='por'?eur(x.t):e0(x.t)}</b></span><i><u style=${`width:${Math.max(x.t/M*100,1.5)}%`}></u></i><span class="vp-2">${z==='por'?`${pl(x.n,'recibo')}, el próximo ${fCorta(x.pr)}`:`${pl(x.n,'recibo')}, ${e0(x.t/mesesH())} al mes`}</span></span></button>`}/></section></div>`}

function Facturas({F}){const [q,sq]=useState('');const ad=esAdmin(),R=ad?raras():[],B=q.trim()?F.filter(f=>casa(`${f.p} ${f.num}`,q)):F;
  const Fa=f=>html`<button class="rec" onClick=${()=>verFac(f.id)}><${Av} n=${f.p}/><span class="x"><b>${f.p}</b><span>${f.num?`n.º ${f.num}, `:''}${fCorta(f.fd)}</span><span>${f.pz.length?`${f.pz.at(-1).d<0?'Cargada':'Se carga'} ${f.pz.map(x=>fCorta(x.d)).join(' y ')}`:html`<em class="rojo-t">Sin fecha de cargo</em>`}</span></span><span class="im-e">${eur(f.t)}</span></button>`;
  return html`<div class="cuerpo"><div class="bus"><label><${Ico} n="lupa"/><input id="v-q" type="search" placeholder="Proveedor o número" aria-label="Buscar factura" value=${q} onInput=${e=>sq(e.target.value)}/></label>${q&&html`<button class="x" aria-label="Borrar" onClick=${()=>sq('')}><${Ico} n="x"/></button>`}</div>
  ${ad&&!q.trim()&&(R.length?html`<section class="pila"><h2 class="h2">Para revisar<small>${R.length}</small></h2><div class="v-rev">${R.map(({f,k,m,prop,dias})=>html`<article class="tar pila"><button class="t-b vr-c" onClick=${()=>verFac(f.id)}><b>${f.p}</b><b>${eur(f.t)}</b></button><p>${m}${prop!=null?` Suele ser a ${dias} días.`:''}</p>${ad&&html`<div class="bts">${prop!=null?html`<button class="bt f" onClick=${()=>ponFecha(f,prop)}>Poner el ${fCorta(prop)}</button><button class="bt bl" onClick=${()=>otraFecha(f)}>Otra fecha</button>`:['sin','antes','lejos'].includes(k)?html`<button class="bt f" onClick=${()=>otraFecha(f)}>Poner la fecha</button>${f.url&&html`<a class="bt bl" href=${f.url} target="_blank" rel="noopener">Abrir la factura</a>`}`:k==='dup'?html`<button class="bt f" onClick=${()=>corrige(f,{estado:'quita'},'Quitada: contaba dos veces',()=>{f.estado='quita'})}>Es la misma</button><button class="bt bl" onClick=${()=>corrige(f,{estado:'ok'},'Se quedan las dos',()=>{f.estado='ok'})}>Son distintas</button>`:html`<button class="bt f" onClick=${()=>corrige(f,{estado:'ok'},'Revisada',()=>{f.estado='ok'})}>Está bien</button>${f.url&&html`<a class="bt bl" href=${f.url} target="_blank" rel="noopener">Abrir la factura</a>`}`}</div>`}</article>`)}</div></section>`:html`<p class="vl-r si"><${Ico} n="ok" t=${20}/><span>No hay nada que revisar.</span></p>`)}
  <section class="pila"><h2 class="h2">${q.trim()?'Encontradas':'Últimas recibidas'}${q.trim()&&html`<small>${B.length}</small>`}</h2>${B.length?html`<${Largo} key=${q} items=${B} n=${6} cols pinta=${Fa}/>`:html`<p class="nota">No hay ninguna con «${q.trim()}».</p>`}</section></div>`}

const num=s=>{const v=parseFloat(String(s).replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3})/g,'').replace(',','.'));return isFinite(v)?v:null};
/* ── Avisos ── */
const ajustes=()=>hoja('Avisos',()=>{const [u,su]=useState(n0(S.vaj.umbral)),[d,sd]=useState(S.vaj.dias);const v=num(u);return html`<div class="pila"><p class="nota">A las 9 te llega al móvil lo que se carga ese día. Las facturas grandes te avisan antes, una sola vez.</p><label class="campo"><span>Una factura es grande desde</span><input id="v-u" inputmode="decimal" value=${u} onInput=${e=>su(e.target.value)}/></label><div class="lin-c" style="justify-content:space-between"><b>Avisar antes</b><span class="cuenta"><button aria-label="Menos días" disabled=${d<=1} onClick=${()=>sd(d-1)}>−</button><b style="min-width:64px">${pl(d,'día')}</b><button aria-label="Más días" disabled=${d>=30} onClick=${()=>sd(d+1)}>+</button></span></div><button class="bt f g t" disabled=${!(v>=0)} onClick=${()=>{cierra();const a=S.vaj;haz({msg:'Avisos guardados',ya:s=>{s.vaj={umbral:v,dias:d}},api:()=>api.putVencAjustes({umbral:v,dias_antes:d}),des:()=>api.putVencAjustes({umbral:a.umbral,dias_antes:a.dias}),toca:TV})}}>Guardar</button></div>`});

let T0='cuando';
/* Para Manolo es un apartado del menú: sin flecha para volver */
const Cb=o=>html`<${Cab} raiz ...${esManolo()?{}:{atras:'Más',padre:'mas'}} t="Vencimientos" ...${o}/>`;
export function Vencimientos(){return S.facturas?html`<${Venc1}/>`:html`<${Cb}/><div class="pag main">${S.listo?html`<p class="tar">No se han podido traer las facturas. Vuelve a abrirlo en un momento.</p>`:html`<${Girando} t="Sumando las facturas…"/>`}</div>`}
function Venc1(){const [t,st]=useState(T0);const F=facs(),V=plazos(F),q=V.filter(x=>x.d>=0),s7=V.filter(x=>x.d>=0&&x.d<7),r=esAdmin()?raras().length:0;const pone=x=>{T0=x;st(x)};
  return html`<${Cb} der=${esAdmin()&&html`<button class="bt b" onClick=${ajustes}><${Ico} n="ajus"/>Avisos</button>`}/><div class="pag main venc">${S.venc.atrasado>0?html`<p class="avi gra"><${Ico} n="aviso" t=${19}/><span><b>Las facturas llevan ${pl(S.venc.atrasado,'día')} sin actualizarse.</b><br/>Puede que falte alguna. ${esAdmin()?'Hay que mirar el script de las facturas.':'Avisa a Andrés.'}</span></p>`:!F.length&&html`<p class="tar">Todavía no ha llegado ninguna factura.</p>`}<div class="vh"><div class="vh-1"><span>Próximos 7 días</span><b>${eur(suma(s7))}</b><span>${s7.length?`${pl(s7.length,'recibo')}. El primero, ${elDia(s7[0].d)}: ${s7[0].p}`:'No se carga nada'}</span></div><div class="vh-2"><div><span>En 30 días</span><b>${e0(suma(V,0,30))}</b></div><div><span>En total</span><b>${e0(suma(q))}</b></div></div></div>
  <div class="tabs" role="tablist">${[['cuando','Cuándo'],['quien','A quién'],['fac','Facturas']].map(([k,n])=>html`<button role="tab" aria-selected=${t===k} class=${t===k?'on':''} onClick=${()=>pone(k)}>${n}${k==='fac'&&r>0&&html`<em class="p-r">${r}</em>`}</button>`)}</div>
  ${t==='cuando'?html`<${Cuando} V=${V}/>`:t==='quien'?html`<${AQuien} V=${V}/>`:html`<${Facturas} F=${F}/>`}${S.venc.ultima&&html`<p class="nota v-n">Salen de las facturas que se guardan para la gestoría. Última puesta al día, ${new Date(S.venc.ultima).toLocaleString('es-ES',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'})}.</p>`}</div>`}
