// El arranque: el camión pasa con el tejado a cuestas, dos paredes se lo quedan, y con el nombre debajo queda el logotipo,
// que se va a su sitio en la cabecera. A veces, sorpresa; en fechas señaladas, fiesta. Mide 393 de ancho, con el 0,0 en el centro.
// Todas acaban igual (el tejado en CT, YT, S y el nombre de pie en G), para que `aSuSitio` siga desde ahí.
import { L, curva, reparte, mueve, pincel, seg, lerp, c01, suave, frena, acel, medio, pasate, muelle } from './trazo.js';
import { tejado, mezcla, alas, pon, pieza, mancha, papel, punto } from './piezas.js';
import { CAMION, carga, rayos } from './escenas.js';
import { dibujada, tono } from './dibuja.js';
import { maquina } from './album.js';
const PI = Math.PI, G = 78, S = .46, YT = G - 61 - 58.5, CT = 0, PW = 226, PH = PW * 106 / 509, FUERA = 420;
const nombre = (x, im, k = 1, ap = 0, ladea = 0, osc) => { if (k <= 0) return; x.save(); x.beginPath(); x.rect(-FUERA, -FUERA, 2 * FUERA, FUERA + G + 1); x.clip(); x.translate(0, G + PH * (1 - k)); x.transform(1 + ap * .35, 0, ladea, 1 - ap, 0, 0); x.drawImage(osc ? im.claro : im.palabra, -PW / 2, -PH, PW, PH); x.restore(); };
const LLANO = L(`-280,${G + 1} -90,${G} 60,${G + 1} 280,${G}`), RAYA = L('0,0 30,-1 60,0'), MURO = [L(`-55,${G - 85} -56,${G - 40} -54,${G}`), L(`55,${G - 86} 57,${G - 44} 55,${G}`)];

const normal = { t: 'Casa Fonso', dura: 2.5, pinta(x, t, p, im) {
  const o = { c: p.tinta, fr: p.fr }, m = 1.1, T = 1.08, u = t - T, cx = 300 * u + (u > 0 ? 330 : 130) * u * u * u, X = cx - 92 * m, C = carga(X, G, m, S), bot = 1.2 * Math.sin(t * 21) * (u < .1 ? 1 : .6);
  pincel(x, LLANO, { ...o, z: 5, b: suave(seg(t, 0, .55)), a: suave(seg(t, 1.72, 2.15)) });
  MURO.forEach((w, i) => { const b = pasate(seg(t, i ? .9 : .74, i ? 1.1 : 1.0)), a = acel(seg(t, 1.5 + i * .05, 1.72 + i * .05)); if (b > 0) pincel(x, w, { ...o, z: 5.2, a: Math.max(a, 1 - Math.min(1, b)), b: 1 }); });
  const cede = 5 * Math.sin(PI * seg(t, 1.62, 1.9)), k = suave(seg(u, 0, .12)), R = tejado(u < 0 ? C[0] : CT + 9 * muelle(u, 1.7, 5), (u < 0 ? C[1] - bot : lerp(C[1], YT, k)) + cede - 3 * muelle(t - 1.9, 2.4, 8), S, u < 0 ? 0 : -.05 * muelle(u, 1.7, 5)); R.a.d = u < 0 ? .015 * Math.sin(t * 21) : .16 * muelle(u, 1.9, 5); R.b.d = u < 0 ? .015 * Math.sin(t * 21 + 1) : -.12 * muelle(u, 1.9, 5);
  pon(x, R, p, { ...o, z: 5.2 });
  if (X < 330) { pincel(x, mueve(CAMION, X, G - bot, m), { ...o, z: 5.4 }); const v = 1 - suave(seg(u, .2, .45)); if (v > 0) for (const [y, l, d] of [[-66, 54, 18], [-42, 78, 40], [-20, 46, 14]]) pincel(x, mueve(RAYA, X - d - l, G + y, l / 60), { ...o, z: 3.6, a: 1 - v }); }
  nombre(x, im, pasate(seg(t, 1.74, 2.08)), 0, 0, p.osc);
} };

/* El viento se lleva el tejado, que echa a volar como una gaviota, y vuelve */
const V1 = L('-250,-70 -120,-78 0,-58 86,-78 92,-112 62,-118 54,-92 78,-80'), V2 = L('-250,-18 -140,-10 -20,-26 110,-14 160,-34 146,-60 124,-46 136,-28'), V3 = L('-250,-128 -150,-136 -60,-122 10,-140 8,-166 -14,-162 -10,-146');
const RUTA = reparte(curva(`0,${YT} 40,${YT - 60} 88,-190 80,-282 0,-310 -84,-262 -96,-176 -58,-112 10,-128 40,-190 8,-222 0,${YT - 46}`), 600), AVE = L('-33,10 -18,2 -6,-8 6,-15 17,-14 22,-7! 35,-2! 22,2! 17,10 4,15 -12,15 -31,10');
const viento = { t: 'El tejado echa a volar', dura: 5.1, pinta(x, t, p, im) {
  const o = { c: p.tinta, fr: p.fr }, oz = { ...o, z: 5.2 }, raf = (P, a, b, z) => pincel(x, P, { ...o, z, b: suave(seg(t, a, a + .55)), a: acel(seg(t, a + .28, b)) });
  raf(V1, .35, 1.3, 5); raf(V2, .55, 1.45, 4.4); raf(V3, .75, 1.6, 4.4);
  const vi = suave(seg(t, .4, .8)) * (1 - suave(seg(t, 1.3, 1.6))), T1 = 1.05, T2 = 3.75, h = t - T2, ap = .1 * muelle(h, 2.4, 8) + .1 * muelle(t - 4.42, 2.6, 8);
  nombre(x, im, 1, Math.max(-.05, ap), -.16 * vi + .02 * vi * Math.sin(t * 40), p.osc);
  if (t < T1) { const k = acel(seg(t, .6, T1)); return pon(x, alas(.5 * k, 0, .22 * vi * (1 - k) * (1 + .4 * Math.sin(t * 30)) - .3 * k, -.1 * vi * (1 - k))(CT + 6 * k, YT - 14 * k, S), p, oz); }
  if (h < 0) {
    const n = seg(t, T1, T2), u = n < .1 ? n * n * 5.5 : lerp(.055, 1, suave((n - .1) / .9) * .75 + (n - .1) / .9 * .25), i = Math.min(599, Math.round(u * 599)), c = RUTA[i], q = RUTA[Math.min(599, i + 12)], w = RUTA[Math.max(0, i - 12)], dx = (q[0] - w[0]) / 24, plan = suave(seg(n, .34, .4)) * (1 - suave(seg(n, .56, .64))), fin = suave(seg(n, .9, 1)), fase = (t - T1) * 15.5 + .3;
    /* aletea: la punta va siempre un poco por detrás del ala */
    const f = lerp(.6 + .62 * Math.sin(fase), .92 + .05 * Math.sin(t * 9), plan), d = lerp(-.42 * Math.cos(fase - .5), -.2, plan) * (1 - fin), s = lerp(S, S * .84, Math.sin(PI * c01(n * 1.1))), px = c[0], py = c[1] + 8 * Math.sin(fase + 2.6) * (1 - plan) * (1 - fin), gi = c01(Math.abs(dx)) * .26 * Math.sign(dx) * (1 - fin);
    const V = alas(lerp(f, .1, fin), lerp(f, 0, fin), d, d)(px, py, s, gi), I = alas(.5, 0, -.3, 0)(CT + 6, YT - 14, S), F = tejado(CT + 9, YT + 5, S, .13), k0 = suave(seg(t, T1, T1 + .32)), k1 = suave(seg(t, T2 - .42, T2)), R = { a: mezcla(mezcla(I.a, V.a, k0), F.a, k1), b: mezcla(mezcla(I.b, V.b, k0), F.b, k1) };
    pon(x, R, p, oz); const e = pasate(seg(n, .07, .16)) * (1 - suave(seg(n, .74, .83))); if (e > .2) { x.save(); x.translate(px, py); x.rotate(gi); x.translate(22.5 * s, -66 * s); x.scale((dx < 0 ? -1 : 1) * e, e); x.beginPath(); AVE.forEach((g, j) => (j ? x.lineTo(...g) : x.moveTo(...g))); x.closePath(); x.fillStyle = p.papel; x.fill(); pincel(x, AVE, { ...o, z: 4.8, punta: 0 }); x.beginPath(); x.arc(15, -7, 2.1, 0, 7); x.fillStyle = p.tinta; x.fill(); x.restore(); } return;
  }
  const e = suave(seg(t, 4.12, 4.42)), R = tejado(CT + lerp(9, 0, e), YT + lerp(5, 0, e) - 13 * Math.sin(PI * seg(t, 4.12, 4.42)) + ap * PH, S, lerp(.13 + .1 * muelle(h, 2, 6), 0, e)), bl = .14 * muelle(h, 2.2, 7) + .12 * muelle(t - 4.42, 2.4, 8); R.a.d = bl; R.b.d = bl; pon(x, R, p, oz);
} };


/* ── Las sorpresas ── */
const RAY6 = [-2.95, -2.5, -2.05, -1.1, -.62, -.18], CAJ = L('-15,-14! 15,-15! 15,14! -15,15! -15,-12'), CIN = L('0,-14 1,-3');
const caja = (x, cx, cy, r, p, o, v, s = 1, b = 1) => { x.save(); x.translate(cx, cy); x.rotate(r); x.scale(s, s); const Q = [[-15, -14], [15, -15], [15, 14], [-15, 15]]; papel(x, Q, p.papel, b); if (v) mancha(x, Q.map(q => [q[0] - 3, q[1] + 3]), p.m, b); pincel(x, CAJ, { ...o, z: 4.8, b }); pincel(x, CIN, { ...o, z: 4.2, b }); x.restore(); };
const dice = (x, txt, cx, cy, k, p, t = 22) => { if (k <= 0) return; x.save(); x.globalAlpha *= Math.min(1, k * 2); x.translate(cx, cy); x.scale(.7 + .3 * pasate(c01(k)), .7 + .3 * pasate(c01(k))); x.rotate(-.07); x.fillStyle = p.tinta; x.font = `800 ${t}px Figtree, sans-serif`; x.textAlign = 'center'; x.fillText(txt, 0, 0); x.restore(); };
/* Las paredes brotan en t0, y en t1 se van y sale el nombre */
const muros = (x, t, t0, t1, o) => MURO.forEach((w, i) => { const b = pasate(seg(t, t0 + i * .1, t0 + .26 + i * .1)), a = acel(seg(t, t1 + i * .05, t1 + .22 + i * .05)); if (b > 0) pincel(x, w, { ...o, z: 5.2, a: Math.max(a, 1 - Math.min(1, b)), b: 1 }); });
/* Se cae la carga; y las cajas, solas, se ponen en su sitio */
const CARGA = [[-18, -14, -128, .5], [14, -14, -88, -.35], [-18, -44, -48, .9], [14, -44, 6, -.6]];
const carga_ = { t: 'Se cae la carga', dura: 3.5, pinta(x, t, p, im) {
  const o = { c: p.tinta, fr: p.fr }, m = 1.05, X = lerp(-520, -58, frena(seg(t, 0, .95))) + 4 * muelle(t - .8, 2.6, 5) + 560 * acel(seg(t, 1.75, 2.5)), cab = .045 * muelle(t - .82, 1.8, 5);
  pincel(x, LLANO, { ...o, z: 5, b: suave(seg(t, 0, .5)), a: suave(seg(t, 2.85, 3.25)) });
  CARGA.forEach(([dx, dy, sx, r], i) => {
    const c0 = .9 + (3 - i) * .09, k = seg(t, c0, c0 + .46), en = [X + 84 * m + dx * 1.9 + 9, G - 40 * m + dy * 1.12 - 12], q = suave(seg(t, 2.02 + i * .07, 2.4 + i * .07)), fin = [i % 2 ? 54 : -54, G - 16 - (i > 1 ? 32 : 0)];
    const bo = Math.abs(muelle(t - c0 - .46, 1.6, 7)) * 26, suelo = [sx, G - 16 - bo], a = k < 1 ? [lerp(en[0], suelo[0], k), lerp(en[1], G - 16, k * k) - 34 * Math.sin(PI * k), r * 2.2 * k] : [suelo[0], suelo[1], r * (2.2 - 1.2 * seg(t, c0 + .46, c0 + .8))];
    if (t < c0) { a[0] = en[0]; a[1] = en[1]; a[2] = 0; } const g = seg(t, 2.85, 3.1); caja(x, lerp(a[0], fin[0], q), lerp(a[1], fin[1], q) - 26 * Math.sin(PI * q), lerp(a[2], 0, q), p, o, i % 3 === 0, 1.04, 1 - g);
  });
  if (X < 330) { x.save(); x.translate(X + 150, G); x.rotate(cab); x.translate(-X - 150, -G); pincel(x, mueve(CAMION, X, G, m), { ...o, z: 5.4 }); x.restore(); }
  dice(x, '¡Uy!', 96, -44, pasate(seg(t, 1.28, 1.42)) * (1 - seg(t, 1.8, 1.95)), p, 27);
  const b = suave(seg(t, 2.45, 2.75)); pon(x, tejado(CT, YT + 3 * muelle(t - 3.2, 2.4, 8), S), p, { ...o, z: 5.2 }, { b, m: suave(seg(t, 2.58, 2.9)) }); nombre(x, im, pasate(seg(t, 2.95, 3.3)), 0, 0, p.osc);
} };
/* La grúa coge el tejado como si nada */
const codo = (a, b, l1, l2) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(l1 + l2 - .5, Math.hypot(dx, dy)), g = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))); return [a[0] + l1 * Math.cos(g), a[1] + l1 * Math.sin(g)]; }, recta = (a, b, n = 30) => Array.from({ length: n }, (_, i) => [lerp(a[0], b[0], i / (n - 1)), lerp(a[1], b[1], i / (n - 1))]);
const grua = { t: 'La grúa', dura: 2.95, pinta(x, t, p, im) {
  const o = { c: p.tinta, fr: p.fr }, T = 1.62, h = t - T, k = suave(seg(t, .15, 1.15)), b = suave(seg(t, 1.05, T)), v = acel(seg(t, 1.85, 2.5)), y0 = YT - 90 * S;
  pincel(x, LLANO, { ...o, z: 5, b: suave(seg(t, 0, .5)), a: suave(seg(t, 2.35, 2.75)) }); muros(x, t, .75, 2.2, o);
  const T1 = [lerp(330, 8, k) + 330 * v, lerp(-330, y0 - 96, k) + 58 * b - 120 * v], bal = h < 0 ? -.32 * Math.cos(k * PI * 1.35) * (1 - b) * (k > 0 ? 1 : 0) + .05 * muelle(t - 1.1, 1.3, 3) : 0, cu = 38, G1 = [T1[0] + cu * Math.sin(-bal), T1[1] + cu * Math.cos(bal)];
  const s = Math.sin(bal), c = Math.cos(bal), dx = 22.5 * S, dy = -88 * S, R = h < 0 ? tejado(G1[0] - (dx * c - dy * s), G1[1] - (dx * s + dy * c), S, bal) : tejado(CT, YT + 5 * muelle(h, 2.4, 7), S), bl = .13 * muelle(h, 2.2, 6); R.a.d = bl; R.b.d = bl; pon(x, R, p, { ...o, z: 5.2 });
  const B = [262, G + 30], C = codo(B, T1, 300, 250); if (v < 1) { pincel(x, reparte([...recta(B, C), ...recta(C, T1).slice(1)], 110), { ...o, z: 6.4, punta: 0 }); const F = h < 0 ? G1 : [lerp(CT + dx, T1[0], suave(seg(h, .05, .25))), lerp(YT + dy, T1[1] + cu, suave(seg(h, .05, .25)))]; pincel(x, recta(T1, F, 14), { ...o, z: 3.4 }); punto(x, F[0], F[1], 3.6, p.tinta); }
  rayos(x, 0, YT + 6, 92, 114, h, { ...o, z: 5 }, RAY6); nombre(x, im, pasate(seg(t, 2.38, 2.72)), 0, 0, p.osc);
} };
/* La pala empuja la arena que tapaba el logotipo */
const MONTE = curva('-168,0! -150,-46 -112,-84 -84,-128 -38,-162 -8,-196 26,-190 58,-150 98,-118 122,-70 158,-36 172,0!'), MONL = L('-168,0 -150,-46 -112,-84 -84,-128 -38,-162 -8,-196 26,-190 58,-150 98,-118 122,-70 158,-36 172,0');
const pala = { t: 'La pala', dura: 3.1, pinta(x, t, p, im) {
  const o = { c: p.tinta, fr: p.fr }, tt = .95, X = lerp(330, 128, frena(seg(t, .3, tt))) - 620 * medio(seg(t, tt, 2.45)) + 3 * Math.sin(t * 40) * (t > tt && t < 2.2 ? .5 : 0), mx = Math.min(0, X - 128), f = suave(seg(t, 0, .4)), A = p.osc ? '#8A6B3A' : '#EBCB92';
  nombre(x, im, t > .4 ? 1 : 0, 0, 0, p.osc); if (t > .4) pon(x, tejado(CT, YT + 2 * muelle(t - 2, 2, 5), S), p, { ...o, z: 5.2 });
  pincel(x, LLANO, { ...o, z: 5, b: suave(seg(t, 0, .4)), a: suave(seg(t, 2.35, 2.8)) });
  if (mx > -420) { const w = 1 + .05 * Math.sin(t * 13) * seg(t, tt, tt + .2), q = P => P.map(([a, b]) => [mx + a * (1 + .1 * seg(-mx, 0, 200)), G + b * w * lerp(1, .62, seg(-mx, 0, 260))]); mancha(x, q(MONTE), p.papel, f, 1); mancha(x, q(MONTE).map(a => [a[0] - 5, a[1] + 4]), A, f); pincel(x, q(MONL), { ...o, z: 5.2, b: f }); for (const [a, b] of [[-60, -40], [-18, -92], [34, -56], [70, -92], [-96, -30], [6, -140], [104, -34]]) { const [u] = q([[a, b]]); punto(x, u[0], u[1], 2.2 * f, p.tinta); } }
  maquina(x, 'pala', X - 28, G - 192 * 1.25, 1.25, p, o);
} };
/* La carretilla lo trae en alto y lo deja en su sitio */
const carretilla = { t: 'La carretilla', dura: 3, pinta(x, t, p, im) {
  const o = { c: p.tinta, fr: p.fr }, T = 1.3, u = t - T, s = 1.32, bj = suave(seg(t, 1.08, T)), X = lerp(420, 0, frena(seg(t, .1, 1.02))) + 3 * muelle(t - 1, 2.4, 6) + 440 * acel(seg(t, 1.55, 2.3)), bot = t < 1 ? 1.2 * Math.sin(t * 24) : 0, y = YT - 22 * (1 - bj), h = y + 60 + 34 * suave(seg(t, 1.38, 1.6));
  pincel(x, LLANO, { ...o, z: 5, b: suave(seg(t, 0, .5)), a: suave(seg(t, 2.35, 2.75)) }); muros(x, t, .9, 2.15, o);
  const R = tejado(u < 0 ? X : CT, u < 0 ? y - bot : YT + 4 * muelle(u, 2.4, 7), S, u < 0 ? .03 * muelle(t - 1, 2, 4) : 0), bl = u < 0 ? .02 * Math.sin(t * 24) : .12 * muelle(u, 2.2, 6); R.a.d = bl; R.b.d = bl;
  if (X < 330) { const mx = X + 98; for (const d of [0, 12]) pincel(x, recta([mx + d, h - 46], [mx + d + 1, G - 8], 40), { ...o, z: 5 }); pincel(x, recta([mx + 4, h + 1 - bot], [mx - 118, h + 2 - bot], 40), { ...o, z: 5.6 }); maquina(x, 'toro', mx - 95 * s + 4, G - 188 * s - bot, s, p, o); }
  pon(x, R, p, { ...o, z: 5.2 }); nombre(x, im, pasate(seg(t, 2.32, 2.66)), 0, 0, p.osc);
} };
/* El pintor: dos pasadas de rodillo, y la línea lo repasa */
const ROD = [L('-46,-15! 46,-16! 47,14! -46,16! -46,-13'), L('-33,-14 -33,13'), L('47,0! 66,1! 66,38! 6,42! 6,60')], MANGO = [[-2, 60], [14, 59], [18, 108], [8, 116], [-3, 109]];
const rodillo = (x, cx, cy, r, s, p, o) => { x.save(); x.translate(cx, cy); x.rotate(r); x.scale(s, s); papel(x, [[-46, -15], [46, -16], [47, 14], [-46, 16]], p.papel); ROD.forEach(l => pincel(x, l, { ...o, z: 6 })); papel(x, MANGO, p.papel); pincel(x, L('-2,60! 14,59! 18,108 8,116 -3,109! -2,62'), { ...o, z: 6 }); x.restore(); };
const pintor = { t: 'El pintor', dura: 3, pinta(x, t, p, im) {
  const o = { c: p.tinta, fr: p.fr }, R = tejado(CT, YT, S), D = [[.32, .86, 'a', [-92, YT + 76], [22, YT - 62], -PI / 4], [1.0, 1.42, 'b', [6, YT - 58], [92, YT + 72], PI / 4]], q = t > 2.02 ? 2 : 0;
  pincel(x, LLANO, { ...o, z: 5, b: suave(seg(t, 0, .4)), a: suave(seg(t, 2.35, 2.75)) });
  for (const [a, b, k, d, h] of D) { const n = suave(seg(t, a, b)); if (n <= 0) continue; const c = [lerp(d[0], h[0], n), lerp(d[1], h[1], n)], l = Math.hypot(h[0] - d[0], h[1] - d[1]), ux = (h[0] - d[0]) / l, uy = (h[1] - d[1]) / l; x.save(); if (n < 1) { x.beginPath(); x.moveTo(c[0] - uy * 90, c[1] + ux * 90); x.lineTo(c[0] + uy * 90, c[1] - ux * 90); x.lineTo(c[0] + uy * 90 - ux * 400, c[1] - ux * 90 - uy * 400); x.lineTo(c[0] - uy * 90 - ux * 400, c[1] + ux * 90 - uy * 400); x.clip(); } pieza(x, k, R[k], p, o, { b: 0 }); x.restore(); }
  pon(x, R, p, { ...o, z: 5.2 }, { m: 0, b: suave(seg(t, 1.6, 2.1)) }); muros(x, t, .1, 2.2, o);
  const F = [[0, [-150, 210], .7], [.32, [-92, YT + 76], PI / 4], [.86, [22, YT - 62], PI / 4], [1.0, [6, YT - 58], 3 * PI / 4 - PI], [1.42, [92, YT + 72], 3 * PI / 4 - PI], [1.95, [330, 200], -.2]]; let i = 0; while (i < F.length - 2 && t > F[i + 1][0]) i++; const k = suave(seg(t, F[i][0], F[i + 1][0])); if (t < 1.95) rodillo(x, lerp(F[i][1][0], F[i + 1][1][0], k), lerp(F[i][1][1], F[i + 1][1][1], k), lerp(F[i][2], F[i + 1][2], k), .82, p, o);
  if (q) rayos(x, 0, YT + 6, 92, 114, t - 2.05, { ...o, z: 5 }, RAY6); nombre(x, im, pasate(seg(t, 2.34, 2.7)), 0, 0, p.osc);
} };
/* El orbayu: no llueve, pero moja; y el viento se lleva el tejado */
const GOTAS = Array.from({ length: 46 }, (_, i) => { const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 217.3) * 24634.6; return [(a - Math.floor(a)) * 460 - 230, b - Math.floor(b), 7 + (i % 3) * 2]; });
const orbayu = { t: 'El orbayu', dura: viento.dura, pinta(x, t, p, im) { const n = suave(seg(t, 0, .5)) * (1 - suave(seg(t, 3, 3.9))); if (n > 0) { x.save(); x.globalAlpha *= .6 * n; for (const [a, b, l] of GOTAS) { const y = ((b + t * .62) % 1) * 760 - 440, w = 7 + 9 * suave(seg(t, .4, .8)) * (1 - suave(seg(t, 1.3, 1.8))); pincel(x, recta([a + y * w / 60, y], [a + (y + l) * w / 60, y + l], 5), { c: p.tinta, fr: p.fr, z: 3 }); } x.restore(); } viento.pinta(x, t, p, im); } };

/* ── Las fiestas: el dibujo del día se hace solo, felicita, se borra y queda el logotipo ── */
const CONF = ['#F3CB62', '#EF8E74', '#8FC7E8', '#C6A6E2', '#98D5B5'], CON = Array.from({ length: 34 }, (_, i) => { const a = Math.sin(i * 53.1) * 43758.5, b = Math.sin(i * 171.9) * 24634.6; return [(a - Math.floor(a)) * 400 - 200, b - Math.floor(b), i]; });
const confeti = (x, t, p, C = CONF) => { if (t <= 0) return; const v = 1 - seg(t, 1.7, 2.1); if (v <= 0) return; x.save(); x.globalAlpha *= v; for (const [a, b, i] of CON) { const y = -460 + (t * 330 + b * 260) - 120 * b, g = i + t * (3 + i % 4); pincel(x, recta([a + 14 * Math.sin(t * 3 + i), y], [a + 14 * Math.sin(t * 3 + i) + 11 * Math.cos(g), y + 11 * Math.sin(g)], 6), { c: C[i % C.length], fr: p.fr, z: 6.5, punta: 0 }); } x.restore(); };
const HOJ = curva('0,-13 9,-5 8,7 0,14 -8,7 -9,-5'), HOL = L('0,18 0,14 8,7 9,-5 0,-13 -9,-5 -8,7 0,14'), hojas = (x, t, p) => { const v = suave(seg(t, 0, .3)) * (1 - seg(t, 1.9, 2.3)); if (v <= 0) return; x.save(); x.globalAlpha *= v; for (const [a, b, i] of CON.slice(0, 13)) { const y = ((b + t * .2) % 1) * 760 - 460; x.save(); x.translate(a + 26 * Math.sin(t * 1.9 + i), y); x.rotate(Math.sin(t * 2.4 + i) * .9); mancha(x, HOJ.map(q => [q[0] - 2, q[1] + 2]), ['#E8A35E', '#D98A5B', '#E6C15C'][i % 3]); pincel(x, HOL, { c: p.tinta, fr: p.fr, z: 3.2 }); x.restore(); } x.restore(); };
const copos = (x, t, p) => { const v = 1 - seg(t, 1.9, 2.3); if (v <= 0) return; x.save(); x.globalAlpha *= v; for (const [cx, n, r] of COPOS) punto(x, cx + 7 * Math.sin(t + n * 9), ((n + t * .13 + .01 * r) % 1) * 760 - 460, r, p.osc ? '#EDF0EC' : '#8FB6A2'); x.restore(); };
const chispas = (x, t, p) => { const v = suave(seg(t, .6, 1)) * (1 - seg(t, 1.8, 2.1)); if (v <= 0) return; x.save(); x.globalAlpha *= v; for (const [a, b, i] of CON.slice(0, 20)) { const k = (b + t * .7) % 1; punto(x, a * .36 + 12 * Math.sin(t * 4 + i), -40 - k * 300, 3.4 * (1 - k), i % 2 ? '#F4A862' : '#F3CB62'); } x.restore(); };
const ALM = L('-26,-6 -14,-16 -4,-6! 0,-12! 4,-6! 14,-16 26,-6! 14,-7 6,4 0,10 -6,4 -14,-7 -26,-6'), murcis = (x, t, p) => { for (const [a, b, s, d] of [[-150, -250, 1.1, 0], [130, -290, .8, .4], [40, -330, .6, .7]]) { const k = seg(t, .5 + d, 2.3 + d * .4); if (k <= 0 || k >= 1) continue; x.save(); x.globalAlpha *= Math.sin(PI * k) ** .5; x.translate(a + (a < 0 ? 1 : -1) * 190 * k, b + 40 * Math.sin(k * 7)); x.scale(s, s * (.55 + .45 * Math.sin(t * 16 + d * 9))); mancha(x, ALM, p.tinta, 1, 1); x.restore(); } };
const EST = L('0,-20! 6,-7! 20,-5! 9,4! 12,18! 0,11! -12,18! -9,4! -20,-5! -6,-7! 0,-20!'), lucero = (x, t, p) => { const k = suave(seg(t, .35, 1.7)), v = 1 - seg(t, 1.9, 2.2); if (k <= 0 || v <= 0) return; const P = L('-230,-190 -120,-262 0,-286 96,-272'), i = Math.round(k * (P.length - 1)); x.save(); x.globalAlpha *= v; pincel(x, P, { c: '#F3CB62', fr: p.fr, z: 8, a: Math.max(0, k - .42), b: Math.max(.02, k - .03) }); x.translate(...P[i]); x.rotate(.3 * Math.sin(t * 3)); x.scale(1.25, 1.25); mancha(x, EST, p.papel, 1, 1); mancha(x, EST.map(q => [q[0] - 2, q[1] + 2]), '#F3CB62'); pincel(x, EST, { c: p.tinta, fr: p.fr, z: 4.4, punta: 0 }); x.restore(); };
const cohetes = (x, t, p) => { for (const [a, b, d, c] of [[-120, -300, .7, 0], [124, -270, 1.05, 1], [0, -352, 1.4, 3]]) { const h = t - d; if (h > 0 && h < .8) for (let i = 0; i < 11; i++) { const g = i / 11 * 2 * PI, u = frena(seg(h, 0, .4)), v = acel(seg(h, .18, .72)); if (v < 1) pincel(x, recta([a + 12 * Math.cos(g), b + 12 * Math.sin(g)], [a + 52 * Math.cos(g), b + 52 * Math.sin(g)], 9), { c: CONF[(c + i) % 5], fr: p.fr, z: 5.4, a: v, b: u }); } } };
const fiesta = (k, t, frase, algo, mas = {}) => ({ t, frase, dura: 4.35, pinta(x, tt, p, im, d = {}) {
  const T = 2.95, bo = seg(tt, T, T + .45), s = 1.5, y = -86; algo?.(x, tt, p); if (bo < 1) { x.save(); x.translate(-130 * s, y - 130 * s); x.scale(s, s); dibujada(x, k, tt, { borra: bo, fr: p.fr, tono: tono(p) }); x.restore(); }
  const q = suave(seg(tt, 1.35, 1.65)) * (1 - seg(tt, T - .05, T + .2)), f = frase(d); if (q > 0) { x.save(); x.globalAlpha *= q; x.fillStyle = p.tinta; x.textAlign = 'center'; x.font = '700 31px Figtree, sans-serif'; const w = x.measureText(f).width; if (w > 350) x.font = `700 ${Math.floor(31 * 350 / w)}px Figtree, sans-serif`; x.fillText(f, 0, 128 + 8 * (1 - q)); x.restore(); } mas.pinta?.(x, tt, p);
  pon(x, tejado(CT, YT + 3 * muelle(tt - 4.02, 2.4, 8), S), p, { c: p.tinta, fr: p.fr, z: 5.2 }, { b: suave(seg(tt, T + .3, T + .72)), m: suave(seg(tt, T + .48, T + .86)) }); nombre(x, im, pasate(seg(tt, T + .72, T + 1.1)), 0, 0, p.osc);
} });
const dic = () => { const d = new Date(); return d.getFullYear() + (d.getMonth() === 11 ? 1 : 0); };
const FIESTAS = {
  otono: fiesta('otono', 'La castaña', () => '¡Llegó el otoño!', hojas), halloween: fiesta('halloween', 'Calabaza de obra', () => '¡Feliz Halloween!', murcis), nochevieja: fiesta('nochevieja', 'Las doce uvas', () => `¡Feliz ${dic()}!`, (x, t, p) => { cohetes(x, t, p); confeti(x, t - 1.2, p); }),
  reyes: fiesta('reyes', 'La corona', () => '¡Felices Reyes!', lucero), antroxu: fiesta('antroxu', 'La máscara', () => '¡Feliz Antroxu!', (x, t, p) => confeti(x, t - .7, p)), sanjuan: fiesta('sanjuan', 'La hoguera', () => '¡Feliz San Juan!', chispas), asturias: fiesta('asturias', 'El hórreo', () => '¡Puxa Asturies!', (x, t, p) => confeti(x, t - 1.1, p, ['#7FB8E6', '#F3CB62'])),
  cumple: fiesta('cumple', 'La tarta', d => `¡Felicidades, ${d.nombre || 'Andrés'}!`, (x, t, p) => confeti(x, t - .9, p)), aniversario: fiesta('aniversario', 'Desde 1950', () => `¡${new Date().getFullYear() - 1950} años con vosotros!`, (x, t, p) => confeti(x, t - .9, p)),
};
/* Navidad: el abeto se dibuja tejado sobre tejado, y a su lado el muñeco de nieve, que saluda */
const GUI = [L('-34,-86 -10,-78 14,-80 36,-96'), L('-52,-32 -18,-22 22,-26 56,-46'), L('-74,28 -26,40 30,36 80,10')], COPOS = Array.from({ length: 26 }, (_, i) => { const a = Math.sin(i * 127.1) * 43758.5, b = Math.sin(i * 311.7) * 24634.6; return [(a - Math.floor(a)) * 380 - 190, b - Math.floor(b), 1.6 + (i % 4) * .7]; });
const navidad = { t: 'El muñeco de nieve', dura: 4.4, pinta(x, t, p, im) {
  const o = { c: p.tinta, fr: p.fr }, f = medio(seg(t, 3.4, 3.9)), P = [[-2, -128, .34], [0, -74, .47], [2, -12, .62]], T = [.86, .62, .38], fin = tejado(CT, YT, S), K = .84, ox = -66, oy = G * (1 - K), w = (a, b) => [ox + a * K, oy + b * K];
  copos(x, t * .8, p); pincel(x, LLANO, { ...o, z: 5, b: suave(seg(t, 0, .5)), a: acel(seg(t, 3.35, 3.75)) }); { const a = acel(seg(t, 3.3, 3.55)); for (const q of [-9, 11]) pincel(x, recta(w(q, 44), w(q + (q < 0 ? -1 : 1), G), 14), { ...o, b: suave(seg(t, .25, .42)), a }); }
  [2, 1, 0].forEach(i => { const [cx, cy, s] = P[i], q = i === 1 ? 0 : suave(seg(t, 3.22, 3.48)), c = w(cx, cy), R = tejado(c[0], c[1], s * K), bl = .1 * muelle(t - T[i] - .3, 2, 6); R.a.d = bl; R.b.d = bl; pon(x, i === 1 ? { a: mezcla(R.a, fin.a, f), b: mezcla(R.b, fin.b, f) } : R, p, { ...o, z: 5 }, { b: suave(seg(t, T[i], T[i] + .34)) * (1 - q), m: suave(seg(t, T[i] + .14, T[i] + .46)) * (1 - q) }); });
  GUI.forEach((l, i) => pincel(x, l.map(q => w(...q)), { ...o, z: 4.2, b: suave(seg(t, 1.25 + i * .12, 1.6 + i * .12)), a: acel(seg(t, 3.12, 3.34)) }));
  const e = suave(seg(t, 1.5, 1.85)), se = 1 - acel(seg(t, 3.15, 3.4)), c = w(3, -190); if (e > 0 && se > .02) { x.save(); x.translate(...c); x.scale(se * .92, se * .92); mancha(x, EST.map(q => [q[0] - 3, q[1] + 3]), '#F3CB62', suave(seg(t, 1.66, 1.95))); pincel(x, EST, { ...o, z: 4.6, b: e }); x.restore(); } rayos(x, c[0], c[1], 26, 40, t - 1.85, { ...o, z: 4 }, [-2.75, -2.1, -1.57, -1, -.4, .3, 2.85]);
  const bo = seg(t, 3.1, 3.5); if (bo < 1) { x.save(); x.translate(104 - 130 * .86, G - 204 * .86); x.scale(.86, .86); dibujada(x, 'navidad', t - .45, { borra: bo, fr: p.fr, tono: tono(p), sin: 1 }); x.restore(); }
  const q = suave(seg(t, 1.7, 2)) * (1 - seg(t, 3.1, 3.3)); if (q > 0) { x.save(); x.globalAlpha *= q; x.fillStyle = p.tinta; x.font = '700 31px Figtree, sans-serif'; x.textAlign = 'center'; x.fillText('¡Feliz Navidad!', 0, G + 50 + 8 * (1 - q)); x.restore(); } nombre(x, im, pasate(seg(t, 3.6, 3.95)), 0, 0, p.osc);
} };
export const ARR = { normal, carga: carga_, grua, pala, carretilla, pintor, orbayu, ...FIESTAS, navidad };
/* Del centro a la cabecera: por el camino el dibujo se pasa a limpio y queda el logotipo de verdad. d: dónde está (x, y, ancho) */
export function aSuSitio(x, k, p, im, d) {
  const a = medio(c01(k * 1.1)), b = medio(c01(k * 1.1 - .05)), w = medio(c01(k * 1.1 - .08)), s = d.w / 720 * 203 / 335, D = tejado(d.x + d.w * (516 + 101.5) / 720, d.y + d.w * 77 / 720, s), R = tejado(CT, YT, S), o = { c: p.tinta, fr: p.fr, z: lerp(5.2, 2, a) }, limpio = suave(seg(k, .1, .8));
  const pw = lerp(PW, d.w * 493.5 / 720, w), px = lerp(-PW / 2, d.x, w), py = lerp(G - PH, d.y, w); x.drawImage(p.osc ? im.claro : im.palabra, px, py, pw, pw * 106 / 509); pon(x, { a: mezcla(R.a, D.a, a), b: mezcla(R.b, D.b, b) }, p, o, { limpio });
}
