// Javi, el asistente (31/12/2026): su cara, dibujada con el mismo pincel que las pegatinas. Andrés veía el icono de antes «muy frío» y quería
// «algo de personalidad»; eligió este personaje entre tres. Se mueve solo: parpadea, mira a los lados, ladea la cabeza y estira la oreja para
// oír, levanta la ceja si lo está pensando, abre la boca con el volumen de la voz, sonríe cuando algo queda apuntado y, si nadie le habla, se
// echa a dormir en las pacas de paja (`pacas`; Andrés, 31/12/2026).
// Al contestar se le escurren las gafas y se las sube con el dedo (`GAFAS`): «un gesto muy suyo» (Andrés, 31/12/2026).
// Gestos: calma · oye · piensa · habla · duerme, y encima `alegre`. En pequeño (menos de 90) va simplificado y con el pincel más gordo.
import { html, useRef, useEffect } from '../nucleo.js';
import { L, pincel, lerp, c01, seg, suave, muelle, pasate } from '../tejado/trazo.js';
import { mancha } from '../tejado/piezas.js';

const TAU = Math.PI * 2, sen = Math.sin;
/* Azar siempre igual para cada número */
const az = n => { const v = sen(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/* Parpadea cada tres o cuatro segundos, y a veces dos seguidas. 0 abierto · 1 cerrado */
export const parpadea = t => { const n = Math.floor(t / 3.4), u = t - n * 3.4 - .6 - az(n) * 1.6, g = v => (v < 0 || v > .2 ? 0 : sen(v / .2 * Math.PI)); return Math.max(g(u), az(n + 9) > .66 ? g(u - .3) : 0); };
/* Hacia dónde mira cuando no pasa nada: se queda un rato y cambia de golpe, como los ojos de verdad */
const mira = t => { const n = Math.floor(t / 2.3), p = k => [[0, 0], [-1, .1], [.9, -.1], [0, 0], [-.6, .5], [0, 0]][Math.floor(az(k) * 6)], a = p(n - 1), b = p(n), k = suave(seg(t - n * 2.3, 0, .16)); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
const elipse = (x, cx, cy, rx, ry, c, r = 0) => { x.beginPath(); x.ellipse(cx, cy, Math.max(.1, rx), Math.max(.1, ry), r, 0, TAU); x.fillStyle = c; x.fill(); };
const cache = {}, lin = k => cache[k] || (cache[k] = L(k));
const pinta = (x, k, o, m) => pincel(x, m ? m(lin(k)) : lin(k), o);

const arco = (cx, cy, w, h) => Array.from({ length: 15 }, (_, i) => { const u = i / 7 - 1; return [cx + u * w, cy + h * (1 - u * u)]; });
/* Un ojo: óvalo de tinta con su brillo. ale: contento (se vuelve un arco). due: dormido */
function ojo(x, cx, cy, rx, ry, o, { cierra = 0, ale = 0, due = 0, br = 1 }) {
  const cerrado = Math.max(ale, due);
  if (cerrado > .5) { const h = ale >= due ? -ry * .85 : ry * .5, y = cy + (ale >= due ? ry * .45 : 0); return pincel(x, arco(cx, y, rx * 1.35, h), { ...o, z: o.z * .84 }); }
  const k = 1 - Math.max(cierra, cerrado * 2) * .92; elipse(x, cx, cy, rx * (1 + .12 * (1 - k)), ry * k, o.c); if (br && k > .5) elipse(x, cx + rx * .26, cy - ry * .36, rx * .3, ry * .22, o.papel);
}
/* Rayas de «te oigo»: crecen con la voz */
function ondas(x, t, cx, cy, o, a, niv) { x.save(); x.globalAlpha *= a; for (const [i, d] of [[0, 0], [1, 13]]) { const k = c01(niv * 1.6 - i * .35 + .25); pincel(x, L(`${cx + 6 - d},${cy - 12 - i * 7 * k} ${cx - d - 2},${cy} ${cx + 6 - d},${cy + 12 + i * 7 * k}`), { ...o, z: o.z * .62 * (.5 + .5 * k), c: o.verde }); } x.restore(); }
function zetas(x, t, cx, cy, o, a) { for (let i = 0; i < 2; i++) { const u = (t * .34 + i / 2) % 1, s = .6 + u * .7; x.save(); x.globalAlpha *= sen(u * Math.PI) * a; x.translate(cx + u * 18 + 4 * sen(u * 7), cy - u * 30); x.scale(s, s); pinta(x, '-8,-8! 8,-9! -8,9! 9,8!', { ...o, z: o.z * .72 / s, c: o.fuera }); x.restore(); } }

/* ── Colocarse las gafas ── Se le escurren hasta la punta de la nariz, sube la mano, las empuja con el dedo por el puente y la baja. En segundos */
export const GAFAS = 1.75;
const gafas = u => { if (!(u >= 0 && u < GAFAS)) return null; const sube = suave(seg(u, .6, .95)); return { cae: 15 * suave(seg(u, 0, .42)) * (1 - sube) - 2.2 * sen(seg(u, .93, 1.2) * Math.PI), mano: suave(seg(u, .18, .56)) * (1 - suave(seg(u, 1.22, GAFAS))), ojos: suave(seg(u, .08, .3)) * (1 - sube), guino: sen(seg(u, .6, 1) * Math.PI) }; };
/* La punta del dedo está en 0,0; el brazo baja hacia la derecha */
const MANO = '-1,33 -6,20 -7,8 -5,0 0,-4 5,-1 7,8 9,19 17,16 26,18 34,24 39,34 39,46 41,60 52,84 70,122 78,150 40,150 32,118 20,88 9,68 -1,57 -5,45 -1,33';
function mano(x, k, y, o) {
  x.save(); x.translate(1 + 34 * (1 - k), y + 118 * (1 - k)); x.rotate(.34 * (1 - k)); x.scale(1.14, 1.14); const zm = { ...o, z: o.z * (o.chico ? .7 : .65) }, M = lin(MANO);
  mancha(x, M, o.piel, 1, 1); pincel(x, M, zm);
  /* los dedos recogidos y el pulgar */
  for (const q of ['9,19 11,28 10,37', '18,17 21,28 20,38', '27,19 30,29 29,39']) pincel(x, lin(q), { ...zm, z: zm.z * .62 });
  pincel(x, lin('2,52 6,44 15,41 24,44 25,51 16,54'), { ...zm, z: zm.z * .7 }); x.restore();
}

/* ── Las pacas de paja ── Apoya la cabeza encima, ladeada. En grande son tres; en el botón, una. `k`: cuánto han subido */
function paca(x, cx, cy, w, h, o, s, r = 0) {
  x.save(); x.translate(cx, cy); x.rotate(r); const P = lin(`${-w + 5},${-h}! ${-w * .3},${-h - 2} ${w * .35},${-h + 1} ${w - 5},${-h - 1}! ${w},${-h + 6}! ${w + 1},0 ${w},${h - 5}! ${w - 6},${h}! ${w * .2},${h + 1} ${-w * .4},${h - 1} ${-w + 6},${h}! ${-w},${h - 6}! ${-w - 1},0 ${-w},${-h + 5}! ${-w + 5},${-h}!`);
  mancha(x, P, o.paja, 1, 1); const f = { ...o, z: o.z * (o.chico ? .5 : .4), c: o.paja2 };
  /* las briznas de dentro y las que se salen */
  for (let i = 0; i < (o.chico ? 4 : 11); i++) { const a = (az(s + i) * 1.6 - .8) * w, b = (az(s + i + 40) * 1.5 - .75) * h, l = 7 + az(s + i + 80) * 8, q = (az(s + i + 120) - .5) * .9; pincel(x, L(`${a - l * Math.cos(q)},${b - l * sen(q)} ${a},${b + 1} ${a + l * Math.cos(q)},${b + l * sen(q)}`), f); }
  for (let i = 0; i < (o.chico ? 2 : 5); i++) { const a = (az(s + i + 7) * 1.7 - .85) * w, d = 6 + az(s + i + 60) * 7, q = (az(s + i + 90) - .5) * 9; pincel(x, L(`${a},${-h + 2} ${a + q * .4},${-h - d * .5} ${a + q},${-h - d}`), { ...f, z: f.z * 1.1 }); }
  for (const u of [-.44, .44]) pincel(x, L(`${u * w},${-h} ${u * w + 1.5},0 ${u * w},${h}`), { ...o, z: o.z * (o.chico ? .5 : .46), c: o.verde });
  pincel(x, P, { ...o, z: o.z * (o.chico ? .8 : .85) }); x.restore();
}
function pacas(x, k, o) {
  if (k < .01) return; const sube = d => 130 * (1 - pasate(c01(k * 1.25 - d))); x.save(); x.globalAlpha *= c01(k * 4);
  const P = o.chico ? [[0, 72, 88, 36, 3, 0, .1]] : [[52, 18, 45, 25, 52, .03, .25], [-51, 74, 48, 26, 3, 0, .12], [50, 74, 49, 26, 21, 0, 0]];
  P.forEach(([a, b, w, h, n, g, d], i) => {
    /* los hombros quedan detrás de las de abajo */
    if (i === P.length - (o.chico ? 1 : 2)) { const H = o.chico ? lin('-84,76 -80,40 -58,18 -20,6 20,8 52,24 68,48 70,76') : lin('-86,70 -84,44 -66,22 -34,8 4,8 30,24 40,48 42,70'); x.save(); x.translate(0, sube(.2)); mancha(x, H, o.camisa, 1, 1); pincel(x, H, o); x.restore(); }
    x.save(); x.translate(0, sube(d)); paca(x, a, b, w, h, o, n, g); x.restore();
  });
  /* y duerme con la cabeza en el brazo, como los de la última fila */
  x.save(); x.translate(o.chico ? 2 : 0, sube(.3) + (o.chico ? -17 : 0)); if (o.chico) x.scale(.82, 1); const B = lin('-88,60 -92,47 -84,37 -60,34 -20,36 24,38 33,44 32,56 24,60 -30,62 -70,65 -88,60'), M = lin('28,40 42,38 54,43 57,50 50,56 40,59 28,58'); mancha(x, M, o.piel, 1, 1); pincel(x, M, { ...o, z: o.z * .75 }); pincel(x, lin('42,49 50,49 56,50'), { ...o, z: o.z * .5 }); mancha(x, B, o.camisa, 1, 1); pincel(x, B, { ...o, z: o.z * .95 }); x.restore(); x.restore();
}

/* ── Él, en una caja de 200 × 200 con el centro en 0,0 ── */
const caja = (cx, cy, w, h, r) => { const p = []; for (const [sx, sy, a] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= 7; i++) { const b = (a + i * 90 / 7) * Math.PI / 180; p.push([cx + sx * (w - r) + r * Math.cos(b), cy + sy * (h - r) + r * sen(b)]); } p.push(p[0], p[1]); const o = []; for (let i = 0; i < p.length - 1; i++) { const n = Math.max(1, Math.round(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) / 2)); for (let j = 0; j < n; j++) o.push([lerp(p[i][0], p[i + 1][0], j / n), lerp(p[i][1], p[i + 1][1], j / n)]); } return o; };
const recorta = (x, P) => { x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.clip(); };
function cara(x, t, e, o) {
  const [mx, my] = mira(t), v = e.habla * e.niv, at = e.oye, du = e.duerme, lad = at * .09 - e.piensa * .055 + sen(t * 4.6) * .018 * e.habla + .3 * du, res = o.quieto ? 0 : sen(t * 1.6), hop = Math.max(0, muelle(e.th, 1.5, 3.2)) * (e.hecho > .02 ? 1 : 0), P = o.pelo, K = o.chico, G = gafas(e.tg);
  x.save(); x.translate(0, K ? 3 : 1); x.scale(K ? 1.02 : .92, K ? 1.02 : .92);
  /* la camiseta negra, con el tejado de la casa en el pecho */
  x.save(); x.translate(0, 90 * c01(du * 1.6)); x.globalAlpha *= 1 - c01(du * 1.6); const J = lin('-104,118 -98,90 -78,72 -48,62 0,66 48,62 78,72 98,90 104,118'); mancha(x, J.concat([[104, 130], [-104, 130]]).map(([a, b]) => [a - 2, b + 2]), o.camisa); pincel(x, J, o);
  if (!K) { x.save(); x.translate(63, 92); mancha(x, [[-13, 6], [1, -8], [5, -4], [-13, 14]], '#4FC58B', 1, 1); mancha(x, [[6, -3], [16, 7], [16, 15], [2.5, 1]], '#2E9E69', 1, 1); x.restore(); }
  x.restore(); pacas(x, du, o);
  x.translate((K ? -4 : -12) * du, (K ? -21 : -17) * du - 9 * hop); x.scale(1 - (K ? .14 : .22) * du, 1 - (K ? .14 : .22) * du); x.rotate(lad);
  /* orejas: asoman bajo el pelo; la de este lado se estira para oír */
  const or = 1 + .55 * at + .12 * at * e.niv; for (const s of [-1, 1]) { const k = s < 0 ? or : 1, R = lin('0,-10 -11,-13 -14,1 -7,13 1,11').map(([a, b]) => [s * (51 - a * k), 1 + b * k]); mancha(x, R, o.piel, 1, 1); pincel(x, R, { ...o, z: o.z * .8 }); }
  /* la cara */
  mancha(x, lin('-50,10 -53,-18 -46,-46 -27,-66 0,-72 27,-66 46,-46 53,-18 50,10 40,44 0,60 -40,44 -50,10'), o.piel, 1, 1);
  /* el pelo: entradas a los lados y, en medio, un mechón que cae */
  const viento = .6 * res + 3 * hop, alto = q => q.map(([a, b]) => [a + .8 * viento * c01((-60 - b) / 18), b - .4 * viento * c01((-66 - b) / 12)]);
  const Ca = alto(lin('-50,2 -59,-6 -63,-22 -60,-42 -50,-60 -40,-70 -25,-75 -12,-81 1,-78 13,-81 27,-75 42,-68 52,-58 61,-41 63,-22 59,-6 50,2'));
  const En = alto(lin('45,2 46,-14 44,-30 41,-44 37,-59 29,-69 19,-68 14,-60 9,-51 4,-58 0,-47 -7,-41 -9,-53 -16,-48 -18,-60 -24,-69 -35,-62 -41,-46 -44,-30 -46,-14 -45,2')), Todo = Ca.concat(En);
  mancha(x, Todo, '#D9AE95', 1, 1); x.save(); recorta(x, Todo); const A0 = x.globalAlpha; x.fillStyle = P; x.globalAlpha = A0 * .7; x.fillRect(-80, -100, 160, 110); x.globalAlpha = A0; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 80, -100); x.lineTo(s * 36, -90); x.quadraticCurveTo(s * 28, -72, s * 32, -58); x.lineTo(s * 30, 10); x.lineTo(s * 80, 10); x.closePath(); x.fill(); } x.restore();
  pincel(x, Ca, o); pincel(x, En.slice(3, -3), { ...o, z: o.z * .44 });
  if (!K) { for (const [p, y, q, l] of [[-10, -78, -5, 24], [2, -76, -4, 20], [13, -78, -3, 17]]) pincel(x, alto(L(`${p},${y} ${p + q * .35},${y + l * .5} ${p + q},${y + l}`)), { ...o, z: o.z * .4, c: o.pelo3 }); for (const s of [-1, 1]) for (const [a, b, c, d] of [[50, -50, 55, -34], [54, -28, 54, -10]]) pincel(x, L(`${s * a},${b} ${s * (a + 3)},${(b + d) / 2} ${s * c},${d}`), { ...o, z: o.z * .4, c: o.pelo3 }); }
  /* mofletes */
  for (const s of [-1, 1]) { x.save(); x.globalAlpha *= (K ? .4 : .5) + .3 * e.hecho; elipse(x, s * 33, 9, 8.5, 5.5, '#F0A58C'); x.restore(); }
  /* la barba, cerrada y ancha: se mueve al hablar y respira al dormir */
  const baja = 8 * v + 2 * e.piensa * sen(t * 3.2) + 2 * du * res, U = q => q.map(([a, b]) => [a + (b > 40 ? (o.quieto ? 0 : 1.6 * sen(t * 1.5)) * (b - 40) / 50 : 0), b + baja * c01((b - 28) / 40)]);
  const Fu = U(lin('-50,-6 -54,12 -57,28 -56,44 -58,55 -50,66 -46,77 -33,82 -24,91 -10,90 1,95 13,90 25,91 34,82 46,77 50,66 58,55 56,44 57,28 54,12 50,-6')), De = lin('45,-6 43,6 36,17 24,22 12,18 0,16 -12,18 -24,22 -36,17 -43,6 -45,-6');
  mancha(x, Fu.concat(De).map(([a, b]) => [a - 1, b + 1]), P); pincel(x, Fu, { ...o, z: o.z * .92 }); pincel(x, De.slice(6, -6), { ...o, z: o.z * .36 });
  if (!K) for (const [a, b, c] of [[-46, 36, 12], [-38, 56, 13], [-22, 66, 13], [-7, 71, 12], [9, 71, 12], [24, 65, 13], [39, 55, 13], [46, 35, 12]]) pincel(x, L(`${a},${b + baja} ${a + 2.5},${b + c * .5 + baja} ${a - .5},${b + c + baja}`), { ...o, z: o.z * .44, c: o.pelo3 });
  /* la boca, y el bigote que se junta con la barba */
  if (v > .06) { x.save(); x.beginPath(); x.ellipse(0, 41 + 6 * v, 12, 4 + 8.5 * v, 0, 0, TAU); x.fillStyle = '#150F0D'; x.fill(); x.clip(); elipse(x, 0, 47 + 13 * v, 8, 6, '#E98A6B'); x.restore(); } else pincel(x, arco(0, 40, 10 + 4 * e.hecho, 3.5 + 4.5 * e.hecho), { ...o, z: o.z * .8, c: '#DE9379' });
  const bg = -4.5 * v - 2.5 * e.hecho, Bi = lin(`0,${19 + bg * .3} 13,${16 + bg} 27,${22 + bg} 35,${33 + bg * .5 - 3 * e.hecho} 22,${35 + bg} 9,${36 + bg} 0,${33 + bg * .5} -9,${36 + bg} -22,${35 + bg} -35,${33 + bg * .5 - 3 * e.hecho} -27,${22 + bg} -13,${16 + bg} 0,${19 + bg * .3}`); mancha(x, Bi, o.pelo2, 1, 1);
  if (!K) for (const s of [-1, 1]) pincel(x, L(`${s * 7},${23 + bg} ${s * 17},${25 + bg} ${s * 26},${30 + bg}`), { ...o, z: o.z * .36, c: o.pelo3 });
  /* ojos tranquilos, con su párpado */
  const cae = 15 * du - 1.5 * at + (G ? G.cae * (1 - du) : 0), W = (K ? 21.5 : 20.5) * (1 + .03 * at), H = (K ? 15.5 : 14) * (1 + .1 * at), ex = (mx * 5 * (1 - at) * (1 - e.habla * .6) + e.piensa * 6) * (1 - du), ey = (my * 2 * (1 - at) - e.piensa * 4.5) * (1 - du) - 10 * du + (G ? 5 * G.ojos : 0), g = 1 + .16 * at;
  for (const s of [-1, 1]) { x.save(); x.globalAlpha *= (K ? .85 : .6) * (1 - .5 * du); mancha(x, caja(s * 24, -8 + cae, W, H, 11.5), '#FFFFFF', 1, 1); x.restore(); }
  for (const s of [-1, 1]) { const X = s * 23 + ex, Y = -9 + ey; ojo(x, X, Y, (K ? 8.6 : 6.2) * g, (K ? 10.5 : 8) * g, o, { cierra: Math.max(parpadea(t), G ? G.guino : 0), ale: e.hecho, due: du }); if (!K && e.hecho < .5 && du < .5) pincel(x, arco(s * 23 + ex * .6, -15 - 2.5 * at + ey * .5 + 3 * parpadea(t), 11, -3), { ...o, z: o.z * .42 }); }
  const N = lin('-5,-8 -11,6 -9,15 0,18 9,15 11,6 5,-8'); mancha(x, N, o.piel, 1, 1); pincel(x, K ? lin('-9,9 -7,16 0,18 7,16 9,9') : N.slice(4, -4), { ...o, z: o.z * (K ? .55 : .62) });
  /* gafas alargadas, de pasta fina */
  const zg = { ...o, z: o.z * (K ? .56 : .6) }, br = e.hecho > .02 ? seg(e.th, .1, .75) : 0, cruza = br > 0 && br < 1;
  for (const s of [-1, 1]) { const X = s * 24, Y = -8 + cae, M = caja(X, Y, W, H, 11.5); 
    if (!K || cruza) { x.save(); recorta(x, M); x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineCap = 'round'; const d = cruza ? lerp(-34, 34, br) : -12; x.lineWidth = cruza ? 7 : 2.4; x.beginPath(); x.moveTo(X + d - 4, Y + (cruza ? 16 : -2)); x.lineTo(X + d + 3, Y - (cruza ? 16 : 8)); x.stroke(); x.restore(); }
    pincel(x, M, zg); pincel(x, L(`${s * (24 + W)},${Y - 4} ${s * 49},${Y - 5 - cae * .5} ${s * 55},${Y - 4 - cae * .8}`), zg); }
  pincel(x, arco(0, -10 + cae, 24 - W + 1.5, -3), zg);
  /* cejas rectas y anchas */
  for (const s of [-1, 1]) { const y = -31 - 6 * at - 4.5 * v - (s > 0 ? 9 * e.piensa : -2 * e.piensa) - 4 * e.hecho + 2 * du - (G ? 4 * G.guino : 0); pincel(x, L(`${s * 11},${y} ${s * 23},${y - 4} ${s * 37},${y + 2.5}`), { ...o, z: o.z * (K ? .95 : 1.05) }); }
  /* dormido, una brizna en la boca que sube y baja con la respiración */
  if (du > .5) { x.save(); x.globalAlpha *= seg(du, .5, 1); const s = 3 * res; pincel(x, L(`9,41 28,${36 - s * .4} 50,${27 - s}`), { ...o, z: o.z * .5, c: o.paja2 }); for (const [a, b, c, d] of [[44, 30, 47, 21], [49, 28, 55, 20], [50, 27, 59, 27]]) pincel(x, L(`${a},${b - s} ${(a + c) / 2 + 1},${(b + d) / 2 - s} ${c},${d - s}`), { ...o, z: o.z * .62, c: o.paja }); x.restore(); }
  if (G && G.mano > .01) mano(x, G.mano, -13 + cae, o);
  x.restore(); if (du > .3 && e.zz !== 0) zetas(x, t, lerp(74, K ? 70 : 64, du), -62, o, du); if (at > .05) ondas(x, t, -88, 2, o, at, e.niv);
}

const TINTA = osc => ({ c: osc ? '#121815' : '#161D19', fuera: osc ? '#EDF0EC' : '#161D19', papel: osc ? '#F1F4EF' : '#FFFFFF', verde: osc ? '#4FC58B' : '#17794A', paja: osc ? '#DDB458' : '#EFC965', paja2: osc ? '#9A7228' : '#B4872F', piel: osc ? '#F6E3D6' : '#FDEEE4', camisa: osc ? '#48525A' : '#30373B', pelo: osc ? '#574840' : '#3A302B', pelo2: osc ? '#463933' : '#2B2320', pelo3: osc ? '#8B7769' : '#6E5C50' });
/* clip: [x, y, radio] del círculo del botón, que le corta el busto por abajo y le deja asomar la cabeza */
export function dibuja(x, t, e, { px, osc, fr = 0, clip, quieto }) {
  x.save(); if (clip) { const [a, b, r] = clip; x.beginPath(); x.rect(0, 0, px, b); x.moveTo(a + r, b); x.arc(a, b, r, 0, TAU); x.clip(); }
  x.scale(px / 200, px / 200); x.translate(100, 100); x.lineJoin = 'round'; cara(x, t, e, { ...TINTA(osc), z: px < 90 ? 8.8 : px < 110 ? 8.6 : 6.6, fr, chico: px < 90, quieto }); x.restore();
}

/* ── En la pantalla ── */
const mq = q => matchMedia(q), noche = mq('(prefers-color-scheme: dark)'), sinMover = mq('(prefers-reduced-motion: reduce)');
const VIVOS = new Set(); let raf = 0;
/* Un solo reloj para todos. Si nadie se mueve, mira solo diez veces por segundo; con la app tapada, ninguna */
let pausa = 0; const corre = ms => { raf = pausa = 0; const t = ms / 1000; let vivo = false; for (const v of VIVOS) if (v(t)) vivo = true; sigue(vivo); };
const sigue = ya => { if (raf || !VIVOS.size || document.hidden || sinMover.matches) return; if (ya === false) pausa ||= setTimeout(() => { pausa = 0; sigue(); }, 95); else { clearTimeout(pausa); pausa = 0; raf = requestAnimationFrame(corre); } };
document.addEventListener('visibilitychange', () => sigue()); sinMover.addEventListener?.('change', () => { for (const v of VIVOS) v(performance.now() / 1000, true); sigue(); });
/* Cuándo se tocó algo por última vez: al rato de no hacerle caso, se duerme */
let toque = 0; export const SUEÑO = 45; for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(k, () => { toque = performance.now() / 1000; }, { capture: true, passive: true });
/* Segundos sin que nadie toque nada */
export const sinTocar = () => performance.now() / 1000 - toque;

function actor(c, lee, clip) {
  const x = c.getContext('2d'), w = { oye: 0, piensa: 0, habla: 0, hecho: 0, duerme: 0 }, de = Math.random() * 9; let n = 0, ult = 0, antes = 0, th = -9, tg = -9, previo = '', luego = 0, alegre = false, clave = '', px = 0, D = 0;
  return (t, ya) => {
    if (!ya && t - antes < .03) return true; const fijo = ya || sinMover.matches, { est = 'calma', niv = 0, hasta = 0, duerme } = lee(), dt = fijo ? 9 : Math.min(.12, Math.max(0, t - ult)); antes = ult = t;
    const p = c.clientWidth, d = Math.min(3, devicePixelRatio || 1); if (!p) return false; if (p !== px || d !== D) { px = p; D = d; c.width = c.height = Math.round(p * d); clave = ''; }
    const A = hasta > Date.now(); if (A && !alegre) th = t; alegre = A; const e = est === 'calma' && duerme && !A && t - toque > SUEÑO ? 'duerme' : est, dormido = t - toque - SUEÑO;
    /* Cada vez que contesta se coloca las gafas; si además está contento, después del salto. No más de una vez cada nueve segundos */
    if (e !== previo) { if (previo && (e === 'habla' && previo !== 'oye' || e === 'calma' && previo === 'piensa') && t - tg > 9) luego = t + 3; previo = e; }
    if (luego && !A && w.hecho < .1) { if (t < luego && !fijo) tg = t; luego = 0; } const ajusta = t - tg < GAFAS && !fijo;
    let vivo = 0; for (const k in w) { const q = k === e || k === 'hecho' && A ? 1 : 0; w[k] = Math.abs(w[k] - q) < .004 ? q : lerp(w[k], q, 1 - Math.exp(-dt * (k === 'duerme' ? 4 : 11))); if (w[k] !== q) vivo = 1; }
    n = lerp(n, e === 'habla' || e === 'oye' ? c01(niv) : 0, 1 - Math.exp(-dt * 24));
    const T = fijo ? 1.2 : t + de, espera = (e === 'calma' || e === 'duerme') && !A && !vivo && !ajusta && px < 90;
    /* Quieto en el botón: solo se vuelve a pintar si parpadea, mira a otro lado o le sale una zeta */
    if (espera && !fijo) { const [a] = mira(T), k = `${noche.matches}${Math.round(parpadea(T) * 7)}/${Math.round(a * 12)}/${e === 'duerme' && dormido < 25 ? Math.floor(t * 9) : e}`; if (k === clave) return false; clave = k; } else clave = '';
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.scale(D, D);
    dibuja(x, T, { ...w, niv: n, th: fijo ? .2 : t - th, tg: ajusta ? t - tg : -1, zz: e === 'duerme' && px < 90 && dormido > 25 ? 0 : 1 }, { px, osc: noche.matches, clip, quieto: espera, fr: e === 'calma' || e === 'duerme' || fijo ? 0 : Math.floor(t * 5) }); return true;
  };
}
/* `lee`: una función que dice cómo está ahora mismo {est, niv, hasta (sonríe hasta esa hora), duerme (puede dormirse)}. Se mira en cada imagen */
export function Javi({ lee, clip, clase = '' }) {
  const r = useRef(), f = useRef(lee); f.current = lee;
  useEffect(() => { const v = actor(r.current, () => f.current?.() || {}, clip), otra = () => v(performance.now() / 1000, true); VIVOS.add(v); v(performance.now() / 1000, sinMover.matches); noche.addEventListener?.('change', otra); sigue(); return () => { VIVOS.delete(v); noche.removeEventListener?.('change', otra); }; }, []);
  useEffect(() => { if (sinMover.matches) for (const v of VIVOS) v(performance.now() / 1000, true); });
  return html`<canvas ref=${r} class=${'javi ' + clase} aria-hidden="true"></canvas>`;
}
