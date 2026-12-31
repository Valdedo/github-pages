// La voz: grabar mientras se mantiene pulsado, y leer en alto lo que contesta.
import {api} from '../nucleo.js';

const TIPOS=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];   // el primero es el del iPhone y lo entienden todos los servicios
export const puedeGrabar=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
let g=null;
/* Empieza a grabar. `nivel` recibe el volumen (0 a 1) para mover las barras */
export async function graba(nivel){
  tira();const mio=g={trozos:[],vivo:true};
  const f=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  if(g!==mio||!mio.vivo){f.getTracks().forEach(t=>t.stop());return false}          // ya había soltado mientras el móvil pedía permiso
  const tipo=TIPOS.find(t=>MediaRecorder.isTypeSupported(t)),r=new MediaRecorder(f,{...(tipo?{mimeType:tipo}:{}),audioBitsPerSecond:48000});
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

/* ── Leer en alto ── */
const sin=()=>!('speechSynthesis' in window);
const K='cf27lee';
export const lee=()=>{try{return localStorage.getItem(K)}catch{return null}};        // «si», «no» o nada: solo cuando se le habla
export const ponLee=v=>{try{localStorage.setItem(K,v?'si':'no')}catch{/* nada */}if(!v)calla()};
export const calla=()=>{if(!sin())speechSynthesis.cancel()};
const voz=()=>{const V=speechSynthesis.getVoices().filter(v=>/^es[-_]ES/i.test(v.lang));return V.find(v=>/premium|enhanced|mejorada|natural/i.test(v.name+v.voiceURI))||V.find(v=>/m[oó]nica|marisol/i.test(v.name))||V[0]};
/* El iPhone solo deja hablar si la primera vez es al tocar: al mandar se dice algo vacío */
export const prepara=()=>{if(sin()||prepara.ya)return;prepara.ya=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch{/* nada */}};
export function di(t){if(sin()||!t)return;calla();const u=new SpeechSynthesisUtterance(t.replace(/\s*€/g,' euros').replace(/×/g,' por ').replace(/≈/g,'unos '));u.lang='es-ES';u.rate=1.06;const v=voz();if(v)u.voice=v;speechSynthesis.speak(u)}
