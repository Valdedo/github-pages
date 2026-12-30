// Álbum de pegatinas: coleccionables. No se dice cuáles son hasta que salen; llegan en un sobre cerrado que se abre en el
// álbum (Andrés, 27/12/2026). Cada persona tiene el suyo, guardado en el servidor: es el mismo en el móvil y en el ordenador.
import { html, S, U, pon, Cab, Seccion, momento, avisa, cierra, ir, Ico, pl, fCorta, useState, useEffect, useRef, api } from './nucleo.js';
import { arranque, conArranque, SORPRESAS } from './pegatinas.js';
import { FAMILIAS, TODAS, POR, HUECO, foto } from './coleccion.js';
import { enTienda } from './nucleo.js';
import './album.css';

/* ── Lo que lleva cada uno. En el aparato: { v: veces, f: día, a: sobre abierto }; antes era un 1 ── */
const de = k => { const x = S.album?.[k]; return !x ? null : x === 1 ? { v: 1, a: 1 } : x; };
const manda = d => api.api.post('/api/v27/album', d).catch(() => { /* sin cobertura: se queda aquí y se manda al volver a abrir */ });
const cambiaA = (k, d) => pon(s => { s.album = { ...s.album, [k]: { ...de(k), ...d } }; });
export const cerrados = () => TODAS.filter(x => de(x.k) && !de(x.k).a);
export const pegadas = () => TODAS.filter(x => de(x.k)?.a).length;
/* El álbum es de Andrés y de la tienda. A Melchor y a Manolo les salen las animaciones, pero no sobres: menos cosas en la pantalla */
export const pega = k => {
  if (!POR.has(k) || !enTienda()) return; const x = de(k);
  cambiaA(k, x ? { v: x.v + 1 } : { v: 1, a: 0, f: new Date().toISOString() }); manda({ clave: k, suma: 1 });
  if (!x) { U.sobre = k; U.pinta(); }
  if (/^m-(firmado|oro|entregado)$/.test(k)) { const n = ['m-firmado', 'm-oro', 'm-entregado'].reduce((a, y) => a + (de(y)?.v || 0), 0); if (n >= 25) una('firmas25'); if (n >= 100) una('firmas100'); }
};
/* Las que solo salen una vez */
export const una = k => { if (!de(k)) pega(k); };
const toca = n => Math.random() < 1 / n;
/* Al facturar puede salir el cuélebre; al deshacer, el trasgu */
export const facturo = () => { una('cierre'); if (toca(10)) una('cuelebre'); };
export const deshizo = () => { if (toca(6)) una('trasgu'); };

/* Lo del servidor y lo del aparato se juntan una vez, al abrir */
let juntando = null;
const junta = () => juntando ||= (async () => {
  if (!enTienda()) return;
  try {
    const L = (await api.api.get('/api/v27/album')).data, M = new Map(L.map(x => [x.clave, x]));
    for (const k of Object.keys(S.album || {})) { const x = de(k), y = M.get(k); if (POR.has(k) && (!y || y.veces < x.v || x.a && !y.abierta)) await manda({ clave: k, veces: x.v, abierta: !!x.a }); }
    pon(s => { const A = { ...s.album }; for (const y of L) { const x = de(y.clave); A[y.clave] = { v: Math.max(y.veces, x?.v || 0), a: y.abierta || x?.a ? 1 : 0, f: y.created_at + 'Z' }; } s.album = A; });
  } catch { juntando = null; /* sin cobertura: a la próxima */ }
})();

/* ── Cuándo sale cada una ── */
/* Al abrir la app: la animación que toque y, a veces, algo más. fin: cuando la animación ya no tapa la pantalla */
export const alAbrir = fin => {
  let ya = false; try { ya = sessionStorage.getItem('cfArrancado27') === '1'; sessionStorage.setItem('cfArrancado27', '1'); } catch { /* nada */ }
  junta(); if (ya) return fin?.();
  const luego = () => { const d = new Date(), h = d.getHours(), w = d.getDay(); if (h >= 5 && h < 8) una('gallo'); if (h >= 23 || h < 5) una('buho'); if (w === 5 && h >= 17) una('viernes'); if (w === 6 && h >= 8 && h < 14) una('sabado'); if (matchMedia('(prefers-color-scheme: dark)').matches) una('luna'); if (toca(18)) una('gato'); if (toca(30)) una('xana'); if (toca(30)) una('nuberu'); };
  const f = () => junta().then(luego);
  if (conArranque()) arranque({ fin: k => { pega(k); f(); fin?.(); } }); else { f(); fin?.(); }
};
/* Con cada repaso de los datos: ¿no queda nada pendiente?, ¿se acaba de terminar una compra? */
let porColocar = null;
export const repasa = pendientes => {
  if (!S.listo) return;
  const P = new Set(S.compras.filter(x => x.est === 'colocar').map(x => x.id));
  if (porColocar && !de('compra') && [...porColocar].some(i => !P.has(i) && S.compras.some(x => x.id === i))) una('compra');
  porColocar = P; if (!de('aldia') && !pendientes().length) una('aldia');
};
/* Pitar cinco veces al camión dormido */
let pitos = []; addEventListener('cf-pita', () => { const a = Date.now(); pitos = [...pitos.filter(t => a - t < 25000), a]; if (pitos.length >= 5) { pitos = []; una('vaca'); } });
/* Cinco toques seguidos en el logotipo: una sorpresa que no hayas visto */
let toques = []; export const logoTocado = () => { const a = Date.now(); toques = [...toques.filter(t => a - t < 2600), a]; if (toques.length < 5) return; toques = []; const q = SORPRESAS.filter(k => !de(k)), L = q.length ? q : SORPRESAS; arranque({ q: L[Math.floor(Math.random() * L.length)], fin: pega }); };

/* ── El sobre ── */
export const Sobre = ({ t = 60 }) => html`<svg class="sobre" viewBox="0 0 120 150" width=${t} height=${Math.round(t * 1.25)} aria-hidden="true"><defs><linearGradient id="sb1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#45C27A"/><stop offset=".5" stop-color="#1F7A47"/><stop offset="1" stop-color="#114E2C"/></linearGradient></defs>
  <g class="sb-b"><path d="M8 22H112V134Q112 142 104 142H16Q8 142 8 134Z" fill="url(#sb1)"/><path d="M8 22H112V40H8Z" fill="#0B3A20" opacity=".25"/><path d="M8 128H112V134Q112 142 104 142H16Q8 142 8 134Z" fill="#0B3A20" opacity=".3"/><path d="M24 22L70 142H40L8 60V22Z" fill="#fff" opacity=".14"/><circle cx="60" cy="86" r="31" fill="#fff" opacity=".96"/><g transform="translate(60 84) scale(.21) translate(-104 -80)"><path d="M103 0 132 28 0 160V103Z" fill="#2BAD70"/><path d="M136 33 208 104V159L109 60Z" fill="#17593A"/></g></g>
  <g class="sb-t"><path d="M8 24V10L14.5 4L21 10L27.5 4L34 10L40.5 4L47 10L53.5 4L60 10L66.5 4L73 10L79.5 4L86 10L92.5 4L99 10L105.5 4L112 10V24Z" fill="#2FAE66"/><path d="M8 18H112V24H8Z" fill="#0B3A20" opacity=".22"/></g></svg>`;
/* Aviso de que ha salido una: cae el sobre arriba. No sale mientras firma el cliente */
export function AvisoSobre() {
  const q = () => { U.sobre = null; U.pinta(); };
  useEffect(() => { const t = setTimeout(q, 7000); return () => clearTimeout(t); }, [U.sobre]);
  return html`<div class="cae-sobre" role="status"><button onClick=${() => { q(); ir('album'); }}><${Sobre} t=${38}/><span><b>Te ha salido una pegatina</b><small>Toca para abrir el sobre</small></span></button></div>`;
}

/* La pegatina, con brillo de colores si es rara. Se inclina al pasar el dedo o el ratón */
const Peg = ({ x, grande }) => {
  const e = useRef();
  const mueve = a => { const n = e.current, b = n.getBoundingClientRect(), X = (a.clientX - b.left) / b.width - .5, Y = (a.clientY - b.top) / b.height - .5; n.style.setProperty('--ry', `${(X * 34).toFixed(1)}deg`); n.style.setProperty('--rx', `${(-Y * 34).toFixed(1)}deg`); n.style.setProperty('--hx', `${(50 + X * 90).toFixed(0)}%`); };
  const quieta = () => { ['--rx', '--ry', '--hx'].forEach(k => e.current?.style.removeProperty(k)); };
  return html`<span ref=${e} class=${'peg' + (x.rara ? ' rara' : '') + (grande ? ' grande' : '')} style=${`--im:url(${foto(x.k)})`} ...${grande ? { onPointerMove: mueve, onPointerLeave: quieta, onPointerUp: quieta } : {}}><img src=${foto(x.k)} alt="" width="420" height="420" loading=${grande ? 'eager' : 'lazy'} draggable=${false}/></span>`;
};
const TXT = { 'm-firmado': ['firmado', { t: 'Firmado', d: '' }], 'm-oro': ['firmado', { t: '¡De oro!', d: '', oro: true }], 'm-entregado': ['entregado', { t: 'Entregado', d: '' }], 'm-foto': ['foto', { t: 'Entregado', d: '', img: foto('m-entregado') }], 'm-avion': ['avion', { t: 'Copia mandada', d: '' }], 'm-impreso': ['impreso', { t: 'Recoge la copia', d: '' }] };
/* Volver a verla: las de abrir la app y las fiestas, enteras; las de firmar, entregar…, su escena; las demás se dibujan solas */
const anima = k => matchMedia('(prefers-reduced-motion: reduce)').matches ? null : TXT[k] ? () => momento(TXT[k][0], TXT[k][1], 4600) : ['circ', 'onda'].includes(POR.get(k).f) ? () => arranque({ q: k }) : () => momento('peg:' + k, { t: POR.get(k).n, d: POR.get(k).d }, 5200);

/* Ver una en grande; si viene en sobre, primero se rasga */
function Ver({ k, sobre, fuera, sigue }) {
  const x = POR.get(k), a = de(k) || { v: 1 }, [f, sf] = useState(sobre ? 'sobre' : 'ver'), z = useRef(), an = anima(k), quedan = cerrados().filter(y => y.k !== k).length;
  useEffect(() => { const antes = document.activeElement; z.current?.focus({ preventScroll: true }); const e = v => { if (v.key === 'Escape') { v.stopPropagation(); fuera(); } }; addEventListener('keydown', e, true); document.documentElement.style.overflow = 'hidden'; return () => { removeEventListener('keydown', e, true); document.documentElement.style.overflow = ''; antes?.focus?.({ preventScroll: true }); }; }, []);
  const abre = () => { if (f !== 'sobre') return; try { navigator.vibrate?.([20, 40, 60]); } catch { /* nada */ } sf('rasga'); cambiaA(k, { a: 1 }); manda({ clave: k, abierta: true }); setTimeout(() => sf('sale'), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520); };
  return html`<div class=${'abre-peg ' + f} role="dialog" aria-modal="true" aria-label=${f === 'sobre' ? 'Sobre cerrado' : x.n} tabindex="-1" ref=${z} onClick=${e => { if (e.target === e.currentTarget && f !== 'rasga') fuera(); }}>
    ${f === 'sobre' || f === 'rasga' ? html`<button class="ab-sobre" onClick=${abre}><${Sobre} t=${190}/><b>Toca para abrirlo</b></button>`
    : html`${f === 'sale' && html`<span class=${'ab-rayos' + (x.rara ? ' rara' : '')} aria-hidden="true"></span><span class="ab-conf" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => html`<i style=${`--a:${(i * 137.5) % 360}deg;--d:${120 + (i * 53) % 130}px;--c:${['#2FAE66', '#FFC93C', '#E2453C', '#3E86AD', '#E85A9A'][i % 5]};animation-delay:${(i % 6) * 30}ms`}></i>`)}</span>`}
      <${Peg} x=${x} grande/><div class="ab-t"><small>${x.rara ? 'Rara, ' : ''}n.º ${x.num} de ${TODAS.length}</small><h2>${x.n}</h2><p>${x.d}</p>${!sobre && html`<p class="nota">${[a.f && 'Te salió ' + dia(a.f), a.v > 1 && `${a.v} veces`].filter(Boolean).join(', ')}</p>`}</div>
      <div class="bts">${sobre ? html`${quedan > 0 && html`<button class="bt" onClick=${sigue}>Abrir otro (${quedan})</button>`}<button class="bt f" onClick=${fuera}>Pegarla</button>` : html`${an && html`<button class="bt" onClick=${() => { fuera(); an(); }}>Ver la animación</button>`}<button class="bt f" onClick=${fuera}>Cerrar</button>`}</div>`}</div>`;
}
const dia = f => { const d = new Date(f), h = new Date(); h.setHours(0, 0, 0, 0); return fCorta(Math.round((new Date(d).setHours(0, 0, 0, 0) - h) / 864e5)); };

export function Album() {
  const [v, sv] = useState(null), [nueva, sn] = useState(null), [mal, sm] = useState(null), C = cerrados(), n = pegadas();
  useEffect(() => { U.sobre = null; }, []);
  const abre = k => sv({ k, sobre: !de(k).a, id: Math.random() });
  const no = k => { sm(null); requestAnimationFrame(() => sm(k)); avisa('Esa todavía no te ha salido'); };
  return html`<${Cab} atras="Más" padre="mas" t="Álbum de pegatinas" sub=${`${n} de ${TODAS.length}`}/><div class="pag main"><div class="cuerpo"><div class="alb-b" role="img" aria-label=${`Llevas ${n} de ${TODAS.length}`}><i style=${`width:${Math.max(n / TODAS.length * 100, n ? 3 : 0)}%`}></i></div>
    ${C.length > 0 && html`<button class="alb-s" onClick=${() => abre(C[0].k)}><${Sobre} t=${66}/><span><b>${C.length === 1 ? 'Tienes un sobre' : `Tienes ${C.length} sobres`}</b><small>Toca para abrirlo${C.length > 1 ? 's' : ''}</small></span><${Ico} n="sig" t=${22}/></button>`}
    ${n === 0 && !C.length && html`<p class="nota">Van saliendo solas mientras usas la app. Unas salen el primer día y otras cuestan más.</p>`}
    ${FAMILIAS.map(({ t, L }) => html`<${Seccion} t=${t} n=${`${L.filter(x => de(x.k)?.a).length} de ${L.length}`}><div class="album">${L.map(({ k }) => { const x = POR.get(k), a = de(k);
      return a?.a ? html`<button key=${k} class=${'si' + (nueva === k ? ' cae' : '')} style=${`--g:${((x.num * 47) % 9 - 4) * .9}deg`} onClick=${() => abre(k)}><${Peg} x=${x}/>${x.n}${a.v > 1 && html`<small>×${a.v > 999 ? '999' : a.v}</small>`}</button>`
        : html`<button key=${k} class=${(a ? 'llega' : 'no') + (mal === k ? ' nones' : '')} aria-label=${a ? `Número ${x.num}: sobre por abrir` : `Número ${x.num}: todavía no te ha salido`} onClick=${() => a ? abre(k) : no(k)}><svg viewBox="26 26 208 208" aria-hidden="true"><path d=${HUECO[x.f]}/></svg>${a ? html`<${Sobre} t=${54}/>` : html`<b>${x.num}</b>`}</button>`; })}</div><//>`)}</div></div>
    ${v && html`<${Ver} key=${v.id} ...${v} fuera=${() => { if (v.sobre && de(v.k).a) sn(v.k); sv(null); }} sigue=${() => { const s = cerrados().find(y => y.k !== v.k); sv({ k: s.k, sobre: true, id: Math.random() }); }}/>`}`;
}
