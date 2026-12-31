// Hablar con el asistente (31/12/2026). La conversación la lleva un agente de voz en la cuenta de ElevenLabs de Andrés: oye, decide y contesta
// con voz, y se le puede cortar hablando. Lo que hace en la app lo pide aquí y se ejecuta en este aparato (`manoVoz` en `asis.js`), igual que
// cuando se le escribe. No hay claves: solo deja entrar desde la dirección de la app, y cuál es el agente lo da el servidor (`voz_agente`).
// `C.est`, como en `charla.js`: abre · oye · piensa · habla · pausa.
import {U,avisa} from '../nucleo.js';
import {C} from './charla.js';
import {sesion,calla} from './voz.js';
import {seAcaba} from './dicho.js';

const HACE=['apuntar','ver_apuntes','cambiar_apuntes','buscar_precio','ensenar_precio','ultima_compra','mirar','ensenar','preparar','guardar','abrir'];
const CALLADO=27000,NADIE='(silencio)';      // al rato de no decirle nada se le avisa así, y él dice que se va a las pacas y cuelga
let s=null,m=null,reloj=0,modo='',espera=0,ultimo='',cuando=0,pacas=false,adios=false,mal='',habloYo=false;
const pinta=e=>{if(C.est===e)return;C.est=e;U.pinta()};
const nivel=x=>{C.niv=x;document.querySelector('.as-orbe')?.style.setProperty('--niv',x.toFixed(2))};
const trae=()=>import('./linea.js');
/* Al abrir la ventana, para que al tocar el micro no haya que esperar a que baje */
export const calienta=()=>{trae().catch(()=>{})};
const noche=()=>{if(document.hidden&&C.en&&C.suya&&C.est!=='pausa')pausa('')};

const MOTIVO=[[/quota|credit|payment|balance/i,'Se ha acabado el saldo de este mes en ElevenLabs.'],[/origin/i,'Desde esta dirección no se puede hablar con Javi.'],
  [/daily|concurren|limit|too many/i,'Se ha llegado al tope de conversaciones de hoy.'],[/NotAllowed|permission denied|denied permission/i,'No hay permiso para el micrófono. Ponlo en los ajustes del móvil.'],
  [/NotFound|requested device|NotReadable/i,'No se pudo abrir el micrófono.'],[/not[_ ]found|404/i,'La voz de Javi ya no está en ElevenLabs.']];
const motivo=e=>{const t=`${e?.name||''} ${e?.message||e||''}`;return MOTIVO.find(x=>x[0].test(t))?.[1]||(navigator.onLine===false?'No hay cobertura para hablar.':'No se pudo conectar para hablar. Prueba otra vez.')};

function mira(){if(!s)return;if(C.est==='oye'){try{if(s.getInputVolume()>.1)cuando=Date.now()/* está hablando, o hay mucho ruido */}catch{/* nada */}}
  if(C.est==='oye'&&!pacas&&Date.now()-cuando>CALLADO){pacas=true;try{s.sendUserMessage(NADIE)}catch{/* se cortará solo, por callado */}}
  try{nivel(Math.min(1,(C.est==='habla'?s.getOutputVolume():C.est==='oye'?s.getInputVolume():0)*2.4))}catch{/* nada */}
  if(C.est==='piensa'&&espera&&Date.now()-espera>14000){espera=0;pinta('oye')}}       // no ha contestado: que no se quede pensando
/* Lo que está diciendo, callado. Por la vía normal el volumen no vale: en el iPhone no hace caso */
const mudo=v=>{try{const t=s?.connection?.agentAudioTrack?.mediaStreamTrack;if(t)t.enabled=!v;else s?.setVolume?.({volume:v?0:1})}catch{/* nada */}};
/* Por la vía normal (WebRTC) se oye mejor y sin eco, pero hay redes que no la dejan pasar: si a los siete segundos no ha abierto, por la otra,
   y hasta que se cierre la app se va directo a ella. Un «no» de verdad (sin permiso, sin saldo) no se intenta dos veces */
const VIA='cf27via',OTRA='websocket';let via='webrtc';try{via=sessionStorage.getItem(VIA)||via}catch{/* nada */}
/* La versión de la tienda es una rama del mismo agente. La librería tiene `branchId`, pero sin clave el servidor no le hace caso (se probó el
   31/12/2026: contestaba la de Andrés); en la dirección, sí */
const API='api.elevenlabs.io/v1/convai/conversation';
async function quien(por){if(!m.rama)return{agentId:m.id,connectionType:por};const q=`?agent_id=${m.id}&branch_id=${m.rama}`;if(por===OTRA)return{signedUrl:`wss://${API}${q}`,connectionType:por};
  const r=await fetch(`https://${API}/token${q}`),d=await r.json().catch(()=>({}));if(!r.ok||!d.token)throw new Error(`${r.status} ${d.detail?.message||d.detail||''}`);return{conversationToken:d.token,connectionType:por}}
async function abre(Conversation,op){const va=async()=>Conversation.startSession({...await quien(via),...op(via)});
  if(via!==OTRA){const p=va(),x=await Promise.race([p.catch(e=>({e})),new Promise(r=>setTimeout(()=>r(null),7000))]);
    if(x&&!x.e)return x;if(x&&MOTIVO.some(m=>m[0].test(`${x.e?.name} ${x.e?.message}`)))throw x.e;
    via=OTRA;try{sessionStorage.setItem(VIA,via)}catch{/* nada */}p.then(y=>y.endSession()).catch(()=>{})}
  return va()}
function suelta(){clearInterval(reloj);reloj=0;document.removeEventListener('visibilitychange',noche);const x=s;s=null;espera=0;modo='';try{x?.endSession()?.catch?.(()=>{})}catch{/* ya cerrada */}}

/* `n`: {id, rama (la versión para la tienda; sin ella, la de Andrés), datos() → lo que sabe al empezar, yo(texto), ella(texto), mano(nombre, datos) → texto, fin()}. Al tocar: es cuando el móvil deja abrir el micrófono */
export async function empieza(n){if(n)m=n;calla();suelta();const yo=C.vez=(C.vez||0)+1,aqui=()=>C.en&&C.vez===yo;
  C.en=C.suya=true;C.por='';ultimo='';cuando=Date.now();pacas=adios=false;mal='';habloYo=false;C.est='';pinta('abre');document.addEventListener('visibilitychange',noche);
  try{const {Conversation}=await trae();if(!aqui())return;
    const x=await abre(Conversation,por=>{const sigo=()=>aqui()&&via===por;return{dynamicVariables:m.datos(),
      clientTools:Object.fromEntries(HACE.map(k=>[k,async p=>{if(!sigo())return'La conversación se ha cerrado.';espera=Date.now();if(modo!=='speaking')pinta('piensa');return m.mano(k,p||{})}])),
      onMessage:({source,role,message})=>{if(!sigo()||!message?.trim())return;const t=message.trim();
        if((role||source)==='user'){if(t===NADIE)return;habloYo=true;ultimo=t;cuando=Date.now();pacas=false;mudo(false);espera=Date.now();pinta('piensa');m.yo(t)}
        else{espera=0;if(habloYo&&!pacas)m.ella(t);if(modo==='speaking')pinta('habla')}},      // ni el «Dime» del principio ni lo de las pacas se escriben
      onModeChange:({mode})=>{modo=mode;if(!sigo()||C.est==='pausa')return;if(mode==='speaking'){espera=0;pinta('habla')}else{mudo(false);cuando=Date.now();pinta(espera?'piensa':'oye')}},
      onInterruption:()=>{if(sigo()){espera=0;pinta('oye')}},
      onAgentToolResponse:e=>{if(e?.tool_name==='end_call')adios=true},
      onError:(t,c)=>{mal=String(t||'');console.warn('Asistente de voz:',t,c)},
      onDisconnect:d=>{if(!sigo()||!s)return;s=null;/* al rato de no decirle nada se despide él y se echa: se queda ahí, para tocarlo y seguir */if(pacas)return pausa('');if(adios||seAcaba(ultimo))return termina();pausa(d?.reason==='error'?/quota|credit|limit/i.test(mal)?motivo(mal):'Se ha cortado.':'')}}});
    if(!aqui()){x.endSession()?.catch?.(()=>{});return}
    s=x;clearInterval(reloj);reloj=setInterval(mira,70);if(C.est==='abre')pinta(modo==='speaking'?'habla':'oye')}
  catch(e){if(!aqui())return;console.warn('Asistente de voz:',e);C.sinPermiso=/NotAllowed/.test(`${e?.name}`);termina();avisa(motivo(e),null,true)}}
/* Si el iPhone no le dejó sonar al empezar, con este toque sí */
export const suenaYa=()=>{try{const r=s?.connection?.getRoom?.();if(r&&!r.canPlaybackAudio)r.startAudio().catch(()=>{})}catch{/* nada */}};
/* Se queda abierta, con el micrófono cerrado y sin gastar, hasta que se toque */
export function pausa(por){if(!C.en)return;C.vez++;suelta();m?.fin();C.por=por||'';C.est='';pinta('pausa')}
export function termina(){if(!C.en)return;C.en=false;C.vez++;suelta();m?.fin();sesion('auto');C.est='x';pinta('')}
/* El toque en su cara: que se calle, parar de escuchar o seguir después de una pausa */
export function toca(){if(C.est==='habla'){mudo(true);espera=0;return pinta('oye')}if(C.est==='pausa')return empieza();if(C.est==='oye')pausa('')}
