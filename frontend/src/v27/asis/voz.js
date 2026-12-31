// La voz: grabar mientras se mantiene pulsado, y leer en alto lo que contesta.
import {api,avisa} from '../nucleo.js';
import {hablado,trozos} from './dicho.js';

export const TIPOS=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];   // el primero es el del iPhone y lo entienden todos los servicios
export const puedeGrabar=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
let g=null;
export const elTipo=()=>TIPOS.find(t=>MediaRecorder.isTypeSupported(t));
/* Empieza a grabar. `nivel` recibe el volumen (0 a 1) para mover las barras */
export async function graba(nivel){
  tira();const mio=g={trozos:[],vivo:true};
  const f=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  if(g!==mio||!mio.vivo){f.getTracks().forEach(t=>t.stop());return false}          // ya había soltado mientras el móvil pedía permiso
  const tipo=elTipo(),r=new MediaRecorder(f,{...(tipo?{mimeType:tipo}:{}),audioBitsPerSecond:48000});
  Object.assign(mio,{f,r,t0:Date.now()});r.ondataavailable=e=>{if(e.data.size)mio.trozos.push(e.data)};r.start(400);
  try{const C=window.AudioContext||window.webkitAudioContext,c=mio.c=new C(),a=c.createAnalyser();a.fftSize=512;c.createMediaStreamSource(f).connect(a);const b=new Uint8Array(a.fftSize);let v=0;
    const mira=()=>{if(!mio.vivo)return;a.getByteTimeDomainData(b);let s=0;for(const x of b)s+=(x-128)**2;const n=Math.min(1,Math.sqrt(s/b.length)/26);v=n>v?n:v*.86;nivel?.(v);mio.raf=requestAnimationFrame(mira)};mira()}catch{/* sin barras vivas, se mueven solas */}
  return true;
}
const suelta=x=>{x.vivo=false;cancelAnimationFrame(x.raf);x.f?.getTracks().forEach(t=>t.stop());x.c?.close?.().catch(()=>{})};
export const segundos=()=>g?.t0?(Date.now()-g.t0)/1000:0;
/* Deja lo grabado */
export function tira(){const x=g;g=null;if(!x)return;suelta(x);try{x.r?.state!=='inactive'&&x.r?.stop()}catch{/* ya parado */}}
/* Para y devuelve lo grabado, o nada si fue un toque */
export function para(){const x=g;g=null;if(!x)return Promise.resolve(null);if(!x.r){suelta(x);return Promise.resolve(null)}
  return new Promise(ok=>{const seg=(Date.now()-x.t0)/1000;x.r.onstop=()=>{suelta(x);const b=new Blob(x.trozos,{type:x.r.mimeType||'audio/mp4'});ok(seg<.6||!b.size?null:{b,seg})};try{x.r.stop()}catch{suelta(x);ok(null)}})}
export async function aTexto({b}){const f=new FormData(),e=/mp4/.test(b.type)?'m4a':/ogg/.test(b.type)?'ogg':'webm';f.append('audio',b,'voz.'+e);return(await api.api.post('/api/v27/asistente/voz',f,{timeout:70000})).data.texto}

/* ── Hablar: con voz de persona si el servidor la tiene (`/asistente/habla`); si no, la del aparato ── */
let ac=null,salida=null,persona=false,turno=0,suenan=[],corta=null;
export const ponPersona=v=>{persona=!!v};
export const conPersona=()=>persona;
const K='cf27lee';
export const lee=()=>{try{return localStorage.getItem(K)}catch{return null}};        // «si», «no» o nada: solo cuando se le habla
export const ponLee=v=>{try{localStorage.setItem(K,v?'si':'no')}catch{/* nada */}if(!v)calla()};
/* El iPhone trata distinto el sonido según se esté escuchando o solo hablando; sin esto, con el móvil en silencio no se oiría */
export const sesion=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{/* nada */}};
/* El iPhone solo deja sonar si la primera vez es al tocar: se llama en cada toque que pueda acabar en voz */
export function prepara(){
  if(persona||ac){try{const C=window.AudioContext||window.webkitAudioContext;if(!ac){ac=new C();salida=ac.createAnalyser();salida.fftSize=512;salida.connect(ac.destination)}if(ac.state!=='running')ac.resume?.().catch(()=>{});const s=ac.createBufferSource();s.buffer=ac.createBuffer(1,1,22050);s.connect(ac.destination);s.start()}catch{/* sin sonido */}}
  else if('speechSynthesis' in window&&!prepara.ya){prepara.ya=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch{/* nada */}}}
export const audio=()=>ac;
/* Volumen de lo que está diciendo, de 0 a 1 */
const buf=new Uint8Array(512);
export const volumen=()=>{if(!salida||!suenan.length)return 0;salida.getByteTimeDomainData(buf);let s=0;for(const x of buf)s+=(x-128)**2;return Math.min(1,Math.sqrt(s/buf.length)/30)};
export function calla(){turno++;corta?.abort();corta=null;for(const s of suenan.splice(0)){try{s.stop()}catch{/* ya acabó */}}if('speechSynthesis' in window)speechSynthesis.cancel()}
/* Un aviso corto y suave: ya escucho (sube) o ya te he oído (baja) */
export function toque(sube){if(!ac||ac.state!=='running')return;try{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(sube?520:660,t);o.frequency.exponentialRampToValueAtTime(sube?760:440,t+.09);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.18)}catch{/* nada */}}
/* El sonido de mantener pulsado, en su propia salida. El iPhone solo deja sonar lo que se ha abierto con un toque: `abreSonido` se llama en el primero
   que se dé en la app y al poner el dedo en el botón. Se vuelve a dormir enseguida, para no quitarle el sitio al micrófono ni a la música */
let sc=null,duerme=0;
export function abreSonido(ms=1500){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;sc||=new C();if(sc.state!=='running')sc.resume().catch(()=>{});clearTimeout(duerme);duerme=setTimeout(()=>sc.suspend().catch(()=>{}),ms)}catch{/* sin sonido */}}
export function salta(){if(!sc)return;const t0=Date.now(),suena=()=>{if(sc.state!=='running'||Date.now()-t0>250)return;const t=sc.currentTime+.005,g=sc.createGain();g.connect(sc.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.2,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.15);
    const o=sc.createOscillator();o.type='sine';o.frequency.setValueAtTime(430,t);o.frequency.exponentialRampToValueAtTime(880,t+.07);o.connect(g);o.start(t);o.stop(t+.16);salta.n=(salta.n||0)+1};
  try{abreSonido(500);if(sc.state==='running')suena();else sc.resume().then(suena).catch(()=>{})}catch{/* sin sonido */}}
const laVoz=()=>{const V=speechSynthesis.getVoices().filter(v=>/^es[-_]ES/i.test(v.lang));return V.find(v=>/premium|enhanced|mejorada|natural/i.test(v.name+v.voiceURI))||V.find(v=>/m[oó]nica|marisol/i.test(v.name))||V[0]};
const robot=t=>new Promise(ok=>{if(!('speechSynthesis' in window))return ok();const u=new SpeechSynthesisUtterance(t);u.lang='es-ES';u.rate=1.06;const v=laVoz();if(v)u.voice=v;u.onend=u.onerror=()=>ok();setTimeout(ok,2500+t.length*110);speechSynthesis.speak(u)});
const baja=async(t,señal)=>{const d=(await api.api.post('/api/v27/asistente/habla',{texto:t},{responseType:'arraybuffer',timeout:30000,signal:señal})).data;return new Promise((ok,mal)=>{const p=ac.decodeAudioData(d,ok,mal);p?.catch?.(mal)})};
const suena=b=>new Promise(ok=>{const s=ac.createBufferSource();s.buffer=b;s.connect(salida);s.onended=()=>{suenan=suenan.filter(x=>x!==s);ok()};suenan.push(s);s.start()});
/* Dice algo y espera a que acabe. Devuelve si llegó al final (no, si se corta). `mal` recibe el motivo si no puede con la voz de persona */
export async function habla(t,mal){t=hablado(t);if(!t)return true;calla();const yo=turno;
  if(!persona||!ac){await robot(t);return yo===turno}
  const T=trozos(t),c=corta=new AbortController(),P=[];const pide=i=>i<T.length?P[i]??=baja(T[i],c.signal).catch(e=>({e})):null;
  try{if(ac.state!=='running')await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,800))])}catch{/* sin permiso para sonar */}
  for(let i=0;i<T.length;i++){pide(i);pide(i+1);const b=await P[i];if(yo!==turno)return false;
    if(b.e){mal?.(await motivo(b.e));await robot(T.slice(i).join(' '));return yo===turno}
    if(ac.state!=='running')return true;
    await suena(b);if(yo!==turno)return false}
  return true}
/* Lo que contesta el servidor viene como audio: hay que abrirlo para leer el motivo */
const motivo=async e=>{try{const d=e.response?.data;if(d instanceof ArrayBuffer)return JSON.parse(new TextDecoder().decode(d)).detail||'No se pudo leer en alto'}catch{/* nada */}return api.describeApiError(e)};
let avisado=false;
/* Leer en alto una respuesta, sin esperar */
export function di(t){sesion('playback');habla(t,m=>{if(!avisado){avisado=true;avisa(m,null,true)}})}
