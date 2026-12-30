// Lo común: navegación, fechas, dibujos y piezas que usan todas las pantallas de la versión 2027.
import { html, useState, useEffect, useRef, useMemo } from './h.js';
import { S, U, R, pon, avisa, quitaAviso, haz, trae, api } from './estado.js';
import { getRol } from '../auth';
import { I } from './iconos.js';
import { Ilus, Dormido, Espera } from './pegatinas.js';
export { html, useState, useEffect, useRef, useMemo, S, U, R, pon, avisa, quitaAviso, haz, trae, api };

/* Una pegatina a pantalla completa que se va sola (o al tocar) */
let tMom;export const finMomento=()=>{clearTimeout(tMom);U.momento=null;U.pinta()};
export const momento=(k,d={},ms=3000)=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;clearTimeout(tMom);U.momento={k,...d,id:Math.random()};tMom=setTimeout(finMomento,ms);U.pinta()};
export const hoja=(titulo,cuerpo,ancha)=>{U.aviso=null;U.hoja={titulo,cuerpo,ancha};U.pinta()};
export const cierra=()=>{if(U.hoja?.fija)return;U.hoja=null;U.pinta()};
/* Mientras sube algo, la hoja no se cierra sin querer */
export const fijaHoja=si=>{if(U.hoja){U.hoja.fija=si;U.pinta()}};
/* Preguntar antes de algo que no tiene vuelta atrás */
export const pregunta=(t,d,si,fn,peligro)=>hoja(t,()=>html`<div class="pila"><p>${d}</p><button class=${'bt g t '+(peligro?'f ro':'f')} onClick=${()=>{cierra();fn()}}>${si}</button><button class="bt g t" onClick=${cierra}>No, dejarlo</button></div>`);

/* ── Navegar: la dirección es un nombre sencillo (/#precio-…); las pantallas de siempre siguen en la suya (/documento/12) ── */
export const ruta=()=>location.pathname==='/'?((location.hash||'').replace('#','')||'hoy'):'';
let pasos=0;
const mueve=(url,cambiando)=>{history[cambiando?'replaceState':'pushState'](cambiando?history.state:null,'',url);dispatchEvent(new PopStateEvent('popstate',{state:history.state}))};
export const ir=r=>{if(ruta()===r)return U.pinta();pasos++;mueve('/#'+r)};
export const cambia=r=>{mueve('/#'+r,true)};
export const abre=url=>{pasos++;mueve(url)};
export const volver=padre=>{if(pasos>0){pasos--;const r=location.href;history.back();setTimeout(()=>{if(location.href===r)cambia(padre||'hoy')},300)}else cambia(padre||'hoy')};
export const fuera=url=>{const w=window.open(url,'_blank');if(!w)location.href=url};

/* ── Quién es quién ── */
/* c = su color, cl = el mismo muy claro. Son los colores que cada uno tiene ya en los turnos */
export const GENTE={andres:{n:'Andrés',rol:'admin',c:'#23935A',cl:'var(--a1)',o:'var(--a1o)'},patricia:{n:'Patricia',rol:'tienda',c:'#C75089',cl:'var(--a4)',o:'var(--a4o)'},oscar:{n:'Oscar',rol:'tienda',c:'#DE8D28',cl:'var(--a3)',o:'var(--a3o)'},melchor:{n:'Melchor',rol:'reparto',c:'#3C7FCB',cl:'var(--a2)',o:'var(--a2o)'},manolo:{n:'Manolo',rol:'consulta',c:'#7B857E',cl:'var(--a5)',o:'var(--a5o)'}};
/* El ordenador y el teléfono compartidos entran con el código de la tienda: no son de nadie en concreto */
const TIENDA={n:'La tienda',rol:'tienda',c:'#23935A',cl:'var(--a1)',o:'var(--a1o)'};
export const yo=()=>GENTE[S.quien]||(getRol()==='tienda'?TIENDA:GENTE.andres);
export const nomDe=k=>GENTE[k]?.n||(k==='tienda'?'La tienda':'alguien');
export const esAdmin=()=>getRol()==='admin';
/* Qué es cada uno: admin (Andrés), tienda, reparto (Melchor) o consulta (Manolo). De aquí sale lo que ve: `App27.js` */
export const rol=()=>getRol()||'admin';
export const enTienda=()=>['admin','tienda'].includes(rol()),esMelchor=()=>rol()==='reparto',esManolo=()=>rol()==='consulta';

/* ── Fechas: en los datos van en días desde hoy (0 = hoy, -3 = hace tres) ── */
const D=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],M=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const fecha=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d};
export const fLarga=n=>{const d=fecha(n);return `${D[d.getDay()][0].toUpperCase()+D[d.getDay()].slice(1)} ${d.getDate()} de ${M[d.getMonth()]}`};
export const fCorta=n=>n===0?'hoy':n===-1?'ayer':n===1?'mañana':`${fecha(n).getDate()} ${M[fecha(n).getMonth()].slice(0,3)}${n<-300?' '+fecha(n).getFullYear():''}`;
export const fDia=n=>n===0?'hoy':n===1?'mañana':`el ${D[fecha(n).getDay()]} ${fecha(n).getDate()}`;
export const isoDe=n=>{const d=fecha(n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
export const mes=n=>M[fecha(n).getMonth()];
export const diaSem=n=>D[fecha(n).getDay()];
export const hace=n=>n===0?'hoy':n===-1?'desde ayer':`desde hace ${-n} días`;
export const ud=l=>l.c==null?'':`${Number(l.c).toLocaleString('es-ES')} ${l.u||''}`.trim();
export const pl=(n,s,p)=>`${Number(n).toLocaleString('es-ES',{useGrouping:'always'})} ${n===1?s:p||s+'s'}`;

/* ── Números y búsqueda ── */
export const eur=(v,d=2)=>v==null||!isFinite(v)?'—':v.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:'always'})+' €';
export const llano=s=>String(s??'').toLowerCase().replace(/½/g,'1/2').replace(/¼/g,'1/4').replace(/¾/g,'3/4').replace(/⅜/g,'3/8').replace(/⅛/g,'1/8').replace(/⅝/g,'5/8').replace(/[″"”']/g,'').replace(/[×*]/g,'x').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/(\d)\s*x\s*(\d)/g,'$1x$2');
export const casa=(txt,q)=>{const t=llano(txt);return llano(q).split(/\s+/).filter(Boolean).every(p=>t.includes(p))};

/* ── Iconos y marca ── */
export const Ico=({n,t=22,g=1.9})=>html`<svg width=${t} height=${t} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width=${g} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML=${{__html:I[n]||''}}></svg>`;
export const Logo=()=>html`<picture><source media="(prefers-color-scheme:dark)" srcset="/brand/logo-horizontal-blanco.png"/><img class="logo" src="/v27/logo-claro.png" alt="Casa Fonso, materiales de construcción"/></picture>`;
export const Tejado=({w=56,b='#1F5A3A'})=>html`<svg width=${w} height=${Math.round(w*160/208)||'100%'} viewBox="0 0 208 160" aria-hidden="true"><path d="M103 0 132 28 0 160V103Z" fill="#2BAD70"/><path d="M136 33 208 104V159L109 60Z" style=${`fill:${b}`}/></svg>`;

/* ── Piezas ── */
/* Círculo con las iniciales de quien sea, como en la agenda del móvil */
/* Colores en `v27.css` (claro) y `noche.css` (oscuro) */
const TINTE=[1,2,3,4,5].map(i=>[`var(--a${i})`,`var(--a${i}o)`]);
export const inic=n=>{n=n||'?';const p=n.replace(/[^\p{L}\s]/gu,'').split(/\s+/).filter(w=>!/^(SL|SA|SLU|SC|CB|SCOOP|SLL)$/i.test(w)&&(w.length>2||/^[A-ZÁÉÍÓÚÑ]/.test(w)&&!['El','La'].includes(w)));return((p[0]||'?')[0]+(p.length>1?p.at(-1)[0]:'')).toUpperCase()};
export const Av=({n})=>{const g=Object.values(GENTE).find(x=>x.n===n);const c=g?[g.cl,g.o]:TINTE[[...(n||'?')].reduce((a,x,i)=>a+x.charCodeAt(0)*(i+2),0)%TINTE.length];return html`<span class="av" style=${`background:${c[0]};color:${c[1]}`} aria-hidden="true">${inic(n)}</span>`};
export const Precio=({v})=>eur(v);
/* Una fila: icono o iniciales, qué es, y a la derecha cuántas */
export const Fila=({n,t,d,c='',a,on,i,av})=>html`<a class="fila" href=${a?'/#'+a:undefined} onClick=${on||a?(e=>{e.preventDefault();on?on():ir(a)}):undefined}>${av?html`<${Av} n=${av}/>`:html`<span class=${'av '+(c==='r'?'r':c==='p'?'':'v')}>${i?html`<${Ico} n=${i}/>`:n}</span>`}<span class="x"><b>${t}</b>${d&&html`<span>${d}</span>`}</span><span class="fl">${(i||av)&&n!=null&&n!==0&&html`<span class=${'num '+c}>${n}</span>`}<${Ico} n="sig" t=${20}/></span></a>`;
export const Enc=({q,que,s,urge,ac,on,a,al,f,ok,pc=true,i,ic})=>html`<article class=${'enc'+(pc?' pc':'')}>${i?html`<span class="av"><${Ico} n=${i}/></span>`:html`<${Av} n=${q}/>`}<a class="x" href=${'/#'+a} onClick=${e=>{e.preventDefault();al?al():ir(a)}}><b>${q}</b><span class="q">${ic&&html`<${Ico} n=${ic} t=${15}/>`}${que}</span><small class=${urge?'r':''}>${s}</small></a>${ac&&html`<button class=${'a'+(f?' f':'')+(ok?' ok':'')} onClick=${on}>${ac}</button>`}</article>`;
/* Cabecera: título grande en los apartados; dentro de algo, flecha y nombre, siempre a la vista */
export const Cab=({t,atras,padre,der,children,sub,sobre,marca,av,raiz})=>atras?html`<header class=${'cab den'+(raiz?' raiz':'')}><div class="pag"><div class="cab-f"><button class="atras" aria-label=${'Volver a '+atras} onClick=${()=>volver(padre)}><${Ico} n="volver" t=${24} g=${2.1}/></button>${av&&html`<${Av} n=${av}/>`}<div class="cab-t">${t&&html`<h1>${t}</h1>`}${sub&&html`<p>${sub}</p>`}</div>${der}</div>${children}</div></header>`
  :html`<header class="cab"><div class="pag"><div class="cab-f">${marca&&html`<span class="solo-mov"><${Logo}/></span>`}<div class="cab-t">${t&&html`<h1 class=${marca?'solo-pc':''}>${t}</h1>`}${(sub||sobre)&&html`<p class=${marca?'solo-pc':''}>${sub||sobre}</p>`}</div>${der}</div>${children}</div></header>`;
export const Vacio=({t,d,p})=>html`<div class="vacio">${p?html`<${Ilus} d=${p} t=${150}/>`:html`<${Dormido}/>`}<b>${t}</b><span class="nota">${d}</span></div>`;
export const Seccion=({t,n,children,cols})=>html`<section class="pila"><h2 class="h2">${t}${n!=null&&html`<small>${n}</small>`}</h2><div class=${'pila '+(cols?'rej':'')}>${children}</div></section>`;
export const Largo=({items,pinta,n=6,cols})=>{const [v,setV]=useState(n);return html`<div class=${'pila '+(cols?'rej':'')}>${items.slice(0,v).map(pinta)}</div>${items.length>v&&html`<button class="bt w t" onClick=${()=>setV(v+n*3)}>Ver ${Math.min(n*3,items.length-v)} más</button>`}`};
export const copiar=async(t,m)=>{try{await navigator.clipboard.writeText(t);avisa(m||'Copiado')}catch{avisa('No se pudo copiar: mantén pulsado el texto y cópialo')}};
export const cli=id=>S.cliDe?.get(id)||{n:'Sin cliente',obras:[],codigos:[]};
/* Solo los números que aún no están: 600 000 001 */
export const tel=t=>(t||'').replace(/\D/g,'').replace(/(\d{3})(?=\d)/g,'$1 ').trim();

/* Teléfono para llamar y para WhatsApp */
export const waUrl=(t,txt)=>{const n=(t||'').replace(/\D/g,'').replace(/^00/,'');return `https://wa.me/${n.length===9?'34'+n:n}${txt?'?text='+encodeURIComponent(txt):''}`};
/* Una espera que dice qué está pasando */
export const Girando=({t})=>html`<p class="gira" role="status"><${Espera}/>${t}</p>`;
/* Imprimir unas páginas (imágenes): se esperan a que estén y se manda a la impresora */
/* En algunos móviles el sistema no avisa de que ha terminado: se sigue a los 8 s y la copia se deja preparada un rato más */
export async function imprime(urls){document.getElementById('firma-print')?.remove();const d=document.createElement('div');d.id='firma-print';document.body.append(d);
  const L=await Promise.all(urls.map(u=>new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error('No se pudo preparar la copia'));i.src=u;d.append(i)})));if(!L.length)return;
  await new Promise(ok=>{const f=()=>{removeEventListener('afterprint',f);ok()};addEventListener('afterprint',f);window.print();setTimeout(ok,8000)});setTimeout(()=>d.remove(),90000)}
/* Los proveedores y talleres a los que más se pide, primero */
const masUsados=(L,fijos)=>{const m={};L.forEach(x=>{if(x&&!/^Sin /.test(x))m[x]=(m[x]||0)+1});return[...new Set([...Object.keys(m).sort((a,b)=>m[b]-m[a]),...fijos])]};
export const proveedores=()=>masUsados([...S.encargos.filter(x=>x.tipo==='pedido').map(x=>x.prov),...S.faltas.map(x=>x.prov)],['Zabaleta','Cofan','Caminoval','Hierros Santander','Isoltubex','Inyectometal','Construdeco','El Sabio','Roca','Almacenes Blanco']);
export const talleres=()=>masUsados(S.encargos.filter(x=>x.tipo==='reparacion').map(x=>x.prov),[]);
