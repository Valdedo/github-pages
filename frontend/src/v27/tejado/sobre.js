// El sobre de las pegatinas, a pincel: papel con la solapa verde. Al abrirlo, la solapa se dobla hacia arriba y la goma del revés resulta ser el tejado.
// Medidas: el sobre va de −78 a 78 y de −50 a 50, con el centro en 0, 0.
import { L, curva, reparte, mueve, pincel, seg, lerp, c01, suave, frena, acel, medio, pasate, muelle } from './trazo.js';
import { mancha, papel, techo } from './piezas.js';
const CUERPO = L('-78,-49! 78,-50! 79,50! -78,51! -79,-45'), PLIEGUES = [L('-76,49 -52,32 -30,17'), L('77,48 53,31 31,17')], BOCA = L('-78,-49! -9,5 0,9 9,5 78,-50!'), TRASERA = L('-76,-49 0,-50 76,-50'), REDONDEL = L('o0,0,21,-80,352'), DISCO = curva('o0,0,21,0,360');
const HOJA = [[-78, -49], [78, -50], [79, 50], [-78, 51]], BOLSILLO = [...curva('-78,-49! -9,5 0,9 9,5 78,-50!'), [79, 50], [-78, 51]], DENTRO = curva('-78,-49! -9,5 0,9 9,5 78,-50! -78,-49!');
/* La solapa: y, dónde está la punta; e, cuánto asoma el alero */
const borde = (y, e, d) => curva(`${-78 - e},${-49 + e * .8}! ${-d},${y - Math.sign(y + 50) * d * .75} 0,${y} ${d},${y - Math.sign(y + 50) * d * .75} ${78 + e},${-50 + e * .8}!`);
const corre = (P, a, b) => P.map(q => [q[0] + a, q[1] + b]);
/* k: 0 cerrado, 1 abierto · b, m: cuánta línea y cuánta mancha · borra: 0–1 · sale(x): lo que hay dentro, entre el fondo y el bolsillo · sello: en grande, los pliegues de abajo.
   Va cerrado con una pegatina redonda, la del tejado, que se levanta con la solapa */
export function sobre(x, p, o, { k = 0, b = 1, m = 1, borra = 0, sale, sello } = {}) {
  const A = x.globalAlpha, w = (P, d, h, z = 1) => { const f = suave(seg(b, d, h)); if (f > 0) pincel(x, P, { ...o, z: o.z * z, b: f, a: acel(borra) }); }, tinte = () => { x.globalAlpha = A * (1 - c01(borra * 1.6)); }, linea = () => { x.globalAlpha = A; };
  const c = Math.cos(Math.PI * k), abierto = c < 0, y = -50 + (abierto ? 74 : 66) * c, e = abierto ? 13 * -c : 0;
  tinte(); papel(x, HOJA, p.papel, seg(b, .2, .55));
  if (!abierto) {
    const S = borde(y, e, 9); linea(); w(CUERPO, 0, .5); if (sello) PLIEGUES.forEach(P => w(P, .74, .95, .82));
    tinte(); mancha(x, corre(S, -4, 4), p.m, m); linea(); w(reparte(S, 120), .42, .8);
    /* la pegatina que lo cierra */
    const d = seg(b, .74, .92), h = Math.max(.04, c); if (d > 0) { x.save(); x.translate(0, y + 2 * c); x.scale(pasate(d), pasate(d) * h); papel(x, DISCO, p.papel); pincel(x, REDONDEL, { ...o, z: o.z * .86 }); techo(x, 0, 2, .185, p, { ...o, z: o.z * .8 }); x.restore(); }
    return;
  }
  /* abierta: el papel de la solapa y, en el borde, la goma: los dos lados del tejado */
  const f = -c, S = borde(y, e, 5), u = [-78 - e, -49 + e * .8], v = [78 + e, -50 + e * .8];
  papel(x, S, p.papel);
  const ui = [u[0] + 15 * f, u[1] + 17 * f], vi = [v[0] - 15 * f, v[1] + 17 * f], I = [u, [2, y - 2], [12, y + 9 * f], ui], D = [[13, y + 10 * f], v, vi, [-8, y + 30 * f]];
  if (f > .25) { mancha(x, corre(D, -4, 4), p.b); mancha(x, corre(I, -4, 4), p.a); }
  linea(); w(reparte(curva(`${ui}! ${u}! 0,${y}! 13,${y + 10 * f}! ${ui}!`), 150), 0, .5); w(reparte(curva(`13,${y + 10 * f}! ${v}! ${vi}! -9,${y + 31 * f}!`), 130), .2, .8);
  tinte(); papel(x, HOJA, p.papel); mancha(x, DENTRO, p.b); linea(); w(TRASERA, .1, .5, .8); tinte(); if (sale) { x.save(); x.beginPath(); x.rect(-400, -600, 800, 644); x.clip(); sale(x); x.restore(); } papel(x, BOLSILLO, p.papel); linea(); w(CUERPO.slice(Math.round(CUERPO.length * .305), Math.round(CUERPO.length * .995)), 0, .6); w(BOCA, .1, .7); if (sello) PLIEGUES.forEach(P => w(P, .3, .8, .82));
}
/* El sobre dibujándose solo, y quieto cuando acaba */
export const seDibuja = (x, t, p, o, e) => sobre(x, p, o, { ...e, b: seg(t, 0, .8), m: suave(seg(t, .45, .9)) });

/* Abrirlo. t: segundos desde el toque. La pegatina (im) sube de dentro y, en FUERA, sigue sola en la página: ahí `peg` dice dónde está */
export const FUERA = .92;
export const peg = t => { const a = seg(t, .3, FUERA), s = lerp(.36, .56, frena(a)); return { x: 0, y: lerp(34, -92, pasate(a)), s, r: lerp(-.32, .04, frena(a)) }; };
const RAYOS = [-2.95, -2.6, -2.2, -1.85, -1.29, -.94, -.54, -.19];
export function abriendo(x, t, p, o, im) {
  const k = medio(seg(t, .04, .46)), v = seg(t, FUERA, FUERA + .42), bote = 7 * muelle(t, 2.4, 6);
  x.save(); x.translate(0, -bote + 26 * acel(v)); x.scale(1 + .012 * bote, 1 - .012 * bote);
  sobre(x, p, o, { k, borra: suave(v), sello: 1, sale: c => { if (t >= FUERA || !im?.complete || !im.naturalWidth) return; const q = peg(t); c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.scale(q.s, q.s); c.drawImage(im, -130, -130, 260, 260); c.restore(); } });
  x.restore();
  const h = t - .4, a = acel(seg(h, .14, .5)), b = frena(seg(h, 0, .26)); if (h > 0 && a < 1) for (const [i, g] of RAYOS.entries()) { const r0 = 118 + (i % 2) * 8, r1 = r0 + 26 - (i % 2) * 8, n = Array.from({ length: 9 }, (_, j) => [Math.cos(g) * lerp(r0, r1, j / 8), -36 + Math.sin(g) * lerp(r0, r1, j / 8)]); pincel(x, n, { ...o, a, b }); }
}

/* Lo que celebra alrededor de la pegatina: rayos a pincel (en las raras se quedan, dorados) y papelillos cortados a tijera. r: lo que mide la pegatina por dentro */
const COL = ['m', '#F3CB62', '#F4A862', '#C6A6E2', '#A9C9E8', '#E8A382'], TROZO = [[[-7, -4], [6, -6], [8, 4], [-5, 6]], [[-6, -7], [7, -1], [-3, 7]], [[-9, -3], [9, -5], [9, 1], [-8, 4]]];
export function celebra(x, t, p, o, rara) {
  const N = 18; for (let i = 0; i < N; i++) {
    const g = i / N * Math.PI * 2 + .09 * Math.sin(i * 7), l = i % 2 ? 24 : 40, d = .16 + (i % 3) * .03, b = frena(seg(t, d, d + .3)), a = rara ? 0 : acel(seg(t, d + .26, d + .6)); if (b <= 0 || a >= 1) continue;
    const r0 = 128 + (i % 2) * 7, P = Array.from({ length: 9 }, (_, j) => [Math.cos(g) * (r0 + l * j / 8), Math.sin(g) * (r0 + l * j / 8)]);
    if (rara) mancha(x, [[-3, 0], [3, 0], [5, 1], [-5, 1]].map(([u], j) => { const q = j < 2 ? r0 - 2 : r0 + l + 4, w = u * (j < 2 ? .7 : 1.5) - 2; return [Math.cos(g) * q - Math.sin(g) * w, Math.sin(g) * q + Math.cos(g) * w]; }), '#F3CB62', b);
    pincel(x, P, { ...o, a, b });
  }
  for (let i = 0; i < 26; i++) {
    const d = .1 + (i % 5) * .03, u = seg(t, d, d + 1.15); if (u <= 0 || u >= 1) continue; const g = i * 2.4, R = 96 + (i * 53) % 130, f = frena(u), c = COL[i % COL.length];
    x.save(); x.globalAlpha *= 1 - seg(u, .68, 1); x.translate(Math.cos(g) * R * f * 1.25, Math.sin(g) * R * f * 1.25 + 90 * u * u); x.rotate(i + 5 * f * (i % 2 ? 1 : -1)); x.scale(1.15, 1.15 * Math.cos(t * 7 + i));
    if (i % 5 === 4) pincel(x, L('-9,3 -3,-4 3,3 9,-4'), { ...o, z: 3.4 }); else mancha(x, TROZO[i % 3], c === 'm' ? p.m : c); x.restore();
  }
}
