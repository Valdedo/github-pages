// Pegatinas: una línea de pincel y una mancha de verde. El tejado del logotipo va dibujado igual (motor en `tejado/`).
// Van en los momentos: abrir, firmar, entregar, mandar la copia, los avisos y las pantallas vacías. Nunca en botones ni menús.
import {html,useEffect,useRef,useState} from './h.js';
import {ESC,MINI,PALETA,ORO,CAMION,carga,gorro} from './tejado/escenas.js';
import {ARR,aSuSitio} from './tejado/arranque.js';
import {pincel,mueve,L,c01,seg,medio,suave,muelle} from './tejado/trazo.js';
import {tejado,pon,espera} from './tejado/piezas.js';
import {pegatina,DIBUJO} from './tejado/dibuja.js';
import {FONDO} from './tejado/album.js';
import {seDibuja,abriendo,celebra,peg,FUERA} from './tejado/sobre.js';
import {POR,HUECO,foto} from './coleccion.js';
import {eligeFiesta,fiestaDe} from '../components/fiestas';
import {getRol} from '../auth';

const raiz=()=>document.querySelector('.a27')||document.body;
const oscuro=()=>matchMedia('(prefers-color-scheme: dark)').matches,quieto_=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pal=(t,m={})=>({...PALETA(oscuro()),osc:oscuro(),fr:Math.floor(t*6),alfa:1,...m});
/* Un lienzo del tamaño de su caja, con margen alrededor para que nada se corte. pinta(x, t): t en segundos; dura: cuándo se queda quieto */
function anima(e,w,h,mar,pinta,dura,quieto){let raf=0,a0=0;const x=e.getContext('2d'),d=Math.min(2.5,devicePixelRatio||1);
  const pon=t=>{const z=e.clientWidth/(w+2*mar)*d;if(!z)return;const W=Math.round((w+2*mar)*z),H=Math.round((h+2*mar)*z);if(e.width!==W||e.height!==H){e.width=W;e.height=H}x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(z,0,0,z,mar*z,mar*z);x.globalAlpha=1;pinta(x,t)};
  if(quieto||quieto_()){pon(dura);const r=new ResizeObserver(()=>pon(dura));r.observe(e);return()=>r.disconnect()}
  const paso=a=>{a0||=a;const t=(a-a0)/1000;pon(Math.min(t,dura));if(t<dura||e.dataset.vive)raf=requestAnimationFrame(paso)};raf=requestAnimationFrame(paso);return()=>cancelAnimationFrame(raf)}
const lienzo='position:absolute;pointer-events:none;';

/* ── Los pequeños ── */
export const Ilus=({d,t=110,claro})=>{const r=useRef();useEffect(()=>{if(!MINI[d])return;return anima(r.current,120,110,20,(x,s)=>{x.translate(60,55);const p=pal(s,claro?{tinta:'#fff',m:'#2F8F60'}:{});MINI[d](x,p,{c:p.tinta,fr:p.fr,z:5},s)},1.4)},[d]);const h=Math.round(t*110/120),m=20*t/120;
  return html`<span class="p-ilus" aria-hidden="true" style=${`position:relative;display:block;width:${t}px;height:${h}px`}><canvas ref=${r} style=${`${lienzo}left:${-m}px;top:${-m}px;width:${t+2*m}px;height:${h+2*m}px`}></canvas></span>`};
/* Qué dibujo acompaña a cada aviso de abajo */
const DE_AVISO=[[/^Avisado/,'avisado'],[/^(Ha llegado|Toca avisar)/,'cajaOk'],[/^(Entregado$|Entregado y|Entregado, sin pagar)/,'entregado'],[/^Pedido a|^Encargo apuntado|^En la carga$/,'cajaMas'],[/^Está en /,'llaveSola'],[/^Cobrado/,'euro'],[/^(Apuntado|Fecha nueva)/,'nota'],[/^Vacaciones de .* apuntadas/,'playa'],[/facturado$|^Revisada|se carga /,'facturaOk'],[/^(Precio cambiado|Etiqueta en)/,'precio'],[/^(Carpeta creada|Guardado|Leído y guardado|Copias )/,'carpeta'],[/^(Colocado|Todo cargado)/,'cajaOk']];
const pegDe=t=>typeof t==='string'?DE_AVISO.find(([r])=>r.test(t))?.[1]:null;
export const PegAviso=({t})=>{const d=pegDe(t);return d?html`<span class="p-av"><${Ilus} d=${d} t=${62} claro/></span>`:null};

/* ── El sobre de las pegatinas (tejado/sobre.js) ── */
/* t: su ancho. hace: se dibuja solo al salir; si no, quieto */
export const Sobre=({t=54,hace})=>{const r=useRef();useEffect(()=>{const mq=matchMedia('(prefers-color-scheme: dark)');let f;const va=()=>{f?.();f=anima(r.current,164,108,18,(x,s)=>{x.translate(82,54);const p=pal(hace?s:0);seDibuja(x,s,p,{c:p.tinta,fr:p.fr,z:Math.max(5.4,350/t)},{sello:t>100})},1,!hace)};va();mq.addEventListener('change',va);return()=>{f();mq.removeEventListener('change',va)}},[t]);const h=Math.round(t*108/164),m=18*t/164;
  return html`<span class="sobre" aria-hidden="true" style=${`width:${t}px;height:${h}px`}><canvas ref=${r} style=${`${lienzo}left:${-m}px;top:${-m}px;width:${t+2*m}px;height:${h+2*m}px`}></canvas></span>`};
/* En grande: se dibuja, y al ponerle `abre` se abre y sale la pegatina k. fuera({x,y,w,r}): ya está fuera; ahí, en la pantalla, la coge la página */
export function SobreGrande({k,abre,fuera}){const r=useRef(),im=useRef();useEffect(()=>{im.current=new Image;im.current.src=foto(k)},[]);
  useEffect(()=>{let ya=false;return anima(r.current,280,250,60,(x,s)=>{x.translate(140,168);x.scale(1.14,1.14);const p=pal(s),o={c:p.tinta,fr:p.fr,z:5.2};if(!abre)return seDibuja(x,s,p,o,{sello:1});abriendo(x,s,p,o,im.current);
    if(s>=FUERA&&!ya){ya=true;const e=r.current.getBoundingClientRect(),z=e.width/400,q=peg(FUERA);fuera({x:e.left+(60+140+q.x*1.14)*z,y:e.top+(60+168+q.y*1.14)*z,w:260*q.s*1.14*z,r:q.r})}},abre?FUERA+.45:1)},[abre]);
  return html`<span class="sobre-g" aria-hidden="true"><canvas ref=${r}></canvas></span>`}
export const Celebra=({rara})=>{const r=useRef();useEffect(()=>anima(r.current,520,520,0,(x,s)=>{x.translate(260,260);const p=pal(s);celebra(x,s,p,{c:p.tinta,fr:s<1.6?p.fr:0,z:5},rara)},1.7),[]);return html`<canvas class="celebra" ref=${r} aria-hidden="true"></canvas>`};

/* ── El camión: dormido con el tejado a cuestas (tócalo y pita) o cruzando la pantalla ── */
const SUELO=L('-60,106 60,107 200,105 330,106'),RAYA=L('0,0 30,-1 60,0'),Z=[L('0,0 9,-1! 1,10! 11,9'),L('0,0 7,-1! 1,8! 9,7')];
const cargado=(x,p,X,Y,m,b=0,sal=0)=>{const o={c:p.tinta,fr:p.fr},s=.5*m,C=carga(X,Y,m,s),R=tejado(C[0],C[1]-b-sal*.5,s);R.a.d=R.b.d=sal*.02;pon(x,R,p,{...o,z:4.4});pincel(x,mueve(CAMION,X,Y-b,m),{...o,z:4.6})};
export function Dormido({despierto}){const [d,sd]=useState(0),t=useRef(),r=useRef();useEffect(()=>()=>clearTimeout(t.current),[]);
  useEffect(()=>anima(r.current,260,120,34,(x,s)=>{const p=pal(s),o={c:p.tinta,fr:p.fr},b=d?Math.abs(Math.sin(s*16))*2.4*(1-seg(s,1.6,2.2)):.8*Math.sin(s*2.2);pincel(x,SUELO,{...o,z:4});if(d&&s>.05&&s<1.7){x.fillStyle=p.tinta;x.font='800 17px Figtree, sans-serif';x.textAlign='center';x.fillText('¡Pi, pi!',214,30-3*Math.abs(muelle(s,1.6,2.4)))}cargado(x,p,56,106,.62,b,d?16*Math.abs(muelle(s,1.6,2.2)):0);
    if(!d&&!despierto)[[208,34,0],[226,16,1]].forEach(([a,c,i])=>{const k=(s*.45+i*.4)%1;x.globalAlpha=Math.sin(Math.PI*k);pincel(x,mueve(Z[0],a+4*k,c-9*k,1.1-i*.2),{...o,z:3.4});x.globalAlpha=1});else for(const [y,a] of [[56,-.5],[68,-.05],[80,.4]])pincel(x,Array.from({length:8},(_,i)=>[230+Math.cos(a)*(4+i*2.4),y+Math.sin(a)*(4+i*2.4)]),{...o,z:4,b:suave(seg(s,.02,.2)),a:suave(seg(s,1.3,1.6))})},d?2.3:1e9),[d]);
  const pita=()=>{dispatchEvent(new CustomEvent('cf-pita'));try{navigator.vibrate?.([30,60,30])}catch{}sd(n=>n+1);clearTimeout(t.current);t.current=setTimeout(()=>sd(0),2300)};
  return html`<button class="p-dorm" aria-label="El camión de Casa Fonso" onClick=${pita}><canvas ref=${r} style=${lienzo+'left:-13.08%;top:-28.33%;width:126.16%;height:156.66%'}></canvas></button>`}
export function cruza(){if(quieto_())return;document.querySelector('.p-cruza')?.remove();const e=document.createElement('div');e.className='p-cruza';e.setAttribute('aria-hidden','true');e.innerHTML=`<div style="position:relative;aspect-ratio:220/110"><canvas style="${lienzo}left:-10%;top:-20%;width:120%;height:140%"></canvas></div>`;raiz().append(e);
  const para=anima(e.querySelector('canvas'),220,110,22,(x,s)=>{const p=pal(s),o={c:p.tinta,fr:p.fr};for(const [y,l,g] of [[52,34,8],[72,48,14],[90,26,6]])pincel(x,mueve(RAYA,g-l*.3,y,l/60),{...o,z:3.4});cargado(x,p,54,104,.6,Math.abs(Math.sin(s*19))*1.6)},1e9);const fin=()=>{para();e.remove()};e.addEventListener('animationend',a=>{if(a.target===e)fin()});setTimeout(fin,4000)}

/* ── Las escenas de firmar, entregar, la copia… ── */
const NOM={firmado:'Firmado',entregado:'Entregado',foto:'Entregado, con foto',avion:'Mandado',impreso:'Impreso',guardado:'Guardado'},MAR=70;
/* quieto: la misma escena ya terminada, sin moverse. k «peg:…»: una pegatina del álbum dibujándose sola */
export function Escena({k,quieto,firma,oro,img,f}){const r=useRef(),E=ESC[k],peg=k.startsWith('peg:')?k.slice(4):null;
  useEffect(()=>{
    if(peg){const h=HUECO[POR.get(peg).f],c=FONDO[DIBUJO[peg][1]];return anima(r.current,320,224,MAR,(x,t)=>{x.translate(22.5,-25.5);x.scale(1.058,1.058);pegatina(x,peg,t,h,c,Math.floor(t*6))},20,quieto)}
    const im=img&&(k==='foto'||k==='firmado'&&!firma?.length)?new Image:null;if(im)im.src=img;let tinta=null;/* la firma de la Topaz llega como imagen, con el fondo transparente: se pasa a la tinta del dibujo (de noche, clara) */const deTinta=p=>{if(tinta?.c===p.tinta)return tinta.e;const e=document.createElement('canvas');e.width=im.naturalWidth;e.height=im.naturalHeight;const x=e.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=p.tinta;x.fillRect(0,0,e.width,e.height);tinta={c:p.tinta,e};return e};const fi=f===undefined?fiestaDe(new Date())?.f:f;
    const fin=anima(r.current,320,224,MAR,(x,t)=>{const p=pal(t,oro?{...ORO,oro:1}:{}),i=!im?.complete||!im.naturalWidth?null:k==='firmado'?deTinta(p):im;x.save();E.pinta(x,t,p,{firma,im:i,espera:im&&!i});x.restore();gorro(x,k,fi,t,p,i)},Math.max(E.dura,im&&k==='foto'?4:0,3.4),quieto);
    const v=quieto||!E.g?0:setTimeout(()=>{try{navigator.vibrate?.(45)}catch{}},E.g*1000);return()=>{fin();clearTimeout(v)}},[k]);
  return html`<div class=${'p-esc p-'+(peg?'peg':k)} role="img" aria-label=${peg?POR.get(peg).n:NOM[k]}><canvas ref=${r} style=${`${lienzo}left:${-MAR/3.2}%;top:${-MAR/2.24}%;width:${100+MAR/1.6}%;height:${100+MAR/1.12}%`}></canvas></div>`}
export const tocaOro=()=>Math.random()<.1;

/* ── El arranque: al acabar, el logotipo se va a su sitio en la cabecera y la app aparece debajo. A veces, sorpresa; en fechas señaladas, fiesta ── */
export const SORPRESAS=['carga','grua','pala','carretilla','pintor','orbayu'];
/* Andrés ve primero las que no ha visto, una por apertura; luego, y los demás siempre, una de cada diez. `?sorpresa=` la fuerza.
   Clave nueva: las animaciones son otras (30/12/2026) y las tiene todas por ver */
function eligeSorpresa(){const q=new URLSearchParams(location.search).get('sorpresa');if(SORPRESAS.includes(q))return q;
  if(getRol()==='admin')try{const v=JSON.parse(localStorage.getItem('cfSorpresas27')||'[]'),n=SORPRESAS.find(x=>!v.includes(x));if(n){localStorage.setItem('cfSorpresas27',JSON.stringify([...v,n]));return n}}catch{/* sin sitio: solo al azar */}
  return Math.random()<.1?SORPRESAS[Math.floor(Math.random()*SORPRESAS.length)]:null}
let puesto=null,IM=null;
export const imagenes=()=>IM||=new Promise(ok=>{const i=new Image;i.onload=()=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#EDF0EC';x.fillRect(0,0,c.width,c.height);ok({palabra:i,claro:c})};i.onerror=()=>{IM=null;ok(null)};i.src='/brand/logo-palabra.png'});
/* q: cuál (del álbum); sin q, la que toque hoy. fin(clave): al acabar */
export function arranque({q,nombre='Andrés',fin}={}){
  puesto?.();const fi=q?null:eligeFiesta();if(fi){q=fi.f;nombre=fi.nombre||nombre}q||=eligeSorpresa()||'normal';if(!ARR[q])q='normal';
  const A=ARR[q],capa=document.createElement('div');capa.className='arr';capa.innerHTML='<i class="arr-f"></i><canvas></canvas><button type="button">Saltar</button>';capa.setAttribute('role','img');capa.setAttribute('aria-label','Casa Fonso, materiales de construcción');raiz().append(capa);
  const e=capa.querySelector('canvas'),x=e.getContext('2d'),fondo=capa.querySelector('.arr-f'),osc=oscuro();let raf=0,antes=0,t=-.12,ya=false,logo=null,d=null,seguro=0;
  const acaba=()=>{if(ya)return;ya=true;puesto=null;cancelAnimationFrame(raf);clearTimeout(seguro);if(logo)logo.style.visibility='';capa.remove();fin?.(q)};puesto=acaba;
  Promise.race([Promise.all([imagenes(),document.fonts?.load?.('700 31px Figtree').catch(()=>{})]).then(a=>a[0]),new Promise(k=>setTimeout(()=>k(null),2500))]).then(im=>{if(!im)return acaba();if(ya)return;const D=Math.min(2.5,devicePixelRatio||1),VUELA=.62;seguro=setTimeout(acaba,(A.dura+6)*1000);
    /* el reloj no salta aunque el aparato se atasque al abrir */const paso=a=>{t+=antes?Math.min(.05,(a-antes)/1000):0;antes=a;const w=capa.clientWidth,h=capa.clientHeight,u=Math.min(w,480)/393,W=Math.round(w*D),H=Math.round(h*D);if(e.width!==W||e.height!==H){e.width=W;e.height=H}x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);const oy=h*.5;x.setTransform(u*D,0,0,u*D,w/2*D,oy*D);x.globalAlpha=1;
      if(t<A.dura)A.pinta(x,Math.max(0,t),pal(Math.max(0,t)),im,{nombre});
      else{if(!d){logo=[...document.querySelectorAll('.a27 img.logo')].find(i=>i.getBoundingClientRect().width>0)||null;const r=logo?.getBoundingClientRect();d=r?{x:(r.left-w/2)/u,y:(r.top-oy)/u,w:r.width/u}:{no:1};if(logo)logo.style.visibility='hidden'}
        const k=(t-A.dura)/VUELA;fondo.style.opacity=1-suave(c01(k*1.25));if(d.no){capa.style.opacity=1-c01(k*1.6);A.pinta(x,A.dura,pal(t),im,{nombre})}else aSuSitio(x,c01(k),pal(t),im,d);if(k>=1)return acaba()}
      raf=requestAnimationFrame(paso)};raf=requestAnimationFrame(paso)});
  capa.addEventListener('pointerdown',()=>{capa.style.transition='opacity .22s';capa.style.opacity=0;setTimeout(acaba,230)},{once:true});return acaba}
export const conArranque=()=>{try{if(sessionStorage.getItem('sin-arranque'))return false}catch{}return !quieto_()};
/* La espera: el tejado se dibuja y se borra, una y otra vez */
export const Espera=()=>{const r=useRef();useEffect(()=>anima(r.current,200,110,16,(x,t)=>{x.translate(100,52);const p=pal(t);espera(x,quieto_()?.9:t,p,{c:p.tinta,fr:p.fr,z:11})},quieto_()?1:1e9),[]);return html`<span class="p-esp" aria-hidden="true"><canvas ref=${r}></canvas></span>`};
