// El tejado del logotipo, dibujado: contorno a pincel y el verde debajo, como una mancha que no casa del todo con la línea.
// Es blando: se puede doblar (las alas) y se puede ir dibujando poco a poco. Medidas del logotipo: 335 × 256.
import { lerp, c01, seg, suave, curva, reparte, pincel, apunta, L } from './trazo.js';
const A0 = [[1, 165], [168, 0], [212, 44], [1, 255]], B0 = [[218, 54], [334, 166], [334, 255], [175, 97]];
const centro = P => { let a = 0, x = 0, y = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }); return [x / 3 / a, y / 3 / a]; };
const CA = centro(A0), CB = centro(B0), resta = (P, c) => P.map(p => [p[0] - c[0], p[1] - c[1]]);
/* La mancha: cortada a tijera, con los lados un poco vencidos. El contorno: abierto, no acaba donde empezó */
const corta = (P, c) => resta(P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = [q[1] - p[1], p[0] - q[0]], h = Math.hypot(...n), v = [3.5, -4, 3, -3.5][i]; return Array.from({ length: 10 }, (_, j) => { const k = j / 10, w = v * Math.sin(Math.PI * k) / h; return [lerp(p[0], q[0], k) + n[0] * w, lerp(p[1], q[1], k) + n[1] * w]; }); }), c);
const MANCHA = { a: corta(A0, CA), b: corta(B0, CB) }, PLANA = { a: resta(A0, CA), b: resta(B0, CB) };
const LINEA = { a: resta(reparte(curva('5,262 -1,214 3,163! 82,82 169,-3! 190,17 214,45! 118,143 12,244'), 190), CA), b: resta(reparte(curva('222,50 274,104 336,165! 334,208 335,257! 258,182 173,98! 192,78 208,64'), 160), CB) };
const grupo = (oa, ob, ra = 0, rb = 0, e = {}) => (x, y, s = 1, r = 0) => { const c = Math.cos(r) * s, n = Math.sin(r) * s, p = (o, g) => ({ x: x + o[0] * c - o[1] * n, y: y + o[0] * n + o[1] * c, r: r + g, s }); return { a: { ...p(oa, ra), ...e.a }, b: { ...p(ob, rb), ...e.b } }; };
export const tejado = grupo([CA[0] - 167.5, CA[1] - 128], [CB[0] - 167.5, CB[1] - 128]);
export const mezcla = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), r: lerp(p.r, q.r, k), s: lerp(p.s, q.s, k), d: lerp(p.d || 0, q.d || 0, k) });
/* Con alas: cada lado gira por la punta del tejado y se dobla (d) como una pluma */
const J = [190, 40];
export const alas = (f, g, da = 0, db = 0) => { const j = [J[0] - 167.5, J[1] - 128], gira = (c, r) => { const x = c[0] - J[0], y = c[1] - J[1], n = Math.sin(r), o = Math.cos(r); return [j[0] + x * o - y * n, j[1] + x * n + y * o]; }; return grupo(gira(CA, f), gira(CB, -g), f, -g, { a: { d: da }, b: { d: db } }); };
const EJE = { a: [-Math.SQRT1_2, Math.SQRT1_2, J[0] - CA[0], J[1] - CA[1], 240], b: [Math.SQRT1_2, Math.SQRT1_2, J[0] - CB[0], J[1] - CB[1], 200] };
const lleva = (P, k, p) => { const [ux, uy, jx, jy, l] = EJE[k], c = Math.cos(p.r) * p.s, n = Math.sin(p.r) * p.s, d = p.d || 0, g = k === 'a' ? 1 : -1; return P.map(([a, b]) => { if (d) { const u = Math.max(0, ((a - jx) * ux + (b - jy) * uy) / l), w = d * u * u * l * g; a += -uy * w; b += ux * w; } return [p.x + a * c - b * n, p.y + a * n + b * c]; }); };
/* Un tono apenas movido, como de papel teñido */
let G; const grano = x => { if (!G) { G = document.createElement('canvas'); G.width = G.height = 256; const g = G.getContext('2d'); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 300; i++) { const X = r() * 256, Y = r() * 256, R = 10 + r() * 34, k = r() > .5 ? '255,255,255' : '70,60,40'; for (const a of [0, -256, 256]) for (const b of [0, -256, 256]) { const q = g.createRadialGradient(X + a, Y + b, 0, X + a, Y + b, R); q.addColorStop(0, `rgba(${k},${k[0] === '2' ? .05 : .018})`); q.addColorStop(1, `rgba(${k},0)`); g.fillStyle = q; g.fillRect(X + a - R, Y + b - R, 2 * R, 2 * R); } } } return x.createPattern(G, 'repeat'); };
export function mancha(x, P, c, m = 1, liso = 0) { if (m <= 0 || apunta(x, { q: 'm', P, c, liso })) return; x.save(); if (m < 1) { let a = 1e9, b = -1e9; for (const p of P) { const v = p[0] + p[1] * .35; a = Math.min(a, v); b = Math.max(b, v); } const q = lerp(a, b, m); x.beginPath(); x.moveTo(-999, -999); x.lineTo(q + 350, -999); for (let i = 0; i <= 24; i++) { const y = -999 + i * 90; x.lineTo(q - y * .35 + 4 * Math.sin(i * 5.1), y); } x.lineTo(-999, 1200); x.closePath(); x.clip(); } x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fillStyle = c; x.fill(); if (!liso) { x.fillStyle = grano(x); x.fill(); } x.restore(); }
export const papel = (x, P, c = '#fff', m = 1) => mancha(x, P, c, m, 1);
export const punto = (x, a, b, r, c) => { if (apunta(x, { q: 'p', a, b, r, c })) return; x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = c; x.fill(); };
/* o: { c: tinta, fr, z }. b: cuánto contorno hay dibujado; m: cuánta mancha; limpio: de dibujo (0) a logotipo de verdad (1) */
export function pieza(x, k, p, pal, o, { b = 1, m = 1, limpio = 0 } = {}) {
  const f = (1 - limpio) * Math.min(1, p.s / .4); const M = lleva(limpio > .98 ? PLANA[k] : MANCHA[k], k, p).map(q => [q[0] - 5 * f, q[1] + 5 * f]);
  mancha(x, M, limpio ? mixto(pal[k], pal[k === 'a' ? 'la' : 'lb'], limpio) : pal[k], m); if (limpio < 1 && b > 0) { x.save(); x.globalAlpha *= 1 - c01(limpio * 1.6); pincel(x, lleva(LINEA[k], k, p), { ...o, b }); x.restore(); }
}
export const pon = (x, g, pal, o, e, orden = 'ba') => { for (const k of orden) pieza(x, k, g[k], pal, o, e); };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mixto = (a, b, k) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], k)))})`; };
/* El tejado pequeño: una sola línea y el desván pintado */
const TL = L('-88,46 -44,4 0,-42! 44,2 90,45'), TM = [[-62, 34], [-2, -32], [30, 0], [64, 36], [0, 33]];
export const techo = (x, cx, cy, s, pal, o, b = 1, m = 1) => { const w = P => P.map(q => [cx + q[0] * s, cy + q[1] * s]); mancha(x, w(TM).map(q => [q[0] - 2, q[1] + 3]), pal.m, m); pincel(x, w(TL), { ...o, b }); };
/* La espera: el tejado se dibuja, se pinta y se borra, una y otra vez */
export const espera = (x, t, pal, o) => { const c = (t % 1.7) / 1.7, A = x.globalAlpha; x.globalAlpha = A * (1 - seg(c, .68, .92)); mancha(x, TM.map(q => [q[0] - 2, q[1] + 3]), pal.m, c01((c - .2) / .3)); x.globalAlpha = A; pincel(x, TL, { ...o, a: suave(seg(c, .64, .98)), b: suave(seg(c, 0, .4)) }); };
