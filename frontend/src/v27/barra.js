/* La barra de abajo del móvil y su burbuja de cristal (Andrés, 31/12/2026: «mantienes pulsado, arrastras y se arrastra contigo esa burbuja, hasta que la sueltas encima de una»).
   - Un toque es un toque, como siempre; la burbuja va sola de un apartado a otro.
   - Si se mantiene el dedo (0,12 s) o se desliza, la burbuja se levanta, se pega al dedo y se entra donde se suelta. Si se vuelve a donde se estaba, no pasa nada.
   Va en tres capas (barra.css): los apartados en gris con un hueco donde está la burbuja, la burbuja, y otra copia en verde y algo más grande que solo se ve dentro de
   ella: por eso parece una lupa. Aquí solo se calculan cuatro números, con muelles: --i (en qué apartado, con decimales), --z (lo levantada que está), --g y --a (cuánto
   crece a lo ancho y a lo alto). Parada no gasta: el bucle se para solo. */
import { useLayoutEffect } from './h.js';
import { html, useRef, Ico } from './nucleo.js';

const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Un muelle: [posición, velocidad] hacia `a`, con fuerza k y freno c */
const muelle = (p, v, a, k, c, dt) => { const w = v + (k * (a - p) - c * v) * dt; return [p + w * dt, w]; };

function motor() {
  const b = { el: null, n: 1, i: -1, vi: 0, z: 0, vz: 0, e: 0, ti: 0, tz: 0, d: null, raf: 0, t: 0, traga: false };
  const pinta = () => { const s = b.el?.style; if (!s) return; const e = b.e * Math.min(1, b.z + .25), z = Math.max(-.12, b.z);
    s.setProperty('--i', b.i.toFixed(4)); s.setProperty('--z', Math.max(0, z).toFixed(3)); s.setProperty('--g', (8 * z + e).toFixed(2) + 'px'); s.setProperty('--a', (11 * z - e * .32).toFixed(2) + 'px'); };
  const bajoElDedo = () => { const r = b.el.getBoundingClientRect(), w = (r.width - 10) / b.n; return Math.max(-.1, Math.min(b.n - .9, (b.d.x - r.left - 5) / w - .5)); };
  const paso = t => { b.raf = 0; if (!b.el) return;
    let dt = Math.min(.04, Math.max(.001, (t - b.t) / 1000)); b.t = t; const ancho = b.el.clientWidth / b.n;
    if (b.d?.coge) { b.ti = bajoElDedo(); const c = Math.round(b.ti); if (c !== b.d.c) { if (b.d.c != null) navigator.vibrate?.(4); b.d.c = c; } }
    else if (b.tz && Math.abs(b.ti - b.i) < .2) b.tz = 0;
    const [k, c] = b.d?.coge ? [820, 46] : [250, 23];
    for (let q = Math.ceil(dt / .005), h = dt / q; q--;) { [b.i, b.vi] = muelle(b.i, b.vi, b.ti, k, c, h); [b.z, b.vz] = muelle(b.z, b.vz, b.tz, 380, b.tz ? 25 : 30, h); }
    b.e += (Math.min(17, Math.abs(b.vi) * ancho * .013) - b.e) * Math.min(1, dt * 16);
    if (!b.d?.coge && !b.tz && Math.abs(b.ti - b.i) < .002 && Math.abs(b.vi) < .02 && Math.abs(b.z) < .004 && Math.abs(b.vz) < .05 && b.e < .15) { b.i = b.ti; b.vi = b.z = b.vz = b.e = 0; return pinta(); }
    pinta(); b.raf = requestAnimationFrame(paso); };
  const anda = () => { if (!b.raf) { b.t = performance.now(); b.raf = requestAnimationFrame(paso); } };
  b.para = () => { cancelAnimationFrame(b.raf); b.raf = 0; clearTimeout(b.d?.h); b.d = null; };
  /* Llevarla a un apartado. La primera vez, o con «Reducir movimiento», sin viaje */
  b.lleva = (k, alza) => { if (b.i < 0 || calma()) { b.i = b.ti = k; b.vi = b.z = b.tz = b.vz = b.e = 0; return pinta(); } if (b.ti !== k && alza) b.tz = Math.max(b.tz, .6); b.ti = k; anda(); };
  b.coge = () => { const d = b.d; if (!d || d.coge) return; clearTimeout(d.h); d.coge = true; b.tz = 1; try { b.el.setPointerCapture(d.id); } catch { /* ya lo soltó */ } anda(); };
  b.donde = () => Math.max(0, Math.min(b.n - 1, Math.round(bajoElDedo())));
  return b;
}

const Uno = ({ i, n, c }) => html`<${Ico} n=${i} t=${24}/><span>${n}</span>${c > 0 && html`<i>${c > 99 ? '99+' : c}</i>`}`;

export function Barra({ M, en, go, encoge }) {
  const el = useRef(), m = useRef(), k = Math.max(0, M.findIndex(x => x[0] === en)); m.current ??= motor(); const b = m.current;
  useLayoutEffect(() => { b.el = el.current; return () => { b.para(); b.el = null; b.i = -1; }; }, []);
  useLayoutEffect(() => { b.n = M.length; if (!b.d) b.lleva(k, true); }, [k, M.length]);
  const suelta = e => { const d = b.d; if (!d || d.id !== e.pointerId) return; clearTimeout(d.h); if (!d.coge) { b.d = null; return; }
    d.x = e.clientX; const c = b.donde(), movio = d.movio; b.d = null; b.traga = true; b.lleva(c); if (calma()) b.para(); if (c !== k || !movio) go(M[c][0])(e); };
  const deja = e => { const d = b.d; if (!d || d.id !== e.pointerId) return; clearTimeout(d.h); b.d = null; if (d.coge) { b.traga = true; b.lleva(k); b.tz = 0; } };
  return html`<nav class="nav" ref=${el} aria-label="Apartados" style=${`--n:${M.length}`}
    onPointerDown=${e => { b.traga = false; if (e.button || b.d) return; const d = b.d = { id: e.pointerId, x: e.clientX, x0: e.clientX, tacto: e.pointerType !== 'mouse' }; d.h = setTimeout(() => { encoge(false); b.coge(); }, 120); }}
    onPointerMove=${e => { const d = b.d; if (!d || d.id !== e.pointerId) return; d.x = e.clientX; const x = Math.abs(d.x - d.x0); if (x > 10) d.movio = true; if (!d.coge && x > 7) { encoge(false); b.coge(); } }}
    onPointerUp=${suelta} onPointerCancel=${deja}
    onContextMenu=${e => { if (b.d?.tacto || b.traga) e.preventDefault(); }} onDragStart=${e => e.preventDefault()}
    onClickCapture=${e => { if (b.traga) { b.traga = false; e.preventDefault(); e.stopPropagation(); } }}>
    <div class="nav-d"><div class="nav-f">${M.map(([q, i, n, c], j) => html`<a key=${q} href=${'/#' + q} class=${j === k ? 'on' : ''} aria-current=${j === k ? 'page' : undefined} draggable=${false} onClick=${go(q)}><${Uno} i=${i} n=${n} c=${c}/></a>`)}</div><div class="nav-l" aria-hidden="true"/><div class="nav-v" aria-hidden="true"><div class="nav-f">${M.map(([q, i, n, c]) => html`<a key=${q}><${Uno} i=${i} n=${n} c=${c}/></a>`)}</div></div></div></nav>`;
}
