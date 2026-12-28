// Calculadora: arriba en el modo tableta y para añadir a la cuenta algo que no está en las tarifas (Andrés, 28/12/2026).
// Hace las cuentas como la del móvil: primero × y ÷; «10 + 40 %» son 14. Lo que da se puede sumar a la cuenta con un nombre.
import { html, hoja, cierra, eur, Ico, useState, useEffect } from './nucleo.js';

const lim = v => Math.round(v * 1e8) / 1e8;
const num = s => parseFloat(s.replace(',', '.')) || 0;
export const fmtN = v => (isFinite(v) ? lim(v).toLocaleString('es-ES', { maximumFractionDigits: 4, useGrouping: 'always' }) : 'No se puede');
const pinta = s => { const [a, b] = s.split(','); return Number(a || 0).toLocaleString('es-ES', { useGrouping: 'always' }) + (b == null ? '' : ',' + b); };
/* t: números y signos ya puestos, alternados; e: el número que se está escribiendo; h: la operación que se acaba de resolver */
export const VACIA = { t: [], e: '', h: '' };
const esOp = x => typeof x === 'string';
export const vale = L => { const S = []; let i = 0; for (const x of L) { if (!i++) { S.push(x.v); continue; } if (esOp(x)) { S.op = x; continue; } if (S.op === '×') S.push(S.pop() * x.v); else if (S.op === '÷') S.push(S.pop() / x.v); else S.push(S.op === '−' ? -x.v : x.v); } return lim(S.reduce((a, b) => a + b, 0)); };
const cerrada = ({ t, e }) => (e ? [...t, { v: num(e), s: pinta(e) }] : t);
const limpia = L => (esOp(L.at(-1)) ? L.slice(0, -1) : L);
export const res = c => { const L = limpia(cerrada(c)); return L.length ? vale(L) : 0; };
const escrita = L => L.map(x => (esOp(x) ? ` ${x} ` : x.s)).join('');

/* Una tecla: cifras, «,», + − × ÷, %, =, borrar, C, iva y siniva */
export function tecla(c, k) {
  const { t, e } = c, ult = t.at(-1), suelto = ult && !esOp(ult);
  if (/^\d$|^,$|^00$/.test(k)) {
    const b = suelto ? { t: [], e: '', h: '' } : { ...c, h: '' };
    if (k === ',') return b.e.includes(',') ? b : { ...b, e: (b.e || '0') + ',' };
    if (b.e.replace(',', '').length >= 10) return b;
    return { ...b, e: b.e === '0' ? k.replace('00', '0') : (b.e || '') + (b.e ? k : k.replace('00', '0')) };
  }
  if (k === 'C') return VACIA;
  if (k === 'borra') {
    if (e) return { ...c, e: e.slice(0, -1) };
    if (!t.length) return VACIA;
    const r = t.slice(0, -1), p = r.at(-1);
    return esOp(ult) && p && /^[\d.,]+$/.test(p.s) ? { t: r.slice(0, -1), e: p.s.replaceAll('.', ''), h: '' } : { t: r, e: '', h: '' };
  }
  const L = cerrada(c);
  if (!L.length || !isFinite(res(c))) return VACIA;
  if ('+−×÷'.includes(k)) return { t: [...limpia(L), k], e: '', h: '' };
  if (k === '%') {
    if (esOp(L.at(-1))) return c;
    const a = L.slice(0, -1), n = L.at(-1), v = /^[+−]$/.test(a.at(-1)) ? vale(a.slice(0, -1)) * n.v / 100 : n.v / 100;
    return n.s.includes('%') ? c : { t: [...a, { v, s: n.s + ' %' }], e: '', h: '' };
  }
  const T = limpia(L), v = vale(T), una = T.length === 1 && !T[0].s.includes('%');
  if (k === '=') return una ? { ...c, t: T, e: '' } : { t: [{ v, s: fmtN(v) }], e: '', h: escrita(T) + ' =' };
  const w = lim(k === 'iva' ? v * 1.21 : v / 1.21), q = una ? T[0].s : T.some(x => /^[+−]$/.test(x)) ? `(${escrita(T)})` : escrita(T);
  return { t: [{ v: w, s: fmtN(w) }], e: '', h: `${q} ${k === 'iva' ? 'más' : 'menos'} IVA =` };
}
const TECLAS = [['C', 'Borrar todo', 'g'], ['borra', 'Borrar la última', 'g'], ['%', 'Por ciento', 'g'], ['÷', 'Entre', 'o'], '7', '8', '9', ['×', 'Por', 'o'], '4', '5', '6', ['−', 'Menos', 'o'], '1', '2', '3', ['+', 'Más', 'o'], '00', '0', ',', ['=', 'Igual', 'i']].map(x => (Array.isArray(x) ? x : [x]));
const DEL_TECLADO = { '.': ',', '*': '×', x: '×', X: '×', '/': '÷', '-': '−', Enter: '=', Backspace: 'borra', Delete: 'C', c: 'C' };

/* Se queda como estaba al cerrarla, por si hay que mirar un precio a medias (cinco minutos) */
let queda = VACIA, cuando = 0;
export const olvida = () => { queda = VACIA; };
/* `suma(precio, nombre, operación)` lo pone en la cuenta. Con `linea` se cambia una que ya está puesta */
export const calculadora = ({ suma, linea, t = 'Calculadora' }) => {
  const ini = linea ? { t: [{ v: linea.v, s: fmtN(linea.v) }], e: '', h: '' } : Date.now() - cuando < 3e5 ? queda : VACIA;
  hoja(t, () => {
    const [c, sc] = useState(ini), [q, sq] = useState(linea?.q || ''), v = res(c), p = Math.round((v + 1e-9) * 100) / 100, L = cerrada(c), vale1 = isFinite(v) && p > 0;
    const da = k => sc(a => { const b = tecla(a, k); if (!linea) { queda = b; cuando = Date.now(); } return b; });
    useEffect(() => {
      const f = a => { if (a.target.closest?.('input,textarea') || a.ctrlKey || a.metaKey || a.altKey) return; const k = DEL_TECLADO[a.key] || a.key; if (/^(\d|[,+−×÷%=C]|borra)$/.test(k) || k === '+') { a.preventDefault(); a.stopPropagation(); da(k); } };
      addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true);
    }, []);
    const pon = a => { a?.preventDefault(); if (!vale1) return; const op = L.length > 1 ? escrita(limpia(L)) : c.h.replace(/ =$/, ''); if (!linea) olvida(); suma(p, q.trim(), /%/.test(op) ? '' : op); };
    const arriba = c.h || (L.length > 1 ? escrita(L) : ''), abajo = !isFinite(v) ? 'No se puede' : c.e && !c.t.length ? pinta(c.e) : fmtN(v);
    return html`<div class="calc"><div class="calc-i"><div class="calc-v" aria-live="polite"><small>${arriba}</small><b style=${abajo.length > 9 ? `font-size:${Math.max(26, Math.round(500 / abajo.length))}px` : ''}>${abajo}</b></div>
      <div class="calc-iva"><button class="bt" disabled=${!vale1} onClick=${() => da('iva')}>Sumar IVA 21 %</button><button class="bt" disabled=${!vale1} onClick=${() => da('siniva')}>Quitar IVA 21 %</button></div>
      <form class="calc-s" onSubmit=${pon}><label class="campo"><span>Qué es</span><input id="calc-q" autocomplete="off" enterkeyhint="done" placeholder="Sin nombre sale «Varios»" value=${q} onInput=${a => sq(a.target.value)}/></label><button class="bt f g t" disabled=${!vale1}>${linea ? `Guardar${vale1 ? ', ' + eur(p) : ''}` : vale1 ? `Sumar ${eur(p)} a la cuenta` : 'Sumar a la cuenta'}</button></form></div>
      <div class="calc-t">${TECLAS.map(([k, n, y]) => html`<button type="button" key=${k} class=${y || ''} aria-label=${n || k} onClick=${() => { da(k); try { navigator.vibrate?.(8); } catch { /* nada */ } }}>${k === 'borra' ? html`<${Ico} n="borra" t=${26}/>` : k}</button>`)}</div></div>`;
  }, 'calcu');
};
