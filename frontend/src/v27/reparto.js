// Lo de Melchor: lo que lleva hoy, sus recados y su horario. Nada más (Andrés: «es nulo para la tecnología»).
// Letra grande y un solo botón por carga. La carga por dentro, la firma y la foto son las de siempre de la 2027 (`cargas.js`, `albaranes.js`).
import { html, S, U, ir, avisa, pregunta, trae, Ico, Cab, Av, Seccion, Largo, Vacio, Girando, useState, useEffect, cli, pl, casa, yo, fLarga } from './nucleo.js';
import { firmada, misRecados, Recados } from './cargas.js';
import { porFirmar } from './albaranes.js';
import { SuHoy, SuHorario } from './turnos.js';
import { usaAvisos } from './mas.js';
import { cola, firmaGuardada, reintentarFirma, descartarFirma } from '../lib/offline';
import { colaCargas, reintentarFirmaCarga, descartarFirma as descartaCarga } from '../lib/offlineCargas';

const faltan = c => c.ent.filter(e => !e.hecho && !firmada(e));
const lista = a => { const u = [...new Set(a.filter(Boolean))]; return u.length > 2 ? `${u.slice(0, 2).join(', ')} y ${u.length - 2} más` : u.join(' y '); };
const sinFirmar = () => porFirmar().filter(x => !firmaGuardada(x.nid));

/* Una carga: de quién, dónde, cuánto lleva marcado y qué toca */
function Viaje({ c }) {
  const F = faltan(c), L = F.flatMap(e => e.lin), n = L.filter(l => l.ok).length, listo = F.every(e => e.lista);
  return html`<button class="tar viaje t-b" onClick=${() => ir('carga-' + c.id)}><b>${lista(F.map(e => cli(e.cli).n))}</b>${F.some(e => e.obra) && html`<span class="viaje-o"><${Ico} n="mapa" t=${19}/>${lista(F.map(e => e.obra))}</span>`}
    <span class="viaje-b" aria-hidden="true"><i style=${`width:${L.length ? n / L.length * 100 : 0}%`}></i></span>
    <span class="nota">${[listo ? 'Todo cargado: falta entregarlo' : `Cargado ${n} de ${L.length}`, F.length > 1 && pl(F.length, 'entrega')].filter(Boolean).join(' · ')}</span>
    <span class="bt b g t">${listo ? 'Entregar' : n ? 'Seguir cargando' : 'Empezar a cargar'}<${Ico} n="sig" t=${22}/></span></button>`;
}
/* Firmas hechas sin cobertura: las que esperan y las que el servidor no aceptó. Nunca se tiran sin preguntar */
function Pendientes() {
  const A = cola(), B = colaCargas().filter(x => x.tipo === 'firma'), mal = [...A.filter(x => x.error).map(x => ({ k: 'a' + x.id, n: x.cliente || x.numero, e: x.error, otra: () => reintentarFirma(x.id), quita: () => descartarFirma(x.id) })), ...B.filter(x => x.error).map(x => ({ k: 'e' + x.entregaId, n: x.cliente, e: x.error, otra: () => reintentarFirmaCarga(x.entregaId), quita: () => descartaCarga(x.entregaId) }))];
  const esp = [...A, ...B].filter(x => !x.error);
  return html`${mal.map(x => html`<div class="tar pila" key=${x.k}><b class="h2 rojo-t">No se pudo enviar la firma de ${x.n}</b><p class="nota">${x.e}</p><div class="bts"><button class="bt f" onClick=${() => { avisa('Enviando la firma…'); x.otra(); }}>Reintentar</button><button class="bt r" onClick=${() => pregunta('Quitar la firma', `Se borra del móvil la firma de ${x.n} y habrá que volver a firmar.`, 'Quitarla', x.quita, true)}>Quitarla</button></div></div>`)}
    ${esp.length > 0 && html`<p class="avi amb"><${Ico} n="reloj" t=${20}/><span>${esp.length === 1 ? `La firma de ${esp[0].cliente || 'una entrega'} está guardada y se envía sola` : `${esp.length} firmas guardadas. Se envían solas`} cuando vuelva la cobertura.</span></p>`}`;
}
const usaRed = () => { const [si, s] = useState(navigator.onLine); useEffect(() => { const f = () => s(navigator.onLine); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f); }; }, []); return si; };

export function Ruta() {
  const red = usaRed(), [av, cambia] = usaAvisos(), L = S.cargas.filter(c => faltan(c).length), hechas = S.cargas.some(c => c.ent.length && !faltan(c).length), n = L.reduce((a, c) => a + faltan(c).length, 0), R = misRecados(), O = sinFirmar().length;
  return html`<${Cab} marca t="Hoy" sub=${fLarga(0)} der=${html`<button class="solo-mov" aria-label="Más opciones" onClick=${() => ir('mas')}><${Av} n=${yo().n}/></button>`}/><div class="pag main ruta">
    ${S.mal && !L.length && html`<div class="tar pila" style="margin-bottom:16px"><b class="h2">No hay conexión con la app</b><p class="nota">${S.mal}</p><button class="bt f" onClick=${() => trae()}>Reintentar</button></div>`}
    <div class="cuerpo dos"><div class="pila" style="gap:22px">
      <section class="tar pila hoy-m"><p class="nota">${fLarga(0)}</p><${SuHoy} k=${S.quien || 'melchor'}/></section>
      ${!red && html`<p class="avi amb"><${Ico} n="aviso" t=${20}/><span>Sin cobertura. Puedes cargar y firmar igual: se envía solo al volver.</span></p>`}
      <${Pendientes}/>
      ${L.length ? html`<section class="viajes"><h2>${n === 1 ? '1 entrega' : `${n} entregas`}</h2>${L.map(c => html`<${Viaje} key=${c.id} c=${c}/>`)}</section>` : !S.listo && !S.mal ? html`<${Girando} t="Mirando qué llevas hoy…"/>` : html`<${Vacio} t=${hechas ? 'Todo entregado' : 'Nada por entregar'} d="Cuando te manden una carga, sale aquí."/>`}
      ${R.length > 0 && html`<${Recados} R=${R}/>`}
      ${av === 'desactivados' && html`<div class="tar pila"><b class="h2">Que te suene el móvil</b><p class="nota">Te avisa cuando te manden una carga o un recado.</p><button class="bt f g t" onClick=${cambia}><${Ico} n="campana"/>Activar los avisos</button></div>`}
      ${O > 0 && html`<button class="bt lin t" onClick=${() => ir('otros')}>Firmar otro albarán de la tienda (${O})</button>`}
    </div><div class="pila" style="gap:22px"><${SuHorario} k=${S.quien || 'melchor'}/><button class="bt t" onClick=${() => ir('turnos')}><${Ico} n="cal"/>Ver más turnos</button></div></div></div>`;
}

/* Uno que no va en ninguna carga: vienen a por ello al almacén, o se lo lleva de camino */
export function Otros() {
  const [q, sq] = useState(''), L = sinFirmar().sort((a, b) => b.dia - a.dia), V = L.filter(x => !q || casa(`${x.num} ${cli(x.cli).n} ${x.obra}`, q));
  return html`<${Cab} atras="Hoy" padre="hoy" t="Firmar un albarán" sub=${L.length ? `${pl(L.length, 'albarán', 'albaranes')} de la tienda sin firmar` : ''}/><div class="pag main"><div class="cuerpo">
    ${L.length > 6 && html`<div class="bus"><label><${Ico} n="lupa" t=${20}/><input id="busca-otro" type="text" autocomplete="off" aria-label="Buscar" placeholder="Cliente, obra o número" value=${q} onInput=${e => sq(e.target.value)}/></label></div>`}
    ${V.length ? html`<div class="pila"><${Largo} key=${q} items=${V} n=${10} pinta=${x => html`<article class="enc" key=${x.id}><${Av} n=${cli(x.cli).n}/><button class="x t-b" onClick=${() => ir('firma-' + x.id)}><b>${cli(x.cli).n}</b><span class="q">${x.num}${x.obra ? ' · ' + x.obra : ''}</span></button><button class="a f" onClick=${() => ir('firma-' + x.id)}>Firmar</button></article>`}/></div>` : html`<p class="tar">${q ? 'Ninguno con ese nombre.' : 'No queda ninguno sin firmar.'}</p>`}</div></div>`;
}
