// La ruta: el salvapantallas (salva.js). El camión sale de la tienda con el tejado a cuestas, cruza el occidente, se lo pone a una casa y
// vuelve a por otro. El cielo es el de la hora de verdad (sol, luna y sus fases). Con la tienda cerrada, y a la hora de comer, el camión duerme.
// Medidas: el suelo es y = 0 y hacia arriba es negativo. El dibujo es el de siempre: una línea de pincel y una mancha.
import { L, curva, pincel, mueve, seg, lerp, c01, suave, frena, acel, medio, pasate, muelle } from './trazo.js';
import { tejado, pon, mancha, papel, punto, techo } from './piezas.js';
import { PALETA, CAMION, carga, rayos, gorro } from './escenas.js';
import { pluma, horreo, maquina, CIF } from './album.js';
import { apuntado, repite, tono } from './dibuja.js';
const { sin, cos, PI, abs, min, max, floor, round, random } = Math, M = .95, S = .46, LARGO = 267 * M, DIA = PALETA(false);
const ORO = '#F3CB62', MAR = '#CF9468', TEJA = '#E8A382', NAR = '#F4A862', AGUA = '#BFDDF2', LUZ = '#DDEAF4', GRIS = '#D9DED9', ARENA = '#EBCB92';
/* De noche, los mismos colores más apagados; y las ventanas, encendidas */
const NOCHE = { [ORO]: '#C99A35', [MAR]: '#8E6244', [TEJA]: '#A5684C', [NAR]: '#B57A3C', [AGUA]: '#27475E', [LUZ]: '#F3CB62', [GRIS]: '#3B433E', [ARENA]: '#8A6B3A' };
const recta = (a, b, n = 24) => Array.from({ length: n }, (_, i) => [lerp(a[0], b[0], i / (n - 1)), lerp(a[1], b[1], i / (n - 1))]);
const azar = (a, b) => a + random() * (b - a), uno = A => A[floor(random() * A.length)];

/* ── Lo que hay por el camino. an: de dónde a dónde ocupa; al: alto; hace: el dibujo; vivo: lo que se mueve cuando ya está hecho ── */
const casita = (g, x, a, h, c = DIA.m, chim) => { const e = a / 178 * 1.06, y = -h - 45 * e + 4; if (chim) { g.b(`${x + a * .2},${y - 14 * e}! ${x + a * .2},${y - 58 * e}! ${x + a * .34},${y - 58 * e}! ${x + a * .34},${y}!`); g.w(`${x + a * .2},${y - 14 * e} ${x + a * .2},${y - 58 * e}! ${x + a * .34},${y - 58 * e}! ${x + a * .34},${y - 2 * e}`, 4.2); } g.b(`${x - a * .43},0! ${x - a * .43},${-h}! ${x},${y - 38 * e}! ${x + a * .43},${-h}! ${x + a * .43},0!`); g.w(`${x - a * .43},0 ${x - a * .44},${-h}|${x + a * .43},0 ${x + a * .44},${-h}`, 4.6); techo(g.x, x, y, e, { ...DIA, m: c }, { ...g.o, z: 5 }); };
const ventana = (g, x, y, a = 15, h = 17) => { const c = `${x},${y}! ${x + a},${y}! ${x + a},${y + h}! ${x},${y + h}!`; g.b(c, LUZ); g.w(`${c} ${x},${y}!|${x + a / 2},${y + 1} ${x + a / 2},${y + h - 1}`, 3.6); };
const puerta = (g, x, a = 16, h = 32) => { g.b(`${x},0! ${x},${-h}! ${x + a},${-h}! ${x + a},0!`); g.m(`${x},0! ${x},${-h}! ${x + a},${-h}! ${x + a},0!`, MAR, 0, 0); g.w(`${x},0 ${x},${-h}! ${x + a},${-h}! ${x + a},0`, 4); };
const EPOCA = d => { const n = (d.getMonth() + 1) * 100 + d.getDate(); return n >= 1221 || n < 315 ? 'invierno' : n >= 922 ? 'otono' : ''; };
const arbol = (g, x, s, ep) => g.en(x, 0, 0, s, () => {
  if (ep === 'invierno') return g.w('-5,0 -3,-36 -5,-64 -20,-92|5,0 5,-40 10,-66 30,-96|-3,-46 -26,-64 -38,-84|7,-52 34,-62 44,-78|0,-66 4,-92 -4,-112|-13,-78 -30,-98|20,-80 16,-106', 5);
  const c = '0,-42 -28,-36 -48,-58 -38,-86 -12,-108 20,-102 44,-80 42,-52 18,-36'; g.w('-6,0 -4,-40|6,0 5,-40', 5); g.b(c); g.m(c, ep === 'otono' ? NAR : DIA.m); g.w(c + ' 0,-42|-16,-72 -8,-62 0,-68|12,-84 20,-74 28,-80', 5);
});
const abeto = (g, x, s) => g.en(x, 0, 0, s, () => { g.w('-5,0 -4,-22|5,0 5,-22', 5); for (const [y, e] of [[-42, .5], [-76, .4], [-106, .28]]) { g.b(`${-80 * e},${y + 42 * e}! 0,${y - 40 * e}! ${82 * e},${y + 42 * e}!`); techo(g.x, 0, y, e, DIA, { ...g.o, z: 5 }); } });
const cerca = (g, a, b) => { const n = round((b - a) / 46), P = []; for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n); P.push(`${x},0 ${x + (i % 2 ? 1 : -1)},-34`); } g.w(`${P.join('|')}|${a - 10},-25 ${(a + b) / 2},-23 ${b + 10},-25|${a - 10},-12 ${(a + b) / 2},-13 ${b + 10},-11`, 4.2); };
const vaca = (g, x, d, come) => { g.x.save(); g.x.translate(x, 0); g.x.scale(d, 1); g.w('-27,-20 -28,0|-15,-18 -14,0|19,-18 19,0|30,-20 31,0', 5); const c = '-37,-44 -12,-49 20,-47 38,-42 37,-20 18,-15 -20,-15 -36,-20'; g.b(c); g.m(c, MAR, -3, 3); g.w(c + ' -37,-44', 5);
  const h = come ? '33,-44 48,-34 57,-14 51,-6 43,-10 35,-26' : '32,-44 42,-60 56,-62 64,-50 56,-43 44,-38 36,-32'; g.b(h); g.m(h, MAR, -2, 2); g.w(h + ` ${come ? '33,-44' : '32,-44'}`, 4.6); g.w(come ? '44,-38 52,-46|40,-42 40,-52' : '46,-61 42,-71|52,-63 54,-73', 4); g.p(...(come ? [48, -24] : [52, -54]), 2.4); g.x.restore(); };
const fardo = (g, x, y) => { g.b(`o${x},${y},19,0,360`); g.m(`o${x},${y},19,0,360`, ARENA, -3, 3); g.w(`o${x},${y},19,-60,366|o${x + 1},${y},10,40,300`, 4.6); };
const palet = (g, x, n, c) => { g.w(`${x - 32},-3 ${x + 32},-3|${x - 26},-3 ${x - 26},-9|${x + 26},-3 ${x + 26},-9|${x - 32},-10 ${x + 32},-10`, 4); for (let i = 0; i < n; i++) { const y = -11 - i * 17, q = `${x - 30},${y}! ${x - 30},${y - 17}! ${x + 30},${y - 17}! ${x + 30},${y}!`; g.b(q); if (i % 2 === 0) g.m(q, c, -2, 2); g.w(`${q} ${x - 30},${y}!|${x - 10 + (i % 2) * 9},${y - 2} ${x - 10 + (i % 2) * 9},${y - 15}|${x + 11 + (i % 2) * 7},${y - 2} ${x + 11 + (i % 2) * 7},${y - 15}`, 4); } };
const HU = L('0,0 -5,-10 5,-20 14,-13 7,-6 -2,-20 8,-38 24,-42');
const humo = (x, a, b, t, p, s = 1) => { for (const d of [0, .5]) { const k = (t * .16 + d) % 1; x.save(); x.globalAlpha *= .75 * sin(PI * k); pincel(x, mueve(HU, a + 10 * k, b - 30 * k, s * (.55 + .5 * k)), { c: p.tinta, fr: p.fr, z: 3.4, b: min(1, k * 3) }); x.restore(); } };

const ESTACION = {
  horreo: { an: [-96, 96], al: 160, hace: g => g.en(0, 0, 0, 1.04, () => { g.x.translate(-130, -203); horreo(g); }) },
  arboles: { an: [-150, 160], al: 190, hace: (g, e) => { arbol(g, -88, 1.12, e.ep); abeto(g, 20, 1.18); arbol(g, 108, .86, e.ep); } },
  pinar: { an: [-130, 130], al: 190, hace: g => { abeto(g, -78, .96); abeto(g, 74, 1.06); abeto(g, 0, 1.36); } },
  castano: { an: [-90, 90], al: 170, hace: (g, e) => { arbol(g, 0, 1.45, e.ep); } },
  vacas: { an: [-190, 190], al: 90, hace: g => { vaca(g, -92, 1, 1); vaca(g, 74, -1, 0); cerca(g, -165, 165); }, vivo: (x, t, p) => { for (const [a, d] of [[-92, 1], [74, -1]]) { const r = .22 * sin(t * 1.7 + a); pincel(x, recta([0, 0], [-d * 8, 26], 12).map(([u, v], i) => [a - d * 38 + u + sin(r) * v * 1.2 - d * 3 * sin(i / 4), -42 + v]), { c: p.tinta, fr: p.fr, z: 4 }); } } },
  fardos: { an: [-80, 80], al: 70, hace: g => { fardo(g, -36, -20); fardo(g, 6, -20); fardo(g, 48, -20); fardo(g, -14, -53); fardo(g, 28, -53); } },
  cantera: { an: [-190, 170], al: 170, hace: g => { const c = '-180,0! -160,-34 -128,-66 -100,-94 -80,-92 -54,-60 -30,-30 -12,0!'; g.b(c); g.m(c, ARENA); g.w('-180,0 -160,-34 -128,-66 -100,-94 -80,-92 -54,-60 -30,-30 -12,0', 5); for (const [a, b] of [[-120, -30], [-90, -62], [-70, -28], [-100, -12], [-142, -18]]) g.p(a, b, 2.2); maquina(g.x, 'pala', -34, -192 * .86, .86, DIA); } },
  pueblo: { an: [-200, 190], al: 200, hace: g => { casita(g, -132, 104, 48, TEJA, 1); ventana(g, -158, -40); puerta(g, -128); ventana(g, -106, -40, 14); casita(g, 134, 92, 42, TEJA); ventana(g, 104, -36); puerta(g, 134, 15, 28);
    g.b('-62,0! -62,-62! -14,-92! 60,-92! 60,0!'); g.w('-60,0 -61,-60|56,0 57,-58', 4.6); g.b('-64,-58! -20,-90! 60,-90! 72,-56!'); g.m('-64,-58! -20,-90! 60,-90! 72,-56!', TEJA); g.w('-70,-56! -20,-90! 58,-90! 74,-55! -68,-56', 4.8); ventana(g, 18, -42, 13, 22);
    const t = '-44,0! -44,-132! -8,-132! -8,0!'; g.b(t); g.w('-44,0 -44,-132! -8,-132! -8,0', 4.8); g.b('-52,-130! -26,-164! 0,-130!'); g.m('-52,-130! -26,-164! 0,-130!', TEJA); g.w('-54,-130! -26,-165! 2,-130! -52,-130|-26,-166 -26,-184|-32,-178 -20,-178|-35,-98 -35,-110 -26,-117 -17,-110 -17,-98', 4.4); g.w('-26,-113 -26,-108', 3); g.b('-31,-99! -21,-99! -23,-108! -29,-108!', ORO); g.w('-32,-99 -29,-108 -23,-108 -20,-99 -32,-99', 3.4); puerta(g, -35, 18, 34); }, vivo: (x, t, p) => humo(x, -106, -118, t, p) },
  cartel: { an: [-80, 80], al: 90, hace: g => { g.w('-44,0 -44,-40|44,0 44,-40', 5); const c = '-70,-80! 70,-81! 70,-40! -70,-39!'; g.b(c); g.m(c, DIA.m, -5, 5); g.b('-64,-75! 64,-76! 64,-45! -64,-44!'); g.w(c + ' -70,-78', 5); }, tras: (x, p, e) => { x.fillStyle = p.tinta; x.textAlign = 'center'; let n = 25; do x.font = `800 ${n}px Figtree, sans-serif`; while (x.measureText(e.n).width > 118 && --n); x.fillText(e.n, 0, -60 + n * .36); } },
  obra: { an: [-84, 190], al: 110, hace: g => { g.b('-55,0! -55,-85! 55,-85! 55,0!'); g.w('-54,0 -56,-40 -55,-86|54,0 57,-44 55,-86|-55,-84 0,-82 55,-84', 5.2); ventana(g, 18, -62, 22, 22); puerta(g, -32, 24, 48); palet(g, 134, 3, TEJA); } },
  acopio: { an: [-120, 60], al: 100, hace: g => { palet(g, -72, 4, TEJA); palet(g, 10, 3, GRIS); } },
  puente: { an: [-240, 240], al: 14, ba: 128, hace: g => { const r = '-206,24 -200,62 -176,96 -120,112 -40,117 50,114 128,112 180,94 201,60 207,24'; g.m(r, AGUA, -3, 3); g.w('-212,0 -204,30 -198,62 -176,95 -122,111|212,0 205,30 200,60 180,93 130,111|-84,116 -40,118 30,115', 4.8);
    g.b('-206,1! 206,1! 206,20! 156,22 150,96! 126,97! 125,72 98,46 68,38 38,46 12,72 11,102! -11,102! -12,72 -38,46 -68,38 -98,46 -125,72 -126,97! -150,96! -156,22 -206,20!'); g.m('-206,2! 206,2! 206,18! -206,18!', GRIS, 0, 0); g.w('-150,96 -152,58 -156,24|150,96 152,58 156,24|-126,97 -125,72 -98,46 -68,38 -38,46 -12,72 -11,102|126,97 125,72 98,46 68,38 38,46 12,72 11,102|-204,20 0,21 204,20', 4.8); g.w('-148,34 -138,34|-150,50 -141,50|-7,32 6,32|138,34 148,34|140,52 149,52|-5,46 5,46|-104,30 -94,30|88,30 98,30', 3.4); },
    vivo: (x, t, p) => { for (const [a, b, l] of [[-104, 78, 40], [-78, 94, 40], [36, 80, 42], [54, 96, 40], [-186, 74, 22], [164, 72, 20]]) pincel(x, Array.from({ length: 16 }, (_, i) => [a + i * l / 15 + 4 * sin(t * .8 + b), b + 2.4 * sin(i / 2.2 + t * 2.2)]), { c: p.tinta, fr: p.fr, z: 3.4 }); } },
};
const HECHAS = new Map, trazos = e => { const k = e.k + (e.ep || ''); let D = HECHAS.get(k); if (!D) HECHAS.set(k, D = apuntado(x => { x.lineJoin = 'round'; ESTACION[e.k].hace(pluma(x), e); })); return D; };

/* ── El cielo: a qué hora sale y se pone el sol en Boal, y la luna que hay hoy ── */
export function sol(d) {
  const N = floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), G = PI / 180, de = -23.44 * cos(2 * PI / 365 * (N + 10)), B = 2 * PI / 364 * (N - 81), ec = 9.87 * sin(2 * B) - 7.53 * cos(B) - 1.5 * sin(B), ha = Math.acos((sin(-.833 * G) - sin(43.43 * G) * sin(de * G)) / (cos(43.43 * G) * cos(de * G))) / G / 15, m = 12 + 6.82 / 15 - ec / 60 - d.getTimezoneOffset() / 60;
  return { sale: m - ha, pone: m + ha };
}
const horaDe = d => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
export const esNoche = d => { const h = horaDe(d), s = sol(d); return h < s.sale - .35 || h > s.pone + .35; };
/* Cuánto hay de amanecer o de atardecer, de 0 a 1 */
export const alba = d => { const h = horaDe(d), s = sol(d); return max(0, 1 - min(abs(h - s.sale - .1), abs(h - s.pone + .1)) / .8); };
const faseLuna = d => ((d / 864e5 - 10962.76) / 29.530588 % 1 + 1) % 1;
const RAY = Array.from({ length: 11 }, (_, i) => i / 11 * 2 * PI);
function astro(x, W, p, d, noche, t, hor) {
  const h = horaDe(d), s = sol(d), o = { c: p.tinta, fr: p.fr }, larga = 24 - (s.pone - s.sale), u = noche ? ((h - s.pone + 24) % 24) / larga : (h - s.sale) / (s.pone - s.sale), X = W * lerp(.1, .9, u), al = c01(min(u, 1 - u) / max(.15, (W * .4 - 350) / (W * .8))), Y = lerp(hor - 20, 50, sin(al * PI / 2)), C = curva('o0,0,25,0,360');
  x.save(); x.translate(X, Y);
  if (!noche) { mancha(x, C.map(q => [q[0] - 4, q[1] + 4]), ORO); pincel(x, L('o0,0,25,-70,352'), { ...o, z: 4.6 }); x.rotate(t * .035); for (const [i, a] of RAY.entries()) { const r = 36 + 2 * sin(t * 1.6 + i * 2); pincel(x, recta([cos(a) * r, sin(a) * r], [cos(a) * (r + 11), sin(a) * (r + 11)], 8), { ...o, z: 4 }); } }
  else { const f = faseLuna(d), R = 25, q = cos(2 * PI * f), P = [], lado = f < .5 ? 1 : -1; for (let i = 0; i <= 24; i++) { const a = -PI / 2 + PI * i / 24; P.push([lado * R * cos(a), R * sin(a)]); } for (let i = 24; i >= 0; i--) { const a = -PI / 2 + PI * i / 24; P.push([lado * R * q * cos(a), R * sin(a)]); } mancha(x, C, p.papel, 1, 1); mancha(x, P, ORO); pincel(x, L('o0,0,25,-70,352'), { ...o, z: 4.6 }); }
  x.restore();
}
const EST = Array.from({ length: 34 }, (_, i) => { const a = sin(i * 91.7) * 43758.5, b = sin(i * 217.3) * 24634.6; return [a - floor(a), b - floor(b), i % 6 === 0 ? 1 : 0, i]; });
const estrellas = (x, W, hor, p, t) => { for (const [a, b, g, i] of EST) { x.save(); x.globalAlpha *= .45 + .4 * sin(t * (.7 + i % 5 * .23) + i * 2); const X = a * W, Y = 14 + b * (hor - 70); if (g) { pincel(x, recta([X, Y - 8], [X, Y + 8], 7), { c: p.tinta, z: 3.2 }); pincel(x, recta([X - 8, Y], [X + 8, Y], 7), { c: p.tinta, z: 3.2 }); } else punto(x, X, Y, 1.7, p.tinta); x.restore(); } };
const NUB = ['0,0 6,-22 30,-26 44,-46 76,-44 90,-26 118,-28 130,-8 122,4', '0,0 8,-18 32,-20 50,-36 76,-26 96,-24 104,-4'], NUL = NUB.map(L), NUC = NUB.map(curva);
const nubes = (x, W, p, t, n, lluvia) => { for (let i = 0; i < n; i++) { const s = [.66, .68, .5, .56][i % 4], v = 5 + i * 2.2, a = ((i * 401.3 + t * v) % (W + 320)) - 190, y = [30, 368, 66, 388][i % 4], q = i % 2; x.save(); x.translate(a, y); x.scale(s, s); mancha(x, [...NUC[q], [q ? 100 : 118, 8], [2, 8]], p.papel, 1, 1); if (lluvia > 0) { x.save(); x.globalAlpha *= lluvia; mancha(x, NUC[q].map(z => [z[0] - 4, z[1] + 6]), p.osc ? '#33475A' : '#C3D2E0'); x.restore(); } pincel(x, NUL[q], { c: p.tinta, fr: p.fr, z: 4.4 }); pincel(x, recta([8, 9], [q ? 92 : 112, 8], 20), { c: p.tinta, fr: p.fr, z: 3.8 }); x.restore(); } };

/* ── Los montes: dos cordales que se repiten y van más despacio cuanto más lejos ── */
const LM = 2400, monte = (b, A) => u => -(b + A.reduce((s, [a, n, f]) => s + a * (.5 + .5 * sin(2 * PI * n * u / LM + f)), 0));
const MONTES = [{ v: .16, al: 214, f: monte(104, [[58, 2, .4], [30, 5, 1.9], [11, 11, .7]]), z: 3.2, ln: .42, ma: .34 }, { v: .42, al: 128, f: monte(24, [[52, 3, 2.2], [22, 7, .3], [7, 17, 2.1]]), z: 3.8, ln: .62, ma: .62 }];
const MOLINOS = [330, 452, 560, 1360, 1476, 1610, 2010];
/* Un lienzo aparte con algo ya dibujado, para no volver a hacerlo en cada fotograma */
const plancha = (w, h, k, pinta) => { const e = document.createElement('canvas'); e.width = Math.ceil(w * k - .01); e.height = Math.ceil(h * k - .01); const x = e.getContext('2d'); x.scale(k, k); x.lineJoin = 'round'; pinta(x); return e; };
/* Pega una plancha en X, Y sin escalarla ni medio píxel: es lo que más cuesta en un aparato lento */
const pega = (x, e, X, Y) => { const m = x.getTransform(), a = round(m.a * X + m.e), b = round(m.d * Y + m.f); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(e, a, b); x.setTransform(m); };
const trozo = (m, i, k, p) => { const a = i * LM / 2, w = LM / 2; return plancha(round(w * k) / k, m.al + 4, k, x => { x.translate(-a, m.al); const P = []; for (let u = a - 24; u <= a + w + 24; u += 6) P.push([u, m.f(u)]); const g = x.createLinearGradient(0, -m.al, 0, 0); g.addColorStop(0, p.m); g.addColorStop(1, p.m + '00'); x.globalAlpha = m.ma; x.fillStyle = g; x.beginPath(); x.moveTo(a - 30, 0); for (const [u, v] of P) x.lineTo(u - 6, v + 7); x.lineTo(a + w + 30, 0); x.fill(); x.globalAlpha = m.ln; pincel(x, P, { c: p.tinta, z: m.z, punta: 0 }); }); };

/* ── El reloj ── */
/* Letra muy fina (Andrés, 30/12/2026): Urbanist Thin, solo las cifras (`fuentes/reloj.woff2`). Cada una se escribe y se borra sola: se va
   destapando por el camino que haría el lápiz (las cifras a pincel de `album.js`), y ese camino se ajusta a lo que mide la letra */
export const LETRA = '100 226px RelojCF, Figtree';
const ALTO = 160, SEP = 20, CAMINO = Object.fromEntries(Object.entries(CIF).map(([c, s]) => { const T = s.split('|').map(L), P = T.flat(), X = P.map(q => q[0]), Y = P.map(q => q[1]), a = min(...X), b = min(...Y), w = max(...X) - a, h = max(...Y) - b; return [c, T.map(l => l.map(q => [(q[0] - a) / w, (q[1] - b) / h]))]; }));
const mide = (x, c) => { x.font = LETRA; x.textAlign = 'left'; const m = x.measureText(c), a = m.actualBoundingBoxLeft; return { a, w: m.actualBoundingBoxRight + a, h: m.actualBoundingBoxAscent }; };
let TAPA; function pintaCifra(x, c, X, Y, p, b, a) {
  const m = mide(x, c), pinta = (y, u, v) => { y.font = LETRA; y.textAlign = 'left'; y.fillStyle = p.tinta; y.fillText(c, u + m.a, v + ALTO); }; if (b >= 1 && a <= 0) return pinta(x, X, Y); if (b <= 0 || a >= 1) return;
  const M = x.getTransform(), k = M.a, G = 26, T = CAMINO[c], n = T.reduce((s, l) => s + l.length, 0), y = (TAPA ||= document.createElement('canvas')).getContext('2d'); TAPA.width = (m.w + 2 * G) * k; TAPA.height = (ALTO + 2 * G) * k; y.setTransform(k, 0, 0, k, G * k, G * k);
  y.lineWidth = 34; y.lineCap = y.lineJoin = 'round'; let i = 0; for (const l of T) { const u = floor(c01((a * n - i) / l.length) * (l.length - 1)), v = floor(c01((b * n - i) / l.length) * (l.length - 1)); i += l.length; if (v <= u) continue; y.beginPath(); for (let j = u; j <= v; j++) y.lineTo(l[j][0] * m.w, l[j][1] * ALTO); y.stroke(); }
  y.globalCompositeOperation = 'source-in'; pinta(y, 0, 0); x.drawImage(TAPA, X - G, Y - G, TAPA.width / k, TAPA.height / k);
}

const SITIOS = ['Boal', 'Doiras', 'Serandinas', 'Villayón', 'Arbón', 'Oneta', 'Navia', 'Coaña', 'Illano', 'Tapia'];
const CAMPO = ['horreo', 'arboles', 'pinar', 'castano', 'vacas', 'fardos', 'cantera', 'puente'];

/* El mundo. pinta(x, W, H, dt, k, { d, p, noche, tienda, fiesta }): W y H, lo que se ve, en sus medidas; k, píxeles por medida */
export function crea(im) {
  let X = 0, v = 0, off = .54, t = 0, tm = 0, modo = 'sale', lleno = true, E = [], fin = 0, para = 0, tejas = null, pita = -9, sitios = [], ultimo = '', PL = null, clave = '', lluvia = 0, prox = 95;
  const cif = [];
  const pone = (k, x, m = {}) => { const e = { k, x, t: null, ...m }; E.push(e); return e; };
  const pon1 = (k, ep, hueco) => { const [a, b] = ESTACION[k].an, x = fin + hueco - a; fin = x + b; return pone(k, x, { ep: /arbol|castano/.test(k) ? ep : '' }); };
  const elige = n => { const o = []; while (o.length < n) { const k = uno(CAMPO); if (k !== ultimo && !o.includes(k)) { o.push(k); ultimo = k; } } return o; };
  const vaObra = ep => { for (const k of elige(4)) pon1(k, ep, azar(70, 150)); if (!sitios.length) sitios = [...SITIOS].sort(() => random() - .5); pon1('cartel', ep, 110).n = sitios.pop(); pon1('pueblo', ep, 60); const o = pon1('obra', ep, 420); para = o.x - LARGO - 122; tejas = o; };
  const vaTienda = ep => { for (const k of elige(4)) pon1(k, ep, azar(70, 150)); pon1('acopio', ep, 170); fin += 170; const s = pone('tienda', fin); fin += 480; para = s.x + 262; };
  const empieza = ep => { pone('acopio', -262 - 256); pone('tienda', -262); fin = 330; vaObra(ep); };

  const camion = (x, p, o, bota) => {
    if (p.osc && v > 4) { const g = x.createLinearGradient(X + LARGO, 0, X + LARGO + 230, 0); g.addColorStop(0, 'rgba(243,203,98,.42)'); g.addColorStop(1, 'rgba(243,203,98,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(X + LARGO - 4, -34); x.lineTo(X + LARGO + 230, -66); x.lineTo(X + LARGO + 230, 0); x.lineTo(X + LARGO - 4, -18); x.fill(); }
    const w = P => P.map(([a, b]) => [X + a * M, b * M - bota]); papel(x, w([[0, -16], [8, -54], [178, -54], [186, -44], [197, -70], [203, -88], [232, -93], [246, -80], [260, -46], [267, -28], [266, -12], [20, -12]]), p.papel); mancha(x, w([[190, -46], [198, -72], [206, -88], [232, -91], [243, -82], [259, -45], [266, -28], [264, -14], [190, -14]]).map(q => [q[0] - 3, q[1] + 3]), p.m); papel(x, w([[216, -76], [235, -76], [249, -47], [215, -46]]), p.osc && v < 4 && modo !== 'duerme' ? '#C99A35' : p.papel);
    for (const a of [56, 230]) { const c = [X + a * M, -14 * M]; x.beginPath(); x.arc(c[0], c[1], 14, 0, 7); x.fillStyle = p.papel; x.fill(); } pincel(x, mueve(CAMION, X, -bota, M), { ...o, z: 5.4 }); for (const a of [56, 230]) { const r = X / 14; punto(x, X + a * M + 6 * cos(r), -14 * M + 6 * sin(r), 2.6, p.tinta); }
  };
  const conTejado = (x, cx, cy, r, bl, p, o, fi) => { const R = tejado(cx, cy, S, r); R.a.d = bl; R.b.d = -bl; for (const q of 'ba') papelTejado(x, R[q], q, p); pon(x, R, p, { ...o, z: 5.2 }); if (fi) { x.save(); x.translate(cx, cy); x.rotate(r); x.translate(12, -128 * S - 3); gorro(x, 'suelto', fi, 99, p); x.restore(); } };
  const dice = (x, s, p) => { const h = t - pita; if (h < 0 || h > 1.5) return; x.save(); x.globalAlpha *= 1 - seg(h, 1.2, 1.5); const e = .7 + .3 * pasate(seg(h, 0, .25)); x.translate(X + LARGO + 6, -108); x.rotate(-.06); x.scale(e, e); x.fillStyle = p.tinta; x.font = '800 24px Figtree, sans-serif'; x.textAlign = 'center'; x.fillText(s, 0, 0); x.restore(); for (const [b, a] of [[-62, -.45], [-46, -.05], [-30, .35]]) pincel(x, Array.from({ length: 8 }, (_, i) => [X + LARGO + 12 + cos(a) * i * 2.6, b + sin(a) * i * 2.6]), { c: p.tinta, fr: p.fr, z: 4.2, b: suave(seg(h, .02, .2)), a: suave(seg(h, 1, 1.3)) }); };

  function mueveTodo(dt, abierta, ep) {
    t += dt; tm += dt; const pasa = m => { modo = m; tm = 0; };
    if (modo === 'sale') { if (abierta !== 'abierta') pasa('duerme'); else if (tm > 1.9 && pita < t - 8) pita = t; if (tm > 2.7) pasa('ruta'); }
    else if (modo === 'duerme') { if (abierta === 'abierta') { lleno = true; pasa('sale'); } }
    else if (modo === 'ruta') { const d = para - X; v = min(v + 42 * dt, 100, Math.sqrt(max(0, 2 * 50 * d)) + 1.5); X = min(para, X + v * dt); if (d < .6) { v = 0; X = para; if (lleno) pasa('deja'); else pasa('coge'); } }
    else if (modo === 'deja') { if (tm > 3.75 && lleno) { lleno = false; tejas.puesto = t; } if (tm > 5.3 && pita < t - 6) pita = t; if (tm > 6.1) { vaTienda(ep); pasa('ruta'); } }
    else if (modo === 'coge') { if (tm > 3.3 && !lleno) lleno = true; if (tm > 5) { vaObra(ep); pasa('sale'); tm = 1.4; } }
    const meta = modo === 'ruta' && (lleno ? X > para - 60 || v > 30 : para - X > 620) || modo === 'deja' ? .27 : .54; off += (meta - off) * min(1, dt * .55);
    if (E.length > 26) E = E.filter(e => e.x > X - 2600);
    if (t > prox) { lluvia = min(1, lluvia + dt * .3); if (t > prox + 34) { prox = t + azar(150, 330); } } else lluvia = max(0, lluvia - dt * .25);
  }

  return {
    pinta(x, W, H, dt, k, { d, p, noche, abierta, fiesta, quieto }) {
      const ep = EPOCA(d), alto = H - 760, Y0 = H - 138 - max(0, alto) * .3, o = { c: p.tinta, fr: p.fr }, nieva = /navidad|nochevieja|reyes/.test(fiesta || '');
      if (!E.length) { empieza(ep); if (quieto) t = 99; } const q0 = `${k.toFixed(3)}${p.osc}`; if (q0 !== clave) { clave = q0; PL = MONTES.map(() => []); for (const e of E) e.hecho = null; }
      mueveTodo(dt, abierta, ep); const ent = quieto ? 9 : t, cam = X - W * off, ton = { ...tono(p), [DIA.papel]: p.papel, ...(p.osc ? NOCHE : {}) };
      x.save();
      /* cielo */
      const hor = Y0 - 120, LT = round(LM / 2 * k) / k, montes = MONTES.map((m, i) => ((cam * m.v + i * 700) % (2 * LT) + 2 * LT) % (2 * LT)); x.save(); x.beginPath(); x.moveTo(-9, -9); for (let u = -10; u <= W + 20; u += 10) x.lineTo(u, Y0 + MONTES[0].f(u + montes[0]) + 1); x.lineTo(W + 20, -9); x.clip(); if (noche) estrellas(x, W, hor, p, t); x.save(); x.globalAlpha *= suave(seg(ent, .3, 1)) * (1 - .9 * lluvia); astro(x, W, p, d, noche, t, hor); x.restore(); x.save(); x.globalAlpha *= suave(seg(ent, .3, 1)); if (!noche || lluvia) nubes(x, W, p, t + 60, lluvia ? 4 : 2, lluvia); x.restore(); x.restore();
      x.translate(0, Y0);
      MONTES.forEach((m, i) => { const c = montes[i]; x.save(); x.globalAlpha *= suave(seg(ent, .2 + i * .2, 1.1 + i * .2)); for (let j = floor(c / LT); j * LT < c + W; j++) { const n = j % 2; pega(x, PL[i][n] ||= trozo(m, n, k, p), j * LT - c, -m.al); }
        if (!i) for (const a of MOLINOS) for (const z of [0, 2 * LT]) { const X1 = a + z - c; if (X1 < -60 || X1 > W + 60) continue; const y = m.f(a) + 3, g = t * .9 + a, C = { c: p.tinta, z: 3 }; x.save(); x.globalAlpha *= .62; pincel(x, recta([X1, y], [X1 + 1, y - 62], 16), C); for (let w = 0; w < 3; w++) { const b = g + w * 2 * PI / 3; pincel(x, recta([X1 + 1 + 3 * cos(b), y - 63 + 3 * sin(b)], [X1 + 1 + 31 * cos(b), y - 63 + 31 * sin(b)], 12), { ...C, z: 3.4 }); } punto(x, X1 + 1, y - 63, 2.6, p.tinta); x.restore(); } x.restore(); });
      x.translate(-cam, 0);
      /* lo del camino: se dibuja solo al entrar por la derecha */
      const orden = E.filter(e => { const a = ESTACION[e.k]?.an || [-160, 160]; return e.x + a[1] > cam - 30 && e.x + a[0] < cam + W + 30; });
      for (const e of orden) {
        if (e.k === 'tienda') { e.t ??= t; const h = quieto ? 9 : t - e.t - .15, s = S * 1.25, R = tejado(e.x, -149, s); pon(x, R, p, { ...o, z: 5.8 }, { b: suave(seg(h, 0, .7)), m: suave(seg(h, .3, 1)) }); const n = pasate(seg(h, .6, 1)); if (n > 0) { x.save(); x.beginPath(); x.rect(e.x - 200, -90, 400, 90); x.clip(); x.drawImage(p.osc ? im.claro : im.palabra, e.x - 141, -59 * n - 2, 282, 58.7); x.restore(); } continue; }
        const D = trazos(e), A = ESTACION[e.k], [a, b] = A.an; if (e.t == null) { const dentro = e.x + a * .3 - cam; if (dentro < W - 30 || quieto) e.t = t + (t < .2 ? .25 + max(0, dentro) / W * .7 : 0); else continue; }
        const h = quieto ? 99 : t - e.t; x.save(); x.translate(e.x, 0);
        if (h < D.t + .1) { repite(x, D, h, { fr: p.fr, tono: ton }); if (A.tras) { x.globalAlpha *= seg(h, D.t * .6, D.t); A.tras(x, p, e); } }
        else { const ba = A.ba || 12; e.hecho ||= plancha(b - a + 28, A.al + ba + 14, k, y => { y.translate(14 - a, A.al + 14); repite(y, D, 99, { tono: ton }); A.tras?.(y, p, e); }); pega(x, e.hecho, a - 14, -A.al - 14); }
        const w = suave(seg(h, D.t, D.t + .6)); if (A.vivo && w > 0) { x.save(); x.globalAlpha *= w; A.vivo(x, t, p, e); x.restore(); }
        x.restore(); if (e.puesto != null) { const g = t - e.puesto; conTejado(x, e.x, -119.5 + 4 * muelle(g, 2.4, 7), 0, .12 * muelle(g, 2.2, 6), p, o, fiesta); if (g < .6) rayos(x, e.x, -114, 92, 116, g, { ...o, z: 5 }, [-2.95, -2.5, -2.05, -1.1, -.62, -.18]); if (g > 1.6) humo(x, e.x + 38, -182, g, p, 1.1); }
      }
      /* el suelo: una sola línea, con sus matas */
      const s0 = suave(seg(ent, 0, 1)), a0 = floor((cam - 20) / 8) * 8, P = []; for (let u = a0; u <= cam + W * s0 + 16; u += 8) P.push([u, 1.3 * sin(u / 61) + .9 * sin(u / 23)]);
      if (P.length > 3) { pincel(x, P, { c: p.tinta, z: 5, punta: 0 }); for (let i = floor(cam / 170); i * 170 < cam + W * s0; i++) { const r = abs(sin(i * 78.2) * 4375.5) % 1, u = i * 170 + r * 120, y = 20 + r * 74; if (E.some(e => e.k === 'puente' && abs(e.x - u) < 250)) continue; for (const [a, b] of [[-7, -11], [0, -15], [7, -10]]) pincel(x, recta([u + a * .4, y], [u + a, y + b], 7), { c: p.tinta, z: 3.4 }); } }
      /* el camión */
      const ce = .9 + .3 * sin(t * 1.3), bot = v > 3 ? 1.5 * abs(sin(t * 11)) * min(1, v / 60) : modo === 'duerme' ? ce : .5 * abs(sin(t * 14)), en = quieto ? 1 : suave(seg(t, .1, .7)), C = carga(X, 0, M, S);
      x.save(); x.globalAlpha *= en; if (!quieto) x.translate(-60 * (1 - frena(seg(t, .1, 1))), 0);
      if (modo === 'deja') {
        const B = [X + 181 * M, -100 * M], hx = tejas.x, ax = 22.5 * S, ay = -88 * S, cu = 24, P0 = [C[0] + ax, C[1] + ay - cu], P1 = [hx + ax, -119.5 + ay - cu], n = suave(seg(tm, .4, 1.2)), kk = medio(seg(tm, 1.45, 3.75)), f = suave(seg(tm, 4.2, 5)), T = tm < 1.45 ? [lerp(B[0] + 8, P0[0], n), lerp(B[1] - 8, P0[1], n)] : [lerp(P0[0], P1[0], kk), lerp(P0[1], P1[1], kk) - 104 * sin(PI * kk) ** .9], F = [lerp(T[0], B[0] + 8, f), lerp(T[1], B[1] - 8, f)], bal = tm > 1.45 && lleno ? -.16 * sin(PI * 2 * kk) * (1 - kk * .4) : 0;
        const g = [T[0] + cu * sin(-bal), T[1] + cu * cos(bal)]; camion(x, p, o, bot); const ap = suave(seg(tm, .2, .5)), va = 1 - suave(seg(tm, 4.9, 5.2)); x.save(); x.globalAlpha *= va; pincel(x, recta([B[0], -50 * M], B, 16), { ...o, z: 7.5, b: ap }); if (n > 0) { pincel(x, recta(B, F, 40), { ...o, z: 4.8 }); pincel(x, recta(B, [lerp(B[0], F[0], .58), lerp(B[1], F[1], .58)], 26), { ...o, z: 8.5 }); punto(x, B[0], B[1], 5, p.tinta); } x.restore(); if (lleno) { const s = sin(bal), c = cos(bal); conTejado(x, tm > 1.45 ? g[0] - (ax * c - ay * s) : C[0], tm > 1.45 ? g[1] - (ax * s + ay * c) : C[1] - bot, bal, 0, p, o, fiesta); }
        if (n > 0) { x.save(); x.globalAlpha *= va; const G2 = lleno && tm > 1.2 ? g : [F[0], F[1] + 13]; pincel(x, recta(F, G2, 10), { ...o, z: 3.4 }); punto(x, G2[0], G2[1], 3.4, p.tinta); x.restore(); }
      } else if (modo === 'coge') {
        const kk = frena(seg(tm, .1, 1.7)), sale = acel(seg(tm, 3.6, 5)), up = suave(seg(tm, 1.2, 2.3)), ba = suave(seg(tm, 2.8, 3.3)), rx = lerp(C[0] - 720, C[0], kk) - 700 * sale, h = lerp(-16, C[1] + 60 - 18, up) + 18 * ba + 8 * suave(seg(tm, 3.35, 3.6)) + (-24 - (C[1] + 60)) * suave(seg(tm, 3.8, 4.8)), mx = rx - 98, s = 1.12, tr = tm < 1.7 || sale ? sin(t * 24) : 0;
        x.save(); x.translate(mx, 0); x.scale(-1, 1); for (const a of [0, 12]) pincel(x, recta([a, min(-96, h - 46)], [a + 1, -8], 40), { ...o, z: 5 }); maquina(x, 'toro', -95 * s + 4, -188 * s - tr, s, p); x.restore(); camion(x, p, o, bot); if (!lleno) conTejado(x, rx, h - 60, .02 * muelle(tm - 1.6, 2, 4), .02 * tr, p, o, fiesta); else conTejado(x, C[0], C[1] - bot + 3 * muelle(tm - 3.3, 2.4, 7), 0, .1 * muelle(tm - 3.3, 2.2, 6), p, o, fiesta); pincel(x, recta([mx - 2, h + 1], [mx + 118, h + 2], 40), { ...o, z: 5.6 });
      } else { camion(x, p, o, bot); if (lleno) conTejado(x, C[0], C[1] - bot, 0, v > 3 ? .012 * sin(t * 13) : 0, p, o, fiesta); }
      dice(x, '¡Pi, pi!', p);
      if (modo === 'duerme') for (const [i, a, c] of [[0, 0, 0], [1, 20, -20]]) { const z = (t * .3 + i * .45) % 1; x.save(); x.globalAlpha *= sin(PI * z); pincel(x, mueve(ZZ, X + LARGO - 26 + a + 8 * z, -104 + c - 16 * z, 1.5 - i * .3), { ...o, z: 4 }); x.restore(); }
      x.restore(); x.restore();
      /* delante de todo: lluvia fina, nieve o hojas */
      if (nieva) for (const [a, b, , i] of COPO) punto(x, ((a * W + 14 * sin(t * .7 + i) - cam * .25) % W + W) % W, ((b + t * (.035 + i % 5 * .008)) % 1) * (Y0 + 30), 2 + i % 3, p.osc ? '#EDF0EC' : '#A9C6B7');
      else if (lluvia > 0) { x.save(); x.globalAlpha *= .5 * lluvia; for (const [a, b, , i] of COPO) { const y = ((b + t * (.5 + i % 4 * .05)) % 1) * Y0, X1 = ((a * W + y * .16 - cam * .5) % W + W) % W; pincel(x, recta([X1, y], [X1 + 2.4, y + 15], 5), { c: p.tinta, z: 3 }); } x.restore(); }
      /* el reloj, y debajo el día */
      const hh = String(d.getHours()), mm = String(d.getMinutes()).padStart(2, '0'), N = [...hh, ':', ...mm], an = N.map(c => (c === ':' ? 10 : mide(x, c).w)), hu = N.map((c, i) => (i ? c === ':' || N[i - 1] === ':' ? 28 : c === '1' && N[i - 1] === '1' ? SEP * 1.7 : SEP : 0)), tot = an.reduce((s, w, i) => s + w + hu[i], 0), Y = 116 + max(0, alto) * .34; let u = W / 2 - tot / 2; if (cif.length !== N.length) cif.length = 0;
      N.forEach((c, i) => { u += hu[i]; let q = cif[i]; if (!q) q = cif[i] = { c, x: u - W / 2, t: quieto ? -9 : t + .25 + i * .16 }; if (q.c !== c) { q.antes = q.c; q.c = c; q.t = quieto ? -9 : t; }
        /* al cambiar una cifra, las demás se corren despacio */ q.x += (u - W / 2 - q.x) * (quieto ? 1 : min(1, dt * 6)); const X1 = W / 2 + q.x; u += an[i];
        if (c === ':') { const f = seg(t - q.t, 0, .3); for (const y of [.32, .72]) punto(x, X1 + 5, Y + y * ALTO, 5 * f, p.osc ? p.a : p.b); return; }
        const h = quieto ? 9 : t - q.t; if (q.antes && h < .55) pintaCifra(x, q.antes, X1, Y, p, 1, suave(seg(h, 0, .5))); else pintaCifra(x, c, X1, Y, p, suave(seg(h - (q.antes ? .5 : 0), 0, .8)), 0); });
      const f = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''); x.globalAlpha *= suave(seg(ent, 1.1, 1.7)) * .8; x.fillStyle = p.tinta; x.textAlign = 'center'; x.font = '400 27px Figtree, sans-serif'; x.fillText(f[0].toUpperCase() + f.slice(1), W / 2, Y + ALTO + 52); x.globalAlpha = 1;
    },
    duerme: () => modo === 'duerme', lento: () => modo === 'duerme' && t > 4,
  };
}
const ZZ = L('0,0 9,-1! 1,10! 11,9'), COPO = Array.from({ length: 44 }, (_, i) => { const a = sin(i * 127.1) * 43758.5, b = sin(i * 311.7) * 24634.6; return [a - floor(a), b - floor(b), 0, i]; });
const A0 = [[1, 165], [168, 0], [212, 44], [1, 255]], B0 = [[218, 54], [334, 166], [334, 255], [175, 97]], CE = { a: null, b: null };
/* El tejado tapa lo que tiene detrás: papel con su forma, debajo del verde */
function papelTejado(x, q, k, p) { const P = k === 'a' ? A0 : B0; if (!CE[k]) { let a = 0, X = 0, Y = 0; P.forEach((u, i) => { const w = P[(i + 1) % 4], c = u[0] * w[1] - w[0] * u[1]; a += c; X += (u[0] + w[0]) * c; Y += (u[1] + w[1]) * c; }); CE[k] = [X / 3 / a, Y / 3 / a]; } const c = cos(q.r) * q.s, n = sin(q.r) * q.s; papel(x, P.map(u => { const a = u[0] - CE[k][0], b = u[1] - CE[k][1]; return [q.x + a * c - b * n, q.y + a * n + b * c]; }), p.papel); }
