// Las piezas con las que se arma cada pegatina del álbum: el parche (forma, aro, fondo) y formas sueltas.
import { CAMION_CUERPO } from '../../frontend/src/components/camionCuerpo.ts';
import { ruedaFija, tornillos, CALCO } from '../../frontend/src/v27/dibujos.ts';
import { PALE } from '../../frontend/src/components/huevoCarga.ts';
import { CAPA_PALA, CAPA_CARR } from '../../frontend/src/components/sorpresasEscena.ts';

/* ── Formas ── */
export const f = n => Math.round(n * 100) / 100;
export const c = (x, y, r, fill, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${o}/>`;
export const e = (x, y, rx, ry, fill, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${o}/>`;
export const r = (x, y, w, h, rx, fill, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${o}/>`;
export const p = (d, fill, o = '') => `<path d="${d}" fill="${fill}" ${o}/>`;
export const l = (d, s, w = 4, o = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
export const g = (t, s) => `<g transform="${t}">${s}</g>`;
export const op = (o, s) => `<g opacity="${o}">${s}</g>`;
export const en = (x, y, s, d, a = 0) => g(`translate(${x} ${y}) rotate(${a}) scale(${s})`, d);
export const txt = (x, y, t, tam, fill, o = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="CF" font-weight="800" font-size="${tam}" fill="${fill}" ${o}>${t}</text>`;
export const azar = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };

const onda = (n, R, h) => { let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI - Math.PI / 2, b = (i + 1) / n * 2 * Math.PI - Math.PI / 2, m = (a + b) / 2, P = (t, k) => `${f(130 + Math.cos(t) * k)} ${f(130 + Math.sin(t) * k)}`; d += (i ? '' : `M${P(a, R - h)}`) + `Q${P(m, R + h)} ${P(b, R - h)}`; } return d + 'Z'; };
const poli = (n, R, q, giro = -90) => { const V = Array.from({ length: n }, (_, i) => { const a = (giro + i * 360 / n) * Math.PI / 180; return [130 + Math.cos(a) * R, 130 + Math.sin(a) * R]; }); return V.map((v, i) => { const a = V[(i + n - 1) % n], b = V[(i + 1) % n], k = (u, w) => { const d = Math.hypot(w[0] - u[0], w[1] - u[1]); return [u[0] + (w[0] - u[0]) * q / d, u[1] + (w[1] - u[1]) * q / d]; }, A = k(v, a), B = k(v, b); return `${i ? 'L' : 'M'}${f(A[0])} ${f(A[1])}Q${f(v[0])} ${f(v[1])} ${f(B[0])} ${f(B[1])}`; }).join('') + 'Z'; };
export const FORMAS = {
  circ: 'M130 31A99 99 0 1 1 130 229A99 99 0 1 1 130 31Z',
  onda: onda(18, 100, 5),
  cuad: 'M130 34C206 34 226 54 226 130C226 206 206 226 130 226C54 226 34 206 34 130C34 54 54 34 130 34Z',
  hex: poli(6, 112, 26),
  esc: 'M130 28C150 40 184 46 214 44C222 120 210 190 130 234C50 190 38 120 46 44C76 46 110 40 130 28Z',
};

/* ── El parche: aro de color, fondo recortado, filete fino y, encima, lo que se sale ── */
export function parche(forma, aro, dentro, encima = '', { filete = 'rgba(255,255,255,.7)', brillo = .13 } = {}) {
  const F = FORMAS[forma], M = 'translate(130 130) scale(.915) translate(-130 -130)', I = 'translate(130 130) scale(.875) translate(-130 -130)';
  return `<defs><clipPath id="in"><path d="${F}" transform="${M}"/></clipPath><clipPath id="sale"><path d="${F}" transform="${M}"/><rect width="260" height="138"/></clipPath><clipPath id="sale2"><path d="${F}" transform="${M}"/><rect width="260" height="172"/></clipPath></defs>
  <g filter="url(#borde)"><path d="${F}" fill="${aro}"/><g clip-path="url(#in)">${dentro}</g><path d="${F}" transform="${I}" fill="none" stroke="${filete}" stroke-width="2.4"/>${encima}</g>
  <g clip-path="url(#in)" style="mix-blend-mode:soft-light"><path d="M20 20 H190 L90 240 H20 Z" fill="#fff" opacity="${brillo * 2.4}"/></g>`;
}
/* Lo que asoma por arriba y por los lados, pero abajo se queda dentro del parche (alto: hasta dónde asoma) */
export const sale = s => `<g clip-path="url(#sale)">${s}</g>`;
export const sale2 = s => `<g clip-path="url(#sale2)">${s}</g>`;

/* ── Fondos ── */
export const cielo = (a, b) => `<defs><linearGradient id="ci" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="260" height="260" fill="url(#ci)"/>`;
export const rayos = (a, b, n = 16, x = 130, y = 130) => `<rect width="260" height="260" fill="${a}"/>` + Array.from({ length: n }, (_, i) => { const A = i / n * 2 * Math.PI, B = (i + .5) / n * 2 * Math.PI; return `<path d="M${x} ${y}L${f(x + Math.cos(A) * 260)} ${f(y + Math.sin(A) * 260)}L${f(x + Math.cos(B) * 260)} ${f(y + Math.sin(B) * 260)}Z" fill="${b}"/>`; }).join('');
export const montes = (y, a, b, d = 0) => p(`M0 ${y + 14}Q34 ${y - 30 + d} 74 ${y + 4}Q112 ${y - 46 - d} 158 ${y}Q198 ${y - 32 + d} 260 ${y + 10}V260H0Z`, a) + p(`M0 ${y + 34}Q60 ${y + 6} 124 ${y + 28}Q190 ${y} 260 ${y + 30}V260H0Z`, b);
export const estrellas = (n, s = 1, col = '#fff') => Array.from({ length: n }, (_, i) => c(f(40 + azar(i + s) * 180), f(38 + azar(i + s + 50) * 110), f(.8 + azar(i + s + 90) * 1.4), col, `opacity="${f(.5 + azar(i + 7) * .5)}"`)).join('');
export const destello = (x, y, s, col = '#fff') => en(x, y, s, p('M0 -10Q1.4 -1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4 -10 0Q-1.4 -1.4 0 -10Z', col));
export const sombra = (x, y, rx, ry = 6, o = .2) => `<g clip-path="url(#in)">${e(x, y, rx, ry, '#0B1F14', `opacity="${o}"`)}</g>`;
export const confeti = (n, s, box = [30, 24, 200, 120]) => Array.from({ length: n }, (_, i) => { const K = ['#2FAE66', '#E2453C', '#FFC93C', '#3E86AD', '#E85A9A', '#fff'], x = box[0] + azar(i + s) * box[2], y = box[1] + azar(i * 3 + s + 9) * box[3]; return i % 3 ? g(`translate(${f(x)} ${f(y)}) rotate(${f(azar(i + s + 3) * 180)})`, r(-3, -5, 6, 10, 1.4, K[i % 6])) : c(f(x), f(y), 3.4, K[i % 6]); }).join('');

/* ── Piezas de la casa ── */
export const camion = (x, y, s, a = 0) => g(`translate(${x} ${y}) rotate(${a}) scale(${s}) translate(-172 -151)`, CAMION_CUERPO + ruedaFija(98) + ruedaFija(258) + CALCO + tornillos(98) + tornillos(258));
export const pale = PALE.replace(/ filter="[^"]*"/g, '');
const limpia = (capa, id) => { const i = capa.indexOf(`<g id="${id}"`); let n = 0, j = i; const re = /<g\b[^>]*?(\/)?>|<\/g>/g; re.lastIndex = i; for (let m; (m = re.exec(capa));) { if (m[0] === '</g>') n--; else if (!m[1]) n++; if (!n) { j = re.lastIndex; break; } } return capa.slice(i, j).replace(/^<g id="[^"]*" transform="[^"]*">/, '<g>').replace(/ filter="[^"]*"/g, ''); };
export const pala = limpia(CAPA_PALA, 'cfp-pala');
export const carretilla = limpia(CAPA_CARR, 'cfp-carr2');
export const tejado = (s = 1) => `<g transform="scale(${s}) translate(-104 -80)"><path d="M103 0 132 28 0 160V103Z" fill="#2BAD70"/><path d="M136 33 208 104V159L109 60Z" fill="#17593A"/></g>`;
/* Casco de obra */
export const casco = (a = '#FFC93C', b = '#E3A51B') => p('M-30 4C-30 -26 -14 -36 0 -36C14 -36 30 -26 30 4Z', a) + p('M8 -35C20 -32 30 -22 30 4H10C16 -10 15 -26 8 -35Z', b) + r(-6, -40, 12, 30, 5, a) + r(1, -40, 5, 30, 2.5, b) + r(-38, 0, 76, 10, 5, b) + r(-38, 0, 76, 5, 2.5, a);
/* Ojos y sonrisa */
export const cara = (x = 0, y = 0, s = 1, col = '#1E2621') => en(x, y, s, c(-11, 0, 4.2, col) + c(11, 0, 4.2, col) + c(-9.6, -1.5, 1.4, '#fff') + c(12.4, -1.5, 1.4, '#fff') + l('M-6 7Q0 13 6 7', col, 3) + e(-18, 7, 4.5, 3, '#E85A9A', 'opacity=".45"') + e(18, 7, 4.5, 3, '#E85A9A', 'opacity=".45"'));
export const saco = (a, b, t, col = '#fff') => p('M-34 -24Q-38 -28 -32 -30Q0 -25 32 -30Q38 -28 34 -24Q30 0 34 24Q38 28 32 30Q0 25 -32 30Q-38 28 -34 24Q-30 0 -34 -24Z', a) + p('M12 -28Q24 -28 32 -30Q38 -28 34 -24Q30 0 34 24Q38 28 32 30Q24 28 12 28Q20 0 12 -28Z', b) + (t ? txt(-3, 7, t, 19, col) : '');
