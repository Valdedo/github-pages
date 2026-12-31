// La conversación (31/12/2026): se toca una vez el micro y se habla normal. Se da cuenta de cuándo se acaba de hablar, contesta con voz y
// vuelve a escuchar, sin tocar nada. Andrés: «quiero tener una conversación como la que tengo contigo en la aplicación de Claude».
// Mientras habla no escucha: así no se oye a sí mismo y suena a su volumen (en el iPhone, con el eco quitado, la voz sale muy baja). Para
// cortarlo se toca su cara. `est`: abre · oye · piensa · habla · pausa.
import {U,avisa} from '../nucleo.js';
import {elTipo,aTexto,prepara,habla,calla,toque,sesion,audio,volumen} from './voz.js';
import {seAcaba} from './dicho.js';

export const C={en:false,est:'',oido:'',por:''};
/* Lo que hay que estar callado para dar por acabado. Con menos, corta a quien se para a pensar */
const PAUSA=1250,PASO=50,NADIE=30000,LARGO=75000;
let f=null,an=null,fuente=null,r=null,trozo=[],reloj=0,luz=null,manda=null,v=null;
const datos=new Float32Array(1024);
let suelo=.006;                                  // el ruido de fondo del sitio, que se va aprendiendo
const pinta=est=>{C.est=est;U.pinta()};
const nivel=x=>{C.niv=x;document.querySelector('.as-orbe')?.style.setProperty('--niv',x.toFixed(2))};
const noche=()=>{if(document.hidden&&C.en&&C.est!=='pausa')pausa('')};

const nuevo=()=>{v={t0:Date.now(),voz:0,mudo:0,hablo:false,pico:0,min:[],}};
function escribe(){                               // empieza a grabar de cero
  try{if(r&&r.state!=='inactive'){r.ondataavailable=null;r.onstop=null;r.stop()}}catch{/* nada */}
  trozo=[];const t=elTipo();r=new MediaRecorder(f,{...(t?{mimeType:t}:{}),audioBitsPerSecond:48000});r.ondataavailable=e=>{if(e.data.size)trozo.push(e.data)};r.start(250)}
function escucha(){if(!C.en)return;f.getTracks().forEach(t=>{t.enabled=true});nuevo();v.desde=C.vacio||Date.now();C.vacio=v.desde;escribe();toque(true);pinta('oye')}

/* Cada 50 ms: ¿está hablando? Se compara con el ruido de fondo, que en la tienda cambia (la radio, la carretilla) */
function mira(){if(C.est==='habla')return nivel(volumen());if(C.est!=='oye')return;
  an.getFloatTimeDomainData(datos);let s=0;for(const x of datos)s+=x*x;const n=Math.sqrt(s/datos.length),ya=Date.now(),lleva=ya-v.t0;
  if(lleva<220)return;                            // el pitido de empezar
  const tope=Math.max(suelo*2.6,.009);nivel(Math.min(1,n/Math.max(.09,tope*2)));
  if(!v.hablo)suelo=n<suelo?suelo*.6+n*.4:Math.min(.08,suelo*1.012+2e-5);
  v.min.push(n);if(v.min.length>60)v.min.shift();
  /* Tres segundos sin un solo hueco no es una persona: es ruido. Se toma como fondo nuevo */
  if(v.min.length===60){const m=Math.min(...v.min);if(m>tope){suelo=m;v.min=[]}}
  v.pico=Math.max(n,v.pico*.995);
  if(n>Math.max(tope,v.hablo?v.pico*.12:0)){v.voz+=PASO;v.mudo=0}else{v.mudo+=PASO;if(!v.hablo)v.voz=Math.max(0,v.voz-PASO)}
  if(!v.hablo&&v.voz>=150){v.hablo=true;C.vacio=0;U.pinta()}
  if(v.hablo){if(v.mudo>=PAUSA||lleva>LARGO)acaba()}
  else if(ya-v.desde>NADIE)pausa('')
  else if(lleva>9000){const d=v.desde;nuevo();v.t0-=220;v.desde=d;escribe()}}      // no se guarda lo que se oye mientras no habla nadie

async function acaba(){if(C.est!=='oye')return;const seg=(Date.now()-v.t0-v.mudo)/1000,yo=C.vez,sigo=()=>C.en&&C.vez===yo;pinta('piensa');nivel(0);
  const b=await new Promise(ok=>{r.onstop=()=>ok(new Blob(trozo,{type:r.mimeType||'audio/mp4'}));try{r.stop()}catch{ok(new Blob(trozo))}});
  if(!sigo())return;f.getTracks().forEach(t=>{t.enabled=false});toque(false);
  const x={b,seg:Math.max(1,seg)};let t='';
  try{t=await aTexto(x)}catch(e){if(sigo()){manda.falla(x,e);pausa('')}return}
  if(!sigo())return;
  if(!t.replace(/[^\wáéíóúñü]/gi,'')){C.vacias=(C.vacias||0)+1;return C.vacias>3?pausa('No se te oye bien.'):escucha()}
  C.vacias=0;if(seAcaba(t))return termina();
  await contesta(t,x.seg,yo)}
/* Pregunta, dice la respuesta y vuelve a escuchar */
async function contesta(t,seg,yo){const sigo=()=>C.en&&C.vez===yo,m=await manda.pregunta(t,seg);if(!sigo())return;if(m?.va)return termina();
  if(m?.dice){pinta('habla');await habla(m.dice,q=>{if(!C.dicho){C.dicho=true;avisa(q,null,true)}});if(!sigo()||C.est!=='habla')return}
  if(m?.otra)return pausa('');C.vacio=0;escucha()}

/* `m`: {pregunta(texto, segundos) → {dice, va, otra}, falla(grabado, error)}. Hay que llamarla al tocar: es cuando el móvil deja abrir el micrófono y sonar */
export async function empieza(m){if(m)manda=m;calla();prepara();const yo=C.vez=(C.vez||0)+1;C.en=true;C.por='';C.vacio=0;C.vacias=0;pinta('abre');sesion('play-and-record');
  let g;try{g=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true}})}
  catch(e){if(C.vez===yo){termina();avisa(e?.name==='NotAllowedError'?'No hay permiso para el micrófono. Ponlo en los ajustes del móvil':'No se pudo abrir el micrófono',null,true)}return}
  if(!C.en||C.vez!==yo){g.getTracks().forEach(t=>t.stop());return}
  f=g;g.getTracks()[0].onended=()=>{if(C.en&&f===g)pausa('')};                   // una llamada, otra app
  const a=audio();try{if(a.state!=='running')await a.resume()}catch{/* nada */}
  an=a.createAnalyser();an.fftSize=1024;fuente=a.createMediaStreamSource(f);fuente.connect(an);
  clearInterval(reloj);reloj=setInterval(mira,PASO);document.addEventListener('visibilitychange',noche);
  navigator.wakeLock?.request('screen').then(l=>{if(C.en&&C.est!=='pausa')luz=l;else l.release()}).catch(()=>{});
  escucha()}
function suelta(){clearInterval(reloj);reloj=0;document.removeEventListener('visibilitychange',noche);try{if(r&&r.state!=='inactive'){r.ondataavailable=null;r.onstop=null;r.stop()}}catch{/* nada */}r=null;
  const g=f;f=null;g?.getTracks().forEach(t=>{t.onended=null;t.stop()});try{fuente?.disconnect()}catch{/* nada */}fuente=an=null;luz?.release?.().catch(()=>{});luz=null}
/* Se queda abierta, con el micrófono cerrado, hasta que se toque */
export function pausa(por){if(!C.en)return;C.vez++;calla();suelta();C.por=por||'';pinta('pausa')}
export function termina(){if(!C.en)return;C.en=false;C.vez++;calla();suelta();sesion('auto');pinta('')}
/* El toque en el tejado: cortarle, decir «ya está» sin esperar, o seguir después de una pausa */
export function toca(){if(C.est==='habla'){calla();C.vez++;C.vacio=0;prepara();return escucha()}if(C.est==='pausa')return empieza();if(C.est==='oye')return v.hablo?acaba():pausa('')}
