// La línea: caminos escritos como puntos y un pincel que engorda y adelgaza.
export const c01 = x => Math.max(0, Math.min(1, x)), seg = (t, a, b) => c01((t - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k;
export const suave = x => x * x * (3 - 2 * x), frena = x => 1 - (1 - x) ** 3, acel = x => x * x * x, medio = x => (x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2), pasate = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
/* Un golpe que se va apagando */
export const muelle = (t, f = 5, d = 7) => (t <= 0 ? 0 : Math.sin(t * f * Math.PI * 2) * Math.exp(-t * d));

/* «x,y» punto suave · «x,y!» esquina · «ocx,cy,r,desde,giro» vueltas en grados. Entre esquinas, curva Catmull-Rom */
export function curva(txt) {
  const P = [];
  for (const w of txt.trim().split(/\s+/)) {
    if (w[0] === 'o') { const [x, y, r, a, g, dr = 0] = w.slice(1).split(',').map(Number), n = Math.max(2, Math.round(Math.abs(g) / 24)); for (let i = 0; i <= n; i++) { const b = (a + g * i / n) * Math.PI / 180; P.push([x + (r + dr * i / n) * Math.cos(b), y + (r + dr * i / n) * Math.sin(b), 0]); } }
    else { const [x, y] = w.replace('!', '').split(',').map(Number); P.push([x, y, w.endsWith('!') ? 1 : 0]); }
  }
  const o = [P[0].slice(0, 2)], d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1])) || .001;
  for (let i = 0; i < P.length - 1; i++) {
    const b = P[i], c = P[i + 1], a = b[2] || !i ? [2 * b[0] - c[0], 2 * b[1] - c[1]] : P[i - 1], e = c[2] || i + 2 >= P.length ? [2 * c[0] - b[0], 2 * c[1] - b[1]] : P[i + 2];
    const t1 = d(a, b), t2 = t1 + d(b, c), t3 = t2 + d(c, e), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2.5));
    for (let j = 1; j <= n; j++) {
      const t = lerp(t1, t2, j / n);
      o.push([0, 1].map(k => { const A1 = (t1 - t) / t1 * a[k] + t / t1 * b[k], A2 = (t2 - t) / (t2 - t1) * b[k] + (t - t1) / (t2 - t1) * c[k], A3 = (t3 - t) / (t3 - t2) * c[k] + (t - t2) / (t3 - t2) * e[k], B1 = (t2 - t) / t2 * A1 + t / t2 * A2, B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; return (t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2; }));
    }
  }
  return o;
}
export const mueve = (P, x = 0, y = 0, s = 1, r = 0) => { const c = Math.cos(r) * s, n = Math.sin(r) * s; return P.map(([a, b]) => [x + a * c - b * n, y + a * n + b * c]); };
export const largo = P => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
export function reparte(P, n) {
  const L = largo(P), o = [P[0]]; if (P.length < 2 || !L) return P; let i = 1, a = 0, d = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
  for (let j = 1; j < n; j++) { const m = L * j / (n - 1); while (a + d < m && i < P.length - 1) { a += d; i++; d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); } const k = d ? c01((m - a) / d) : 0; o.push([lerp(P[i - 1][0], P[i][0], k), lerp(P[i - 1][1], P[i][1], k)]); }
  return o;
}
/* Una línea lista para el pincel, con un punto cada dos unidades */
export const L = txt => { const P = curva(txt); return reparte(P, Math.max(10, Math.round(largo(P) / 2))); };

/* Con GRABA puesto, los trazos y las manchas no se pintan: se apuntan, para poder dibujarlos luego poco a poco (dibuja.js) */
export const GRABA = { ops: null, vida: null };
export const apunta = (x, op) => { if (!GRABA.ops) return false; const m = x.getTransform(); GRABA.ops.push({ ...op, M: [m.a, m.b, m.c, m.d, m.e, m.f], v: GRABA.vida }); return true; };
/* a y b: entre qué parte de la línea se ve. fr: el fotograma del temblor (seis por segundo) */
export function pincel(x, P, { z = 5, c = '#141B17', a = 0, b = 1, fr = 0, punta = 1 } = {}) {
  if (apunta(x, { q: 'w', P, z, c, punta })) return;
  const N = P.length - 1, i0 = Math.max(0, Math.floor(a * N)), i1 = Math.min(N, Math.ceil(b * N)), m = i1 - i0; if (m < 1 || (m < 3 && N > 5)) return;
  const W = [], D = [], I = []; let w = 0;
  for (let i = i0; i <= i1; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(N, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], h = Math.hypot(dx, dy) || 1, g = z * (.64 + .5 * Math.abs((dx * .77 + dy * .64) / h)) * (1 + .09 * Math.sin(i / 21 + P[0][0] / 60)); w = i === i0 ? g : lerp(w, g, .3); W.push([w, -dy / h, dx / h]); }
  for (let j = m - 1; j >= 0; j--) W[j][0] = lerp(W[j + 1][0], W[j][0], .4);
  const v = z * .055;
  for (let j = 0; j <= m; j++) { const p = P[i0 + j], k = punta ? Math.min(1, .5 + .5 * j / 3, .45 + .55 * (m - j) / 3) : 1, r = W[j][0] / 2 * k, X = p[0] + v * Math.sin(p[1] / 23 + fr * 2.1), Y = p[1] + v * Math.cos(p[0] / 27 + fr * 1.7); D.push([X + W[j][1] * r, Y + W[j][2] * r]); I.push([X - W[j][1] * r, Y - W[j][2] * r]); }
  const sigue = G => { for (let j = 1; j < G.length - 1; j++) x.quadraticCurveTo(G[j][0], G[j][1], (G[j][0] + G[j + 1][0]) / 2, (G[j][1] + G[j + 1][1]) / 2); const u = G[G.length - 1]; x.lineTo(u[0], u[1]); };
  I.reverse(); x.fillStyle = c; x.beginPath(); x.moveTo(D[0][0], D[0][1]); sigue(D); x.lineTo(I[0][0], I[0][1]); sigue(I); x.closePath(); x.fill();
  for (const [p, r] of [[P[i0], W[0][0]], [P[i1], W[m][0]]]) { x.beginPath(); x.arc(p[0], p[1], r * (punta ? .27 : .47), 0, 7); x.fill(); }
}
