// La versión 2027: el marco (menú, hojas, avisos), qué pantalla toca según la dirección y cuándo se ponen al día los datos.
// Las pantallas de siempre que se siguen usando (recibir mercancía, márgenes) entran por `antes`, ya vestidas (`antes.css`).
import { useLocation } from 'react-router-dom';
import { html, S, U, useEffect, useState, ruta, ir, cambia, cierra, quitaAviso, finMomento, Ico, Logo, Av, Cab, yo, trae } from './nucleo.js';
import { haceDe, verTramo } from './estado.js';
import { Precios, Tarifa, Familia, PrecioPag, Etiquetas, Bolsa, Camara, cargarPrecios, idDe } from './precios.js';
import { Encargos, Encargo, Patatas, Faltas, Apuntar, cuentas } from './encargos.js';
import { Albaranes, Albaran, Firma, Firmado, Clientes, Cliente, Cierre, porFirmar } from './albaranes.js';
import { Cargas, Carga, Compras, enCurso } from './cargas.js';
import { Vencimientos } from './venc.js';
import { Mas, Papelera, Codigos, Cambios, siempreTab } from './mas.js';
import { Turnos, horario, tramo } from './turnos.js';
import { Hoy, cosas } from './hoy.js';
import { Tableta } from './tableta.js';
import { Album, alAbrir, logoTocado, repasa, deshizo, AvisoSobre } from './album.js';
import { PegAviso, Escena } from './pegatinas.js';
import { vigila } from './salva.js';
import { esTableta } from '../lib/dispositivo';
import { getDashboardStats } from '../api/client';
import './v27.css';
import './extra.css';
import './antes.css';
import './noche.css';
import './cristal.css';
import './fondo.css';
import './tejado/tejado.css';

const P = { hoy: Hoy, precios: Precios, tarifa: Tarifa, familia: Familia, precio: PrecioPag, etiquetas: Etiquetas, encargos: Encargos, encargo: Encargo, patatas: Patatas, faltas: Faltas, apuntar: Apuntar, albaranes: Albaranes, albaran: Albaran, firma: Firma, firmado: Firmado, clientes: Clientes, cliente: Cliente, cierre: Cierre, cargas: Cargas, carga: Carga, compras: Compras, turnos: Turnos, vencimientos: Vencimientos, mas: Mas, papelera: Papelera, codigos: Codigos, cambios: Cambios, album: Album, tableta: Tableta };
const DE = { hoy: 'hoy', precios: 'precios', tarifa: 'precios', familia: 'precios', precio: 'precios', encargos: 'encargos', encargo: 'encargos', patatas: 'encargos', faltas: 'encargos', apuntar: 'encargos', albaranes: 'albaranes', albaran: 'albaranes', cierre: 'albaranes', compras: 'albaranes', documento: 'albaranes', cargas: 'cargas', carga: 'cargas', turnos: 'turnos' };
const LLENA = ['firma', 'firmado', 'tableta'];
const ANTES = [[/^\/documento\/\d+/, 'documento', 'Recibir mercancía', 'Compras', 'compras'], [/^\/ajustes$/, 'ajustes', 'Márgenes y precios', 'Más', 'mas']];

/* Las direcciones de siempre (avisos del móvil, enlaces guardados) llevan a su pantalla nueva */
export function nueva({ pathname: p, search }) {
  if (p === '/' || ANTES.some(a => a[0].test(p))) return null;
  const q = new URLSearchParams(search), m = /^\/([a-z]+)(?:\/([^/]+))?(?:\/([^/]+))?(?:\/([^/]+))?/.exec(p) || [], [, a, b, , d] = m;
  if (a === 'firmas') return b ? 'albaran-v' + b : 'albaranes';
  if (a === 'cargas') return b ? 'carga-' + b : 'cargas';
  if (a === 'reparto') return b === 'cargas' && m[3] ? 'carga-' + m[3] : 'hoy';
  if (a === 'pedidos') return b === 'patatas' ? 'patatas' : b ? 'encargo-p' + b : 'encargos';
  if (a === 'reparaciones') return b ? 'encargo-r' + b : 'encargos';
  if (a === 'albaranes') return 'compras';
  if (a === 'tarifas') return d === 'ficha' && q.get('ref') ? 'precio-' + idDe(b, q.get('ref')) : b ? 'tarifa-' + b : 'precios';
  return { turnos: 'turnos', vencimientos: 'vencimientos', mostrador: 'tableta', consulta: 'precios', venta: 'precios', catalogo: 'precios', analisis: 'vencimientos', etiquetas: 'etiquetas' }[a] || 'hoy';
}

/* En qué pantalla abre este aparato */
const inicio = () => { try { if (sessionStorage.getItem('cf27sal')) return 'hoy'; } catch { /* nada */ } const f = siempreTab(); return f ?? esTableta() ? 'tableta' : 'hoy'; };
const menu = () => { const c = cuentas(); return [['hoy', 'hoy', 'Hoy'], ['precios', 'precios', 'Precios'], ['encargos', 'encargos', 'Encargos', c.llegado + c.pedir], ['albaranes', 'albaranes', 'Albaranes', porFirmar().length], ['cargas', 'camion', 'Cargas', enCurso().length, 1], ['turnos', 'cal', 'Turnos', 0, 1], ['mas', 'puntos', 'Más']]; };

/* Los datos se traen al abrir, al volver a la app y cuando alguien ha cambiado algo (se pregunta cada minuto) */
function usaDatos() {
  useEffect(() => {
    let firma = '';
    trae().then(() => cargarPrecios());
    const hoy = new Date(), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; verTramo(tramo(iso(hoy))); verTramo(tramo(iso(new Date(hoy.getTime() + 45 * 864e5))));
    const alVolver = () => { if (!document.hidden && haceDe() > 25000) { trae(); cargarPrecios(); } };
    const mira = async () => { if (document.hidden) return; cargarPrecios(); if (haceDe() > 6 * 60000) return trae(); try { const m = JSON.stringify((await getDashboardStats()).data); if (firma && m !== firma) trae(); firma = m; } catch { /* sin red */ } };
    const t = setInterval(mira, 60000), cola = () => trae('firmas', 'cargas');
    document.addEventListener('visibilitychange', alVolver); window.addEventListener('focus', alVolver); window.addEventListener('cf-cola-enviada', cola); window.addEventListener('online', alVolver);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', alVolver); window.removeEventListener('focus', alVolver); window.removeEventListener('cf-cola-enviada', cola); window.removeEventListener('online', alVolver); };
  }, []);
}

const POS = {}; let pila = [];
export function App27({ antes }) {
  const loc = useLocation(), [, pinta] = useState(0), va = nueva(loc), vieja = ANTES.find(a => a[0].test(loc.pathname));
  const r = vieja ? vieja[1] + loc.pathname : loc.hash.slice(1) || inicio();
  usaDatos();
  /* La barra del móvil, del color del fondo: en claro y en oscuro */
  useEffect(() => {
    const m = document.querySelector('meta[name=theme-color]'), q = matchMedia('(prefers-color-scheme: dark)'), antes = m?.content;
    const pon = () => { if (m) m.content = q.matches ? '#101C16' : '#DDEEE5'; };
    pon(); q.addEventListener?.('change', pon); return () => { q.removeEventListener?.('change', pon); if (m) m.content = antes; };
  }, []);
  useEffect(() => { U.pinta = () => pinta(n => n + 1); document.documentElement.classList.add('v27'); document.documentElement.classList.remove('v27-carga'); alAbrir(); U.pinta(); return () => { document.documentElement.classList.remove('v27'); U.pinta = () => {}; }; }, []);
  useEffect(() => { if (va) cambia(va + (va === 'precios' && loc.search ? '' : '')); }, [va]);
  /* Al volver atrás, la lista queda donde estaba */
  useEffect(() => {
    if (!U.hoja?.fija) cierra();
    const atras = pila.length > 1 && pila.at(-2) === r; if (atras) pila.pop(); else if (pila.at(-1) !== r) pila.push(r);
    const y = atras ? POS[r] || 0 : 0; requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y)));
    const anota = () => { POS[r] = scrollY; }; let t = setTimeout(() => addEventListener('scroll', anota, { passive: true }), 200);
    /* Al dejar una pantalla de siempre, lo que se haya cambiado en ella */
    if (vieja) return () => { clearTimeout(t); removeEventListener('scroll', anota); trae('compras'); };
    return () => { clearTimeout(t); removeEventListener('scroll', anota); };
  }, [r]);
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') { if (U.camara) return; cierra(); } if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { const b = document.querySelector('.a27 .bus input'); if (b) { e.preventDefault(); b.focus(); } } };
    const c = e => { if (e.target.closest?.('img.logo')) logoTocado(); };
    addEventListener('keydown', k); addEventListener('click', c); return () => { removeEventListener('keydown', k); removeEventListener('click', c); };
  }, []);
  useEffect(() => { document.querySelectorAll('.a27 .pes .on').forEach(e => { const p = e.parentNode; p.scrollLeft = e.offsetLeft - p.offsetLeft - 20; }); });
  useEffect(() => vigila(), []);
  useEffect(() => { repasa(cosas); });
  const M = menu(), pf = porFirmar().length; useEffect(() => { document.title = pf > 0 ? `(${pf}) Casa Fonso` : 'Casa Fonso'; }, [pf]);
  let [s, ...q] = r.split('-'); if (vieja) s = vieja[1]; else if (!P[s]) { s = 'hoy'; q = []; }
  const Pag = P[s], on = DE[s] || 'mas', onM = on === 'cargas' ? 'albaranes' : on === 'turnos' ? 'mas' : on, llena = LLENA.includes(s);
  const go = k => e => { e.preventDefault(); if (ruta() === k) scrollTo({ top: 0, behavior: 'smooth' }); else ir(k); };
  return html`<div class="a27"><div class="techo" aria-hidden="true"/><div class=${llena ? '' : 'app'}>${!llena && html`<aside class="lat"><a class="logo" href="/#hoy" onClick=${go('hoy')}><${Logo}/></a>${M.map(([k, i, n, c]) => html`<a href=${'/#' + k} class=${on === k ? 'on' : ''} onClick=${go(k)}><${Ico} n=${i}/><span>${n}</span>${c > 0 && html`<i>${c}</i>`}</a>`)}<button class="yo" onClick=${() => ir('mas')}><${Av} n=${yo().n}/><span><b>${yo().n}</b><small>${horario(S.quien, 0).c}</small></span></button></aside>`}
   ${vieja ? html`<div class="vieja" key=${r}><${Cab} atras=${vieja[3]} padre=${vieja[4]} t=${vieja[2]}/><div class=${'cf-antes ' + vieja[1]}>${antes}</div></div>` : va ? null : html`<${Pag} key=${s === 'tableta' ? s : r} p=${q.join('-')}/>`}
   ${!llena && html`${(s === 'hoy' || DE[s] === 'precios') && html`<${Bolsa}/>`}<nav class="nav" aria-label="Apartados">${M.filter(m => !m[4]).map(([k, i, n, c]) => html`<a href=${'/#' + k} class=${onM === k ? 'on' : ''} onClick=${go(k)}><${Ico} n=${i} t=${24}/>${n}${c > 0 && html`<i>${c > 99 ? '99+' : c}</i>`}</a>`)}</nav>`}
   ${U.hoja && html`<div class="velo" onClick=${e => { if (e.target === e.currentTarget) cierra(); }}><div class=${'hoja' + (U.hoja.ancha === true ? ' ancha' : U.hoja.ancha ? ' ' + U.hoja.ancha : '')} role="dialog" tabindex="-1" ref=${e => { if (e && !e.dataset.f) { e.dataset.f = 1; e.focus({ preventScroll: true }); } }} aria-modal="true" aria-label=${U.hoja.titulo}><header><h2>${U.hoja.titulo}</h2>${!U.hoja.fija && html`<button aria-label="Cerrar" onClick=${cierra}><${Ico} n="x" t=${20} g=${2.2}/></button>`}</header><${U.hoja.cuerpo}/></div></div>`}
   ${U.camara && html`<${Camara}/>`}
   ${U.aviso && html`<div class=${'aviso' + (U.aviso.mal ? ' mal' : '')} role=${U.aviso.mal ? 'alert' : 'status'} key=${U.aviso.k}><${PegAviso} t=${U.aviso.t}/><span>${U.aviso.t}</span>${U.aviso.deshacer && html`<button onClick=${() => { const f = U.aviso.deshacer; quitaAviso(); f(); deshizo(); }}>Deshacer</button>`}</div>`}
   ${U.sobre && !U.momento && !U.hoja && !['firma', 'firmado', 'album'].includes(s) && html`<${AvisoSobre} key=${'sobre-' + U.sobre}/>`}
   ${U.momento && html`<button class="mom" key=${U.momento.id} onClick=${finMomento}><${Escena} ...${U.momento} k=${U.momento.k}/><b>${U.momento.t}</b><span>${U.momento.d}</span></button>`}</div></div>`;
}
