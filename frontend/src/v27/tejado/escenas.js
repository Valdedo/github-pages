// Las escenas, todas con lo mismo: una línea de pincel y una mancha de verde. Miden 320 × 224; t, en segundos.
import { L, curva, reparte, mueve, pincel, seg, lerp, c01, suave, frena, acel, medio, pasate, muelle } from './trazo.js';
import { tejado, pon, mancha, papel, punto, techo } from './piezas.js';
const PI = Math.PI;
/* a y b, los dos verdes dibujados; la y lb, los del logotipo; m, la mancha de lo demás */
export const PALETA = osc => (osc ? { a: '#2E9E69', b: '#1F6E48', m: '#2A7D55', tinta: '#EDF0EC', papel: '#2A312D', la: '#2BAE70', lb: '#1F5A3A' } : { a: '#7CCBA1', b: '#3E9C6B', m: '#98D5B5', tinta: '#161D19', papel: '#FFFFFF', la: '#2BAE70', lb: '#144F2B' });
export const ORO = { a: '#F3CB62', b: '#DCA535', m: '#F3CB62' };

const CAJA = '-2,-1 5,-8 9,-28! 7,-52! 60,-54 120,-52 172,-54! 172,-31! 120,-29 60,-31 11,-29! 60,-27 120,-26 176,-28! ', CAB = '196,-54! 197,-72 201,-88 212,-93 232,-93 242,-88 252,-66 260,-44! 238,-43 214,-45! 214,-66 217,-77! 236,-78 243,-66 251,-46! 262,-42 267,-30 267,-14! 252,-14 ', BAJOS = 'o230,-14,15,8,-560,2 206,-15 150,-17 90,-15 o56,-14,15,8,-638,2 62,3 120,1 190,2 262,1';
export const CAMION = reparte(curva(CAJA + '181,-32 187,-46 ' + CAB + BAJOS), 700);
/* El tejado a cuestas: dónde va, para un camión en X, Y de tamaño m */
export const carga = (X, Y, m, s) => [X + 92 * m, Y - 54 * m - 118 * s];
const PARED = [L('-43,-66 -44,-34 -43,0'), L('43,-68 44,-34 43,0')], PUERTA = L('-13,0 -14,-34! 9,-35! 10,0'), CHIM = L('23,-116 23,-133! 37,-133! 38,-102'), HUMO = L('30,-140 24,-149 34,-158 43,-150 35,-143 26,-158 38,-174 54,-176');
export const rayos = (x, cx, cy, r0, r1, t, o, A = [-2.75, -2.2, -1.57, -.95, -.4, .25, 2.9]) => { const k = frena(seg(t, 0, .22)), j = acel(seg(t, .12, .42)); if (t > 0 && j < 1) for (const a of A) { const c = Math.cos(a), n = Math.sin(a); pincel(x, Array.from({ length: 9 }, (_, i) => [cx + c * lerp(r0, r1, i / 8), cy + n * lerp(r0, r1, i / 8) * .86]), { ...o, a: j, b: k }); } };
export const FIRMA = [[[4, 42], [10, 22], [18, 4], [20, 14], [15, 34], [13, 42], [22, 28], [30, 25], [28, 36], [34, 29], [40, 27], [38, 37], [46, 30], [51, 29], [50, 37], [57, 25], [62, 13], [60, 34], [66, 31], [72, 28], [79, 33]], [[8, 47], [36, 43], [64, 43], [84, 40]]];
export function encaja(F, cx, cy, w, h) {
  const T = F.filter(t => t.length > 1), P = T.flat(); if (!P.length) return []; const X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), s = Math.min(w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0));
  return T.map(t => { const c = curva(t.map(p => `${((p[0] - (x0 + x1) / 2) * s + cx).toFixed(1)},${((p[1] - (y0 + y1) / 2) * s + cy).toFixed(1)}`).filter((q, i, a) => q !== a[i - 1]).join(' ')); return reparte(c, Math.max(8, Math.min(320, c.length))); });
}
const varias = (x, T, k, o) => { const n = T.reduce((a, t) => a + t.length, 0); let i = 0; for (const t of T) { const b = c01((k * n - i) / t.length); if (b > 0) pincel(x, t, { ...o, b }); i += t.length; } };
const SUELO = y => L(`-70,${y} 40,${y + 1} 160,${y - 1} 280,${y + 1} 400,${y}`), S2 = SUELO(200), S3 = SUELO(208);
const codo = (a, b, l1, l2) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(l1 + l2 - .5, Math.hypot(dx, dy)), g = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))); return [a[0] + l1 * Math.cos(g), a[1] + l1 * Math.sin(g)]; };
const recta = (a, b, n = 14) => Array.from({ length: n }, (_, i) => [lerp(a[0], b[0], i / (n - 1)), lerp(a[1], b[1], i / (n - 1))]);
const hoja = (x, P, c) => { x.beginPath(); P.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); x.fillStyle = c; x.fill(); };
const doce = t => Math.floor(t * 12 + 1e-6) / 12, veinti = t => Math.floor(t * 24 + 1e-6) / 24;

/* El visto bueno: un trazo gordo y su mancha */
const VT = L('-74,-20 -46,4 -20,34! 14,-10 78,-62'), VM = curva('-70,-2! -52,-20! -22,10! 60,-66! 80,-46! -18,50!');
const VISTO = (x, cx, cy, s, p, o, b = 1, m = 1) => { mancha(x, VM.map(q => [cx + (q[0] - 5) * s, cy + (q[1] + 5) * s]), p.m, m); pincel(x, mueve(VT, cx, cy, s), { ...o, b }); };

/* El avión sale de doblar la hoja: primero las dos esquinas, que hacen un tejado, y luego por la mitad */
const AV = [[74, -30], [30, 36], [6, 21], [-10, 40], [-14, 16], [-58, 2]], HO = [[0, -52], [38, -14], [38, 52], [0, 53], [-38, 52], [-38, -14]], PL = [[[-58, 2], [74, -30]], [[74, -30], [30, 36], [6, 21]], [[-58, 2], [-14, 16], [74, -30]], [[-14, 16], [-10, 40], [6, 21], [74, -30]]].map(P => reparte(curva(P.map(q => q.join(',') + '!').join(' ')), 60));
const VUELO = reparte(curva('150,98 116,112 124,148 186,146 246,104 234,48 178,40 144,82 170,126 214,118 262,92'), 420);
const poli = (x, P, o, cierra = 1) => pincel(x, reparte(curva((cierra ? [...P, P[0]] : P).map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}!`).join(' ')), 130), o);

export const ESC = {
  /* La rúbrica no se para: sigue, da la vuelta por arriba y hace el visto bueno */
  firmado: { dura: 2.2, g: 1.34, pinta(x, t, p, { firma, im, espera } = {}) {
    const o = { c: p.tinta, fr: p.fr }, F = espera ? [] : encaja(firma?.length ? firma : FIRMA, 160, 176, 170, 50), img = im && !firma?.length; let fin = F.length ? F[F.length - 1].at(-1) : [230, 180];
    pincel(x, S3, { ...o, z: 4, b: suave(seg(t, 0, .6)) }); const kf = suave(seg(t, .08, .74));
    if (img) { const e = Math.min(170 / im.width, 50 / im.height), w = im.width * e, a = im.height * e; x.save(); x.beginPath(); x.rect(160 - w / 2, 0, w * kf, 224); x.clip(); x.drawImage(im, 160 - w / 2, 176 - a / 2, w, a); x.restore(); fin = [160 + w / 2, 180]; } else varias(x, F, kf, { ...o, z: 5 });
    const cy = 82, s = 1.02, V = L(`${fin[0]},${fin[1]} ${fin[0] + 24},${fin[1] - 8} ${Math.max(268, fin[0] + 36)},132 272,70 226,8 150,-14 88,2 74,34 ${160 - 74 * s},${cy - 20 * s}`); pincel(x, V, { ...o, z: 4.4, b: suave(seg(t, .72, 1.1)), a: suave(seg(t, 1.0, 1.36)) });
    VISTO(x, 160, cy, s, p, { ...o, z: 9.5 }, frena(seg(t, 1.08, 1.34)), suave(seg(t, 1.16, 1.42))); rayos(x, 164, cy - 4, 92, 114, t - 1.34, { ...o, z: 4.6 }, [-2.7, -2.1, -1.5, .05, 2.8]);
    if (p.oro) for (const [a, b, d] of [[66, 22, 0], [262, 66, .12], [92, 122, .24], [226, 118, .3], [150, 14, .38]]) { const k = pasate(seg(t, 1.36 + d, 1.62 + d)) * 9; if (k > 0) for (const q of [[k, 0], [0, k]]) pincel(x, recta([a - q[0], b - q[1]], [a + q[0], b + q[1]], 7), { ...o, c: p.a, z: 4.6 }); }
  } },
  /* El camión llega marcha atrás con el tejado; la grúa lo coge y lo deja en su casa */
  entregado: { dura: 3.4, g: 2.02, pinta(x, tt, p) {
    const t = veinti(tt), o = { c: p.tinta, fr: p.fr }, G = 200, s = .37, m = .64, cx = 78, X = lerp(420, 146, frena(seg(t, 0, .85))) + 3 * muelle(t - .8, 3, 7), h = t - 2.02, ap = 5 * muelle(h, 2.6, 8), E = [cx, G - 91.5 + Math.max(0, ap)], C = carga(X, G, m, s);
    pincel(x, S2, { ...o, z: 4, b: suave(seg(t, 0, .5)) }); for (const w of PARED) pincel(x, mueve(w, cx, G).map(([a, b]) => [a, b + (G - b) / 66 * Math.max(0, ap)]), { ...o, b: suave(seg(t, .2, .65)) }); pincel(x, mueve(PUERTA, cx, G), { ...o, b: suave(seg(t, .5, .85)) });
    const u = medio(seg(t, 1.12, 1.78)), sube = suave(seg(t, .92, 1.18)), baja = acel(seg(t, 1.76, 2.02)), pos = [lerp(C[0], E[0], u), lerp(C[1] - 26 * sube, lerp(E[1] - 26, E[1], baja), u) - 12 * Math.sin(PI * u)], bal = h < 0 ? .09 * Math.sin(PI * 2 * u) + .06 * muelle(t - 1.78, 2, 6) : 0, col = h > 0 ? E : pos, bl = .1 * muelle(h, 2.4, 7), R = tejado(col[0], col[1], s, bal); R.a.d = bl; R.b.d = bl; pon(x, R, p, { ...o, z: 4.6 });
    if (h > 0) { pincel(x, mueve(CHIM, cx, G + ap), { ...o, z: 4.6, b: suave(seg(h, .15, .4)) }); pincel(x, mueve(HUMO, cx, G), { ...o, z: 4, b: suave(seg(h, .38, 1.1)) }); } rayos(x, cx, G - 92, 72, 90, h, { ...o, z: 4.2 }, [-2.9, -2.4, -.75, -.25]);
    const base = [X + 184 * m, G - 40 * m], fin = suave(seg(h, .12, .75)), pl = [X + 118 * m, G - 96], gan = [lerp(col[0] + 8 * s, pl[0], fin), lerp(col[1] - 90 * s, pl[1], fin)], tip = [gan[0], gan[1] - lerp(17, 9, fin)], c = codo(base, tip, 122, 88);
    pincel(x, reparte([...recta(base, c, 24), ...recta(c, tip, 24).slice(1)], 60), { ...o, z: 5, punta: 0 }); pincel(x, recta(tip, gan, 10), { ...o, z: 3 }); pincel(x, mueve(CAMION, X, G, m), { ...o, z: 4.6 });
    if (t > .1 && t < .92 && t * 3.6 % 1 < .66) { x.fillStyle = p.tinta; x.font = '800 16px Figtree, sans-serif'; x.textAlign = 'center'; x.fillText('¡Pi, pi, pi!', Math.min(X + 142, 268), 56); }
  } },
  /* La hoja se dobla (y al doblarla sale un tejado) y echa a volar */
  avion: { dura: 2.9, g: 0, pinta(x, tt, p) {
    const t = veinti(tt), o = { c: p.tinta, fr: p.fr }, cx = 160, cy = 92, q = suave(seg(t, .34, .62)), d = medio(seg(t, .78, 1.0)), n = seg(t, 1.04, 2.35);
    if (t < 1.0) {
      const e = frena(seg(t, 0, .3)), M = HO.map((h, i) => [lerp(h[0], AV[i][0], d), lerp(h[1], AV[i][1], d)]), y = cy + 40 * (1 - e), w = P => P.map(a => [cx + a[0], y + a[1]]), ci = lerp(-52, -14, q), cxx = 38 * (1 - q); x.globalAlpha *= e;
      const S = d > 0 ? w(M) : w([[0, -52], [cxx < 1 ? 1 : 38, lerp(-52, -14, q)], [38, -14], [38, 52], [0, 53], [-38, 52], [-38, -14], [-38, lerp(-52, -14, q)]]); hoja(x, d > 0 ? S : w([[0, -52], [38 * (1 - q) + 38 * q, ci], [38, 52], [-38, 52], [-38, ci]]), p.papel); poli(x, d > 0 ? S : q > 0 ? w([[0, -52], [38, -14 - 38 * (1 - q)], [38, 52], [-38, 52], [-38, -14 - 38 * (1 - q)]]) : w([[-38, -52], [38, -52], [38, 52], [-38, 52]]), { ...o, z: 5 });
      if (d === 0) { if (q > 0) for (const g of [-1, 1]) { const T = w([[0, -52], [38 * g, -14], [38 * g * (1 - q), lerp(-52, -14, q)]]); mancha(x, T.map(a => [a[0] - 3, a[1] + 3]), p.m); poli(x, T, { ...o, z: 4.4 }); } for (const [a, b, c] of [[-22, 22, 10], [-22, 18, 24], [-22, 4, 38]]) pincel(x, recta([cx + a, y + c], [cx + b, y + c]), { ...o, z: 3.6, b: suave(seg(t, .08, .4)) }); } else for (const [A, B] of [[[[0, -52], [38, -14], [0, -14]], [[74, -30], [30, 36], [6, 21]]], [[[0, -52], [-38, -14], [0, -14]], [[74, -30], [-10, 40], [-14, 16]]]]) { const T = w(A.map((a, i) => [lerp(a[0], B[i][0], d), lerp(a[1], B[i][1], d)])); mancha(x, T.map(a => [a[0] - 3, a[1] + 3]), p.m); poli(x, T, { ...o, z: 4.6 }); } x.globalAlpha = p.alfa; return;
    }
    const V0 = VUELO, u = lerp(suave(n), n, .45), i = Math.round(u * 419), a = V0[Math.max(0, i - 24)], b = V0[Math.min(419, i + 24)], k = suave(seg(n, 0, .12)), c = [lerp(cx, V0[i][0], k), lerp(cy, V0[i][1], k) + 3 * Math.sin((t - 2.35) * 2.6) * seg(t, 2.3, 2.7)], r = (Math.atan2(b[1] - a[1], b[0] - a[0]) + .3) * k, s = lerp(1, .74, suave(seg(n, 0, .3))), f = lerp(1, .55, Math.sin(PI * seg(u, .3, .8)));
    if (n > 0) pincel(x, V0, { ...o, z: 4.2, a: .1 + .2 * suave(seg(t, 1.9, 2.8)), b: Math.max(.1, u - .07) });
    const w = P => P.map(([a, b]) => { b = (b + 4) * f - 4; return [c[0] + (a * Math.cos(r) - b * Math.sin(r)) * s, c[1] + (a * Math.sin(r) + b * Math.cos(r)) * s]; }); hoja(x, w(AV), p.papel); mancha(x, w([[-14, 16], [74, -30], [30, 36], [6, 21], [-10, 40]]).map(q => [q[0] - 4, q[1] + 4]), p.m); PL.forEach(l => pincel(x, w(l), { ...o, z: 4.8 }));
  } },
  impreso: { dura: 2.2, g: .5, pinta(x, tt, p, { firma } = {}) {
    const t = veinti(tt), o = { c: p.tinta, fr: p.fr }, k = seg(t, .35, 1.5), pas = (Math.floor(k * 7) + suave(c01((k * 7 % 1) * 1.6))) / 7, y = lerp(-104, 0, k >= 1 ? 1 : pas), tr = t > .35 && t < 1.5 ? 1.1 * Math.sin(t * 70) : 0, m = suave(seg(t, .15, .5));
    x.save(); x.beginPath(); x.rect(60, 98, 200, 160); x.clip(); x.translate(0, y); hoja(x, [[112, 100], [208, 100], [208, 206], [112, 206]], p.papel); pincel(x, L('113,96 112,206! 160,207 208,206! 207,96'), { ...o, z: 4.4 }); techo(x, 160, 130, .22, p, { ...o, z: 3.8 }); varias(x, encaja(firma?.length ? firma : FIRMA, 160, 176, 62, 24), 1, { ...o, z: 3.2 }); x.restore();
    mancha(x, curva('78,63! 233,61! 232,104! 79,103!').map(q => [q[0] + tr, q[1]]), p.m, m); pincel(x, mueve(L('84,98 82,58! 160,56 238,58! 236,99! 160,97 84,98!'), tr, 0), { ...o, b: suave(seg(t, 0, .45)) }); pincel(x, mueve(L('106,56 108,28! 160,27 212,28! 214,56'), tr, 0), { ...o, z: 4.6, b: suave(seg(t, .15, .5)) }); if (t > .3) { x.beginPath(); x.arc(220 + tr, 74, 3.4, 0, 7); x.fillStyle = p.tinta; x.fill(); }
  } },
  /* La hoja firmada entra en la carpeta, y la carpeta se cierra */
  guardado: { dura: 1.9, g: .86, pinta(x, tt, p, { firma } = {}) {
    const t = veinti(tt), o = { c: p.tinta, fr: p.fr }, h = t - .86, k = medio(seg(t, .34, .86)), g = 3 * muelle(h, 2.4, 7), ab = lerp(26, 0, pasate(seg(t, .84, 1.1)));
    pincel(x, L('86,96 85,58! 134,57 148,74! 232,73! 233,98'), { ...o, b: suave(seg(t, 0, .35)) });
    x.save(); x.translate(160, lerp(20, 112, k) + g); x.rotate(lerp(-.16, .03, k)); x.globalAlpha *= seg(t, .22, .36); hoja(x, [[-46, -58], [46, -58], [46, 58], [-46, 58]], p.papel); poli(x, [[-46, -58], [46, -58], [46, 58], [-46, 58]], { ...o, z: 4.6 }); for (const [w, y] of [[24, -40], [30, -27]]) pincel(x, recta([-32, y], [w, y]), { ...o, z: 3.6 }); x.restore(); x.globalAlpha = p.alfa;
    /* la tapa de delante, que se abre un poco para dejarla pasar */
    const T = (a, b) => [a + (a - 160) * ab * .004 * (b < 150 ? 1 : 0), b + (b < 150 ? ab * .5 : 0) + g * .6], P = [[80, 97], [160, 95], [242, 97], [234, 190], [160, 192], [88, 190]].map(q => T(...q)); mancha(x, P, p.papel, suave(seg(t, .1, .42))); mancha(x, P.map(q => [q[0] - 6, q[1] + 6]), p.m, suave(seg(t, .15, .5))); poli(x, P, { ...o, z: 5.4, b: suave(seg(t, .08, .5)) });
  } },
  /* La cámara: su visor es el tejado, en el mismo trazo */
  foto: { dura: 2.4, g: .95, pinta(x, tt, p, { im } = {}) {
    const t = veinti(tt), o = { c: p.tinta, fr: p.fr }, h = t - .95, k = frena(seg(h, .3, 1)), d = im ? 1 : 0, sq = 3 * muelle(h, 3, 9), S = (P, z = 5, a = 0, b = .7) => pincel(x, mueve(P, 0, -26 * k * d + sq), { ...o, z, b: suave(seg(t, a, b)) });
    if (d && k > 0) { x.save(); x.translate(160, lerp(100, 160, k)); x.rotate(-.07 * k); hoja(x, [[-52, -50], [52, -50], [52, 56], [-52, 56]], p.papel); x.save(); x.beginPath(); x.rect(-44, -42, 88, 76); x.clip(); const e = Math.max(88 / im.width, 76 / im.height); x.globalAlpha *= .25 + .75 * seg(h, .7, 1.4); x.drawImage(im, -im.width * e / 2, -4 - im.height * e / 2, im.width * e, im.height * e); x.restore(); pincel(x, L('-52,-50! 52,-51! 53,56! -52,57! -52,-52'), { ...o, z: 4.2 }); x.restore(); }
    const cu = mueve(curva('82,80! 116,79! 159,38! 203,79! 238,78! 240,130! 236,184! 84,185!'), 0, -26 * k * d + sq); mancha(x, cu, p.papel, suave(seg(t, .3, .7))); mancha(x, cu.map(q => [q[0] - 6, q[1] + 6]), p.m, suave(seg(t, .4, .8)));
    x.globalAlpha *= seg(t, .5, .6); x.beginPath(); x.arc(160, 134 - 26 * k * d + sq, 36, 0, 7); x.fillStyle = p.papel; x.fill(); x.globalAlpha = p.alfa;
    S(L('-60,206 60,207 160,205 280,207 380,206'), d ? .01 : 4, 0, .5); S(L('80,182 81,130 82,80! 116,79! 138,58 159,38! 180,57 203,79! 238,78! 241,130 236,184! 160,186 88,184'), 5.2, .05, .65); S(L('o160,134,37,-100,372,-1'), 5, .4, .75); S(L('o160,134,20,-60,330,0'), 4.4, .5, .82); S(L('206,97 224,97'), 4.6, .6, .7);
    if (h > 0 && h < .3) { x.globalAlpha *= 1 - seg(h, .06, .3); x.fillStyle = '#FFF7D6'; x.beginPath(); x.arc(160, 134, 20 + 34 * seg(h, 0, .12), 0, 7); x.fill(); x.globalAlpha = p.alfa; } rayos(x, 160, 124, 104, 130, h, { ...o, z: 4.6 }, [-2.6, -2.15, -1, -.55, .3, 2.84]);
  } },
};

/* ── En fechas señaladas, lo suyo: gorro, corona… encima del visto bueno, de la casa o de la cámara ── */
const GOR = {
  navidad: ['#EF8E74', '-22,4 -18,-14 -4,-30 14,-32 29,-18! 17,-16 20,4!', ['-22,4 -18,-14 -4,-30 14,-32 29,-18! 17,-16 20,4'], (x, p, o, m) => { const b = curva('-27,1! 25,-1! 27,11! -25,13!'); papel(x, b, p.papel, m); pincel(x, L('-27,1! 25,-1! 27,11! -25,13! -27,3'), { ...o, b: m }); papel(x, curva('o31,-15,6.5,0,360'), p.papel, m); pincel(x, L('o31,-15,6.5,0,350'), { ...o, b: m }); }],
  nochevieja: ['#C6A6E2', '-18,9! 2,-40! 20,7!', ['-18,9! 2,-40! 20,7! -16,9', '-12,-6 12,-8', '-6,-21 7,-22'], (x, p, o, m) => { papel(x, curva('o2,-43,5.5,0,360'), p.papel, m); pincel(x, L('o2,-43,5.5,0,350'), { ...o, b: m }); }],
  reyes: ['#F3CB62', '-23,9! -27,-17! -11,-5! 0,-26! 12,-5! 27,-18! 23,8!', ['-23,9! -27,-17! -11,-5! 0,-26! 12,-5! 27,-18! 23,8! -21,9']],
  halloween: ['#A98BD0', '-34,5 -15,-2! 4,-40 10,-42! 17,-3! 34,3 0,12', ['-34,5 -15,-2! 4,-40 10,-42! 17,-3! 34,3 0,12 -33,6', '-13,-4 0,-1 16,-5']],
};
const DONDE = { firmado: [242, 15, .42, .95, 1.5], entregado: [74, 68, -.3, .62, 2.35], foto: [160, 40, 0, .9, 1.3], suelto: [0, 0, .2, .56, 0] };
export function gorro(x, k, f, t, p, im) { const G = GOR[f], D = DONDE[k]; if (!G || !D || t < D[4]) return; const o = { c: p.tinta, fr: p.fr, z: 4.4 }, b = suave(seg(t, D[4], D[4] + .4)), m = suave(seg(t, D[4] + .15, D[4] + .5)); x.save(); x.translate(D[0], D[1] - (k === 'foto' && im ? 26 : 0)); x.rotate(D[2] + .12 * muelle(t - D[4] - .4, 1.6, 4)); x.scale(D[3], D[3]); const M = curva(G[1]); papel(x, M, p.papel, m); mancha(x, M.map(q => [q[0] - 2, q[1] + 3]), G[0], m); for (const l of G[2]) pincel(x, L(l), { ...o, b }); G[3]?.(x, p, o, m); x.restore(); }

/* ── Los pequeños: la cosa dibujada y su mancha. Miden 120 × 110, con el centro en 0,0 ── */
const cosa = (forma, lineas, z = 5.4) => { const M = curva(forma), T = lineas.map(l => L(l)); return (x, p, o, k) => { mancha(x, M.map(q => [q[0] - 5, q[1] + 5]), p.m, suave(seg(k, .15, .6))); T.forEach((l, i) => pincel(x, l, { ...o, z: i ? z * .86 : z, b: suave(seg(k, i * .13, .5 + i * .13)) })); }; };
const TIC = (x, cx, cy, s, p, o, k) => pincel(x, mueve(VT, cx, cy, s), { ...o, b: frena(seg(k, .5, .78)) });
const CAJ = cosa('-40,-8! 41,-9! 40,42! -39,42!', ['-41,-8! -39,42! 0,43 40,42! 41,-9! 0,-7 -41,-8!']), BOC = cosa('-10,24! -28,40! -28,22! -46,14 -50,-6 -44,-28 -16,-36 16,-36 44,-28 50,-6 44,16 16,24', ['-10,24! -30,42! -28,22 -46,16 -50,-6 -44,-28 -16,-36 16,-36 44,-28 50,-6 44,16 16,24 -8,24']);
export const MINI = {
  entregado: (x, p, o, k) => { [L('-30,2 -30,24 -31,42'), L('30,2 31,24 30,42'), L('-46,42 0,43 48,42'), L('-8,42 -9,18! 8,17! 9,42')].forEach((l, i) => pincel(x, l, { ...o, b: suave(seg(k, i * .08, .4 + i * .08)) })); techo(x, 0, -8, .6, p, { ...o, z: 5.8 }, suave(seg(k, .3, .65)), suave(seg(k, .55, .85))); },
  euro: cosa('o-1,0,42,0,350', ['o0,0,43,-70,352,0', '20,-19 6,-27 -9,-22 -16,-8 -17,7 -10,21 4,27 20,20', '-28,-6 -8,-7 7,-7', '-28,8 -8,7 5,7']),
  avisado: (x, p, o, k) => { BOC(x, p, o, k); TIC(x, -1, -3, .34, p, { ...o, z: 6.2 }, k); },
  cajaOk: (x, p, o, k) => { CAJ(x, p, o, k); TIC(x, 4, -14, .56, p, { ...o, z: 7.6 }, k); },
  cajaMas: cosa('o0,0,42,0,350', ['o0,0,43,-70,352,0', '0,-20 1,0 0,21', '-21,0 0,-1 21,1']),
  nota: cosa('-33,-44! 34,-45! 34,44! -33,45!', ['-34,-44! 34,-45! 35,44! -33,45! -34,-42', '-19,-22 18,-23', '-19,-4 18,-5', '-19,14 4,13']),
  facturaOk: (x, p, o, k) => { cosaF(x, p, o, k); TIC(x, 8, 12, .5, p, { ...o, z: 7 }, k); },
  precio: cosa('-48,-4! -20,-36! 46,-36! 46,28! -20,29!', ['-48,-4 -20,-36! 46,-36! 46,28! -20,29! -47,-2', 'o-24,-3,4.5,0,360', '2,-10 30,-11', '2,8 22,7']),
  carpeta: cosa('-46,-14! 46,-15! 42,40! -42,41!', ['-44,-16 -45,-34! -14,-35 -4,-24! 44,-25! 45,-16', '-48,-15! 0,-16 48,-15! 42,40! 0,41 -42,40! -47,-12']),
  playa: (x, p, o, k) => { const M = curva('-50,-6! -44,-26 -22,-42 6,-45 34,-34 50,-8! 30,-14 14,-7! 0,-13 -16,-6! -34,-12'); mancha(x, M.map(q => [q[0] - 4, q[1] + 4]), p.m, suave(seg(k, .2, .65))); pincel(x, L('-51,-5 -44,-27 -22,-43 6,-46 34,-35 51,-8! 32,-15 15,-7! 0,-14 -17,-6! -34,-13 -49,-6'), { ...o, b: suave(seg(k, 0, .55)) }); pincel(x, L('0,-44 4,0 9,36'), { ...o, z: 4.8, b: suave(seg(k, .3, .6)) }); pincel(x, L('-46,42 -32,36 -18,42 -2,36 14,42 30,36 46,42'), { ...o, z: 4.8, b: suave(seg(k, .35, .85)) }); },
  llaveSola: cosa('-39,36! -30,45! 14,2! 28,3 41,-8 43,-24! 30,-13! 17,-26! 27,-41! 9,-36 0,-22 2,-8!', ['-38,34 -40,41 -31,46 -26,42 14,3 29,4 42,-7 44,-25! 30,-13! 17,-26! 28,-42! 10,-38 -1,-23 1,-8! -36,33']),
};
const cosaF = cosa('-33,-44! 34,-45! 34,44! -33,45!', ['-34,-44! 34,-45! 35,44! -33,45! -34,-42', '-19,-26 18,-27']);
