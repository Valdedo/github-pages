// El salvapantallas (Andrés, 30/12/2026): en el modo tableta y en el ordenador, al minuto sin tocar nada. Va encima de la pantalla,
// que sigue debajo tal cual: al tocar se quita y se está donde se estaba. Lo que se ve, en `tejado/ruta.js`.
import {S,U,ruta} from './nucleo.js';
import {crea,esNoche,alba,LETRA} from './tejado/ruta.js';
import {PALETA} from './tejado/escenas.js';
import {imagenes} from './pegatinas.js';
import {fiestaDe} from '../components/fiestas';
import {esTableta} from '../lib/dispositivo';

const CADA=()=>(Number(new URLSearchParams(location.search).get('salva'))||60)*1000,/* `/?salva=3`: a los tres segundos, para probarlo */ahora=()=>performance.now(),mq=q=>matchMedia(q).matches;
const conRaton=()=>mq('(hover: hover) and (pointer: fine)');
/* Tabletas y ordenadores. En el móvil, no: se guarda en el bolsillo */
export const tocaSalva=()=>esTableta()||conRaton()||ruta().startsWith('tableta');
export const quiereSalva=()=>{try{return localStorage.getItem('cf27salva')!=='no'}catch{return true}};
export const ponSalva=si=>{try{localStorage.setItem('cf27salva',si?'si':'no')}catch{/* nada */}};
let quita=null;
/* Con la tienda cerrada, el modo tableta deja de tener la pantalla encendida a la fuerza (`despierta` en tableta.js) */
export const descansa={si:false};
export const haySalva=()=>!!quita;
const dos=n=>String(n).padStart(2,'0');
/* El horario de la tienda de Boal. A la hora de comer y con la tienda cerrada, el camión duerme */
export function tienda(d){const n=d.getDay(),h=d.getHours()+d.getMinutes()/60,f=`${d.getFullYear()}-${dos(d.getMonth()+1)}-${dos(d.getDate())}`;if(!n||S.fest?.some(x=>x.fecha===f))return'cerrada';if(n===6)return h>=9.5&&h<13.5?'abierta':'cerrada';return h>=8.5&&h<13.5||h>=14.5&&h<18.5?'abierta':h>=13.5&&h<14.5?'comida':'cerrada'}

/* Cuándo no: el cliente firmando o leyendo lo que firma, la cámara en marcha, o una animación */
const ocupada=()=>U.camara||U.momento||document.querySelector('.arr,video')||['firma','firmado'].includes(ruta().split('-')[0]);
export function vigila(){
  let ult=ahora(),sx,sy;const toca=e=>{if(e.type==='pointermove'){if(e.screenX===sx&&e.screenY===sy)return;sx=e.screenX;sy=e.screenY}ult=ahora()},vuelve=()=>{if(!document.hidden)ult=ahora()};
  const ev=['pointerdown','pointermove','keydown','wheel','input','scroll'],o={capture:true,passive:true};ev.forEach(e=>addEventListener(e,toca,o));addEventListener('focus',vuelve);document.addEventListener('visibilitychange',vuelve);
  /* En el ordenador, solo si la app es la ventana en la que se está: con TreyFACT delante, los precios no se tapan */
  const t=setInterval(()=>{if(quita||document.hidden||ahora()-ult<CADA()||!quiereSalva()||!tocaSalva()||conRaton()&&!document.hasFocus()||ocupada())return;salva({fin:()=>{ult=ahora()}})},1000);
  return()=>{clearInterval(t);quita?.();ev.forEach(e=>removeEventListener(e,toca,o));removeEventListener('focus',vuelve);document.removeEventListener('visibilitychange',vuelve)};
}

/* siempre: el camión sale aunque la tienda esté cerrada (para verlo desde Más) */
export function salva({siempre,fin}={}){
  if(quita)return;const capa=document.createElement('div');capa.className='salva';capa.setAttribute('role','img');capa.setAttribute('aria-label','Salvapantallas de Casa Fonso. Toca para volver');capa.innerHTML='<i></i><canvas></canvas><span>Toca para volver</span>';(document.querySelector('.a27')||document.body).append(capa);
  const e=capa.querySelector('canvas'),x=e.getContext('2d'),quieto=mq('(prefers-reduced-motion: reduce)'),barra=document.querySelector('meta[name=theme-color]'),color=barra?.content,nace=ahora();let raf=0,antes=0,mundo=null,yendo=false,abajo=false,D=Math.min(2,devicePixelRatio||1),lento=0,n=0,suma=0,t=0,dormido=0,sx=null,sy=null,cls='';
  const suelta=()=>{cancelAnimationFrame(raf);capa.remove();T.forEach(([k,f])=>removeEventListener(k,f,true));if(barra)barra.content=color;quita=null;descansa.si=false;dispatchEvent(new Event('cf-despierta'));fin?.()};
  /* Al tocar se va enseguida, pero la capa aguanta hasta que se levanta el dedo: ese toque no aprieta nada de lo de debajo */
  const vete=()=>{if(yendo)return;yendo=true;capa.style.transition='opacity .22s';capa.style.opacity=0;const espera=(q=0)=>setTimeout(()=>abajo&&q<12?espera(q+1):suelta(),q?100:240);espera()};
  const pd=a=>{if(!yendo||capa.contains(a.target)){abajo=true;a.stopPropagation()}vete()},pu=()=>{abajo=false},
    pm=a=>{if(a.pointerType==='touch')return;if(sx===null||ahora()-nace<700){sx=a.screenX;sy=a.screenY;return}if(Math.hypot(a.screenX-sx,a.screenY-sy)>6)vete()},
    /* Una letra o un número (o el lector de códigos) despierta y además se escribe donde estaba el cursor; las demás teclas solo despiertan */
    te=a=>{if(yendo)return;if(a.key.length!==1||a.key===' '){a.preventDefault();a.stopPropagation()}vete()};
  const T=[['pointerdown',pd],['pointerup',pu],['pointercancel',pu],['pointermove',pm],['wheel',vete],['keydown',te]];T.forEach(([k,f])=>addEventListener(k,f,true));quita=suelta;
  const paso=a=>{raf=requestAnimationFrame(paso);const s=(a-antes)/1000;if(antes&&s<(quieto?1:mundo.lento()?.08:lento>1?.03:0))return;antes=a;const dt=quieto?0:Math.min(.05,s||0);if(s>1&&!quieto)n=suma=0;t+=dt;
    /* Si el aparato va justo: primero menos detalle y luego la mitad de fotogramas */
    if(!mundo.lento()&&lento<4&&t>.6){suma+=s;if(++n>=40||suma>1.2){const q=suma/n;if(q>(lento>1?.045:.025)){lento=Math.min(4,lento+(q>.07?2:1));D=Math.max(.6,Math.min(D,2)*(q>.07?.55:.75))}n=suma=0}}
    const d=new Date(),noche=esNoche(d)||mq('(prefers-color-scheme: dark)'),ab=siempre?'abierta':tienda(d),w=capa.clientWidth,h=capa.clientHeight,k=Math.min(w/860,h/760),W=Math.round(w*D),H=Math.round(h*D);if(!W)return;if(e.width!==W||e.height!==H){e.width=W;e.height=H}
    const c='salva'+(noche?' no':'');if(c!==cls){capa.className=cls=c;if(barra)barra.content=noche?'#101C16':'#DDEEE5'}capa.style.setProperty('--alba',alba(d).toFixed(2));
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(k*D,0,0,k*D,0,0);x.globalAlpha=1;mundo.pinta(x,w/k,h/k,dt,k*D,{d,p:{...PALETA(noche),osc:noche,fr:quieto?0:Math.floor(t*6),alfa:1},noche,abierta:ab,fiesta:fiestaDe(d)?.f,quieto});
    if(mundo.duerme()&&ab==='cerrada'){dormido||=ahora();if(!descansa.si&&ahora()-dormido>3e5){descansa.si=true;dispatchEvent(new Event('cf-duerme'))}}else dormido=0};
  Promise.all([imagenes(),document.fonts?.load?.(LETRA,'0').catch(()=>{})]).then(([im])=>{if(quita!==suelta)return;if(!im)return suelta();mundo=crea(im);raf=requestAnimationFrame(paso)});
}
