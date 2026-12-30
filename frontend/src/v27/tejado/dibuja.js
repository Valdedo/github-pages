// Un dibujo del álbum que se dibuja solo: primero la línea, detrás el papel y la mancha, y al acabar, su gracia (vida).
import { GRABA, pincel, largo, seg, c01, suave, acel, lerp } from './trazo.js';
import { mancha, punto } from './piezas.js';
import { PALETA } from './escenas.js';
import { DIBUJO, dibuja } from './album.js';
const HECHOS = new Map();
const prepara = k => { let D = HECHOS.get(k); if (!D) HECHOS.set(k, D = apuntado(x => dibuja(x, k))); return D; };
/* Pasa un dibujo (una función que pinta en x) a una lista de trazos con su momento */
export function apuntado(hace) {
  let D; const x = document.createElement('canvas').getContext('2d'); GRABA.ops = []; GRABA.vida = null; try { hace(x); } finally { D = { ops: GRABA.ops }; GRABA.ops = null; GRABA.vida = null; }
  const W = D.ops.filter(o => o.q === 'w'); let tot = 0; for (const o of W) { o.l = Math.max(14, largo(o.P) * Math.hypot(o.M[0], o.M[1])); tot += o.l; }
  D.t = Math.max(1, Math.min(1.9, .7 + tot / 2600)); let ya = 0; for (const o of W) { o.t0 = ya / tot * D.t * .9; ya += o.l; o.t1 = Math.min(D.t, Math.max(o.t0 + .16, ya / tot * D.t * .9 + .06)); }
  /* papel, mancha y puntos van con la primera línea que viene detrás */
  let s = null; for (let i = D.ops.length - 1; i >= 0; i--) { const o = D.ops[i]; if (o.q === 'w') s = o; else { const a = s ? s.t0 : D.t * .8, d = s ? s.t1 - s.t0 : .2; o.t0 = a + d * (o.q === 'p' ? .9 : o.liso ? .35 : .5); o.t1 = o.t0 + (o.q === 'p' ? .1 : Math.max(.22, d * .5)); } }
  return D;
}
export const tarda = k => prepara(k).t;
/* t: segundos desde que empieza; borra: 0–1, cuánto se ha borrado; tono: cambia los colores (modo oscuro) */
export const dibujada = (x, k, t, o) => repite(x, prepara(k), t, o);
export function repite(x, D, t, { borra = 0, tono, fr = 0, sin } = {}) {
  const v = Math.max(0, t - D.t), c = q => tono?.[q] || q, A = x.globalAlpha;
  D.ops.forEach((o, i) => {
    const n = c01((t - o.t0) / (o.t1 - o.t0)); if (n <= 0 || sin && i === 0) return; const f = borra ? c01(borra * 1.5 - .5 * i / D.ops.length) : 0; if (f >= 1) return; x.save();
    if (o.v && v > 0) { const [dx = 0, dy = 0, r = 0, s = 1, sy = s] = o.v.f(v), m = o.v.M, d = m[0] * m[3] - m[1] * m[2]; x.transform(...m); x.translate(o.v.cx + dx, o.v.cy + dy); x.rotate(r); x.scale(s, sy); x.translate(-o.v.cx, -o.v.cy); x.transform(m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d); }
    x.transform(...o.M);
    if (o.q === 'w') pincel(x, o.P, { z: o.z, c: c(o.c), punta: o.punta, fr, b: suave(n), a: acel(f) }); else { x.globalAlpha = A * (1 - f); if (o.q === 'm') mancha(x, o.P, c(o.c), suave(n), o.liso); else punto(x, o.a, o.b, o.r * n, c(o.c)); }
    x.restore();
  });
}
/* La pegatina entera: borde blanco, fondo y el dibujo haciéndose encima. caja: el hueco de su familia */
export function pegatina(x, k, t, caja, fondo, fr) {
  const P = new Path2D(caja), e = suave(seg(t, 0, .3)); x.save(); x.translate(130, 130); x.scale(lerp(.86, 1, e), lerp(.86, 1, e)); x.translate(-130, -130); x.globalAlpha *= e; x.lineJoin = 'round';
  x.save(); x.shadowColor = 'rgba(18,58,38,.28)'; x.shadowBlur = 14; x.shadowOffsetY = 7; x.fillStyle = '#fff'; x.fill(P); x.restore(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(P);
  x.translate(130, 130); x.scale(.915, .915); x.translate(-130, -130); x.clip(P); x.fillStyle = fondo; x.fillRect(0, 0, 260, 260); dibujada(x, k, t - .2, { fr }); x.restore();
}
export { DIBUJO };
/* De noche: la tinta clara, el papel gris y el verde de noche. Los demás colores valen igual */
const CLARO = PALETA(false);
export const tono = p => ({ [CLARO.tinta]: p.tinta, '#fff': p.papel, [CLARO.m]: p.m, [CLARO.a]: p.a, [CLARO.b]: p.b });
