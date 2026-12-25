/** Dibujos sueltos de las pegatinas (los de `components/Pegatinas.tsx`, en texto) para las escenas de la versión 2027. */
import { CAMION_CUERPO } from '../components/camionCuerpo';
export const CHECK = (x: number, y: number, r: number) =>
  `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#2FAE66"/><path d="M${-r} 0 A${r} ${r} 0 0 0 ${r} 0 Z" fill="#1F7A47"/>` +
  `<path d="M${-r * .42} 0 l${r * .3} ${r * .3} l${r * .6} ${-r * .66}" fill="none" stroke="#fff" stroke-width="${r * .27}" stroke-linecap="round" stroke-linejoin="round"/></g>`;

export const DIBUJOS = {
  /** sello redondo con check y cinta con texto */
  sello: (texto: string) => `<g filter="url(#cfs-pega)">
    <circle r="46" fill="#2FAE66"/><path d="M-46 0 A46 46 0 0 0 46 0 Z" fill="#1F7A47"/>
    <circle r="37" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 4" opacity=".7"/>
    <path d="M-16 -2 l11 11 l22 -24" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <g transform="translate(0 30)"><rect x="-50" y="-11" width="100" height="22" rx="5" fill="#123A26"/>
    <text y="6" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="600" font-size="16" fill="#fff" letter-spacing="1.5">${texto}</text></g></g>`,
  albaranOk: `<g filter="url(#cfs-pega)">
    <path d="M-34 -44 H18 L34 -28 V44 H-34 Z" fill="#FFFFFF"/><path d="M18 -44 V-28 H34 Z" fill="#E3E8E0"/>
    <rect x="-24" y="-30" width="30" height="5" rx="2.5" fill="#1F5A3A"/>
    <rect x="-24" y="-16" width="46" height="3.5" rx="1.75" fill="#C9D1C5"/><rect x="-24" y="-7" width="40" height="3.5" rx="1.75" fill="#C9D1C5"/>
    <rect x="-24" y="2" width="46" height="3.5" rx="1.75" fill="#C9D1C5"/><rect x="-24" y="11" width="30" height="3.5" rx="1.75" fill="#C9D1C5"/>
    <path d="M-22 30 q6 -10 12 0 t12 -2" fill="none" stroke="#1A1A1A" stroke-width="2.2" stroke-linecap="round"/>
    ${CHECK(30, 32, 17)}</g>`,
  facturaOk: `<g filter="url(#cfs-pega)">
    <path d="M-30 -44 H30 V44 l-7.5 -6 l-7.5 6 l-7.5 -6 l-7.5 6 l-7.5 -6 l-7.5 6 l-7.5 -6 l-7.5 6 Z" fill="#FFFFFF"/>
    <rect x="-20" y="-32" width="26" height="5" rx="2.5" fill="#1F5A3A"/>
    <rect x="-20" y="-18" width="40" height="3.5" rx="1.75" fill="#C9D1C5"/><rect x="-20" y="-9" width="34" height="3.5" rx="1.75" fill="#C9D1C5"/>
    <rect x="-20" y="0" width="40" height="3.5" rx="1.75" fill="#C9D1C5"/>
    <rect x="-20" y="14" width="40" height="7" rx="2" fill="#DDF1E5"/><rect x="2" y="15.5" width="16" height="4" rx="2" fill="#1F7A47"/>
    ${CHECK(28, 30, 17)}</g>`,
  cajaVacia: `<g filter="url(#cfs-pega)">
    <path d="M-30 -8 L-46 -26 L-14 -26 L2 -8 Z" fill="#E6CDA4"/><path d="M30 -8 L46 -26 L18 -26 L2 -8 Z" fill="#E6CDA4"/>
    <path d="M-30 -8 H30 V30 H-30 Z" fill="#D9B98A"/><path d="M-30 -8 H30 L24 -2 H-24 Z" fill="#8F6E45"/>
    <path d="M30 -8 L42 -16 V22 L30 30 Z" fill="#B8956A"/><path d="M-30 -8 L-18 -16 H42 L30 -8 Z" fill="#6E5333" opacity=".55"/></g>`,
  cajaOk: `<g filter="url(#cfs-pega)">
    <path d="M14 -10 L26 -18 V18 L14 26 Z" fill="#B8956A"/><rect x="-24" y="-10" width="38" height="36" rx="2" fill="#D9B98A"/><path d="M-24 -10 L-12 -18 H26 L14 -10 Z" fill="#E6CDA4"/>
    <rect x="-10" y="-10" width="9" height="36" fill="#2FAE66"/><path d="M-10 -10 L2 -18 H11 L-1 -10 Z" fill="#45C27A"/>
    ${CHECK(24, -16, 12)}</g>`,
  llave: `<g filter="url(#cfs-pega)"><g transform="rotate(-40)">
    <rect x="-5" y="-6" width="10" height="40" rx="5" fill="#C9CEC9"/><rect x="0" y="-6" width="5" height="40" rx="2.5" fill="#8D948F"/>
    <path d="M-13 -22 a14 14 0 1 0 26 0 l-6 6 h-14 z" fill="#C9CEC9"/><path d="M0 -8 a14 14 0 0 0 13 -14 l-6 6 h-7 z" fill="#8D948F"/>
    <rect x="-5" y="22" width="10" height="16" rx="5" fill="#E2453C"/><rect x="0" y="22" width="5" height="16" rx="2.5" fill="#B82E26"/></g>
    ${CHECK(20, -18, 12)}</g>`,
  llaveSola: `<g filter="url(#cfs-pega)"><g transform="rotate(-40)">
    <rect x="-5" y="-6" width="10" height="40" rx="5" fill="#C9CEC9"/><rect x="0" y="-6" width="5" height="40" rx="2.5" fill="#8D948F"/>
    <path d="M-13 -22 a14 14 0 1 0 26 0 l-6 6 h-14 z" fill="#C9CEC9"/><path d="M0 -8 a14 14 0 0 0 13 -14 l-6 6 h-7 z" fill="#8D948F"/>
    <rect x="-5" y="22" width="10" height="16" rx="5" fill="#E2453C"/><rect x="0" y="22" width="5" height="16" rx="2.5" fill="#B82E26"/></g></g>`,
  albaranBoli: `<g filter="url(#cfs-pega)">
    <path d="M-36 -42 H14 L30 -26 V42 H-36 Z" fill="#FFFFFF"/><path d="M14 -42 V-26 H30 Z" fill="#E3E8E0"/>
    <rect x="-26" y="-28" width="28" height="5" rx="2.5" fill="#1F5A3A"/>
    <rect x="-26" y="-14" width="44" height="3.5" rx="1.75" fill="#C9D1C5"/><rect x="-26" y="-5" width="38" height="3.5" rx="1.75" fill="#C9D1C5"/>
    <rect x="-26" y="4" width="44" height="3.5" rx="1.75" fill="#C9D1C5"/>
    <path d="M-24 28 q6 -10 12 0 t12 -2" fill="none" stroke="#1A1A1A" stroke-width="2.4" stroke-linecap="round"/>
    <g transform="translate(26 14) rotate(40)">
      <rect x="-6" y="-34" width="12" height="44" rx="2" fill="#F5C542"/><rect x="0" y="-34" width="6" height="44" rx="1.5" fill="#D9A520"/>
      <rect x="-6" y="-42" width="12" height="9" rx="3" fill="#E2453C"/><rect x="-6" y="-34" width="12" height="4" fill="#C9CEC9"/>
      <path d="M-6 10 L0 22 L6 10 Z" fill="#E6CDA4"/><path d="M-2 18 L0 22 L2 18 Z" fill="#1A1A1A"/></g></g>`,
  precio: `<g filter="url(#cfs-pega)">
    <g transform="rotate(-20)"><path d="M-34 -18 H14 L30 0 L14 18 H-34 Z" fill="#2FAE66"/><path d="M-34 4 H26.3 L14 18 H-34 Z" fill="#1F7A47"/>
    <circle cx="14" cy="0" r="4.5" fill="#fff"/>
    <text x="-12" y="9" text-anchor="middle" font-family="Oswald, sans-serif" font-weight="600" font-size="26" fill="#fff">€</text></g>
    <g transform="translate(18 18)"><rect x="10" y="10" width="9" height="24" rx="4.5" fill="#2B302C" transform="rotate(-45 14 22)"/>
    <circle r="17" fill="#C9CEC9"/><circle r="11.5" fill="#DDF3F8"/><path d="M-7 -4 a8 8 0 0 1 6 -5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g></g>`,
  cajaMas: `<g filter="url(#cfs-pega)">
    <path d="M14 -10 L26 -18 V18 L14 26 Z" fill="#B8956A"/><rect x="-24" y="-10" width="38" height="36" rx="2" fill="#D9B98A"/><path d="M-24 -10 L-12 -18 H26 L14 -10 Z" fill="#E6CDA4"/>
    <rect x="-10" y="-10" width="9" height="36" fill="#2FAE66"/><path d="M-10 -10 L2 -18 H11 L-1 -10 Z" fill="#45C27A"/>
    <g transform="translate(24 -16)"><circle r="12" fill="#2FAE66"/><path d="M-12 0 A12 12 0 0 0 12 0 Z" fill="#1F7A47"/><path d="M0 -6 V6 M-6 0 H6" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/></g></g>`,
  /** saco de patatas de siembra, con un brote */
  patatas: `<g filter="url(#cfs-pega)">
    <g transform="translate(-11 -35) rotate(-6) scale(1.05)"><path d="M0 2 V-9" stroke="#1F7A47" stroke-width="3" stroke-linecap="round"/><path d="M0 -7 C-3 -15 -11 -16 -14 -14 C-13 -7 -6 -4 0 -7 Z" fill="#2FAE66"/><path d="M0 -7 C3 -16 11 -18 15 -16 C14 -8 7 -4 0 -7 Z" fill="#45C27A"/></g><g transform="translate(-24 -21) rotate(-24)"><ellipse rx="15" ry="11" fill="#E0B36C"/><path d="M-15 0 A15 11 0 0 0 15 0 Q4.5 8.2 -15 0 Z" fill="#BF8C45"/><path d="M-8.2 -5.0 Q-3.0 -8.8 3.0 -7.7" fill="none" stroke="#F3D49C" stroke-width="2.6" stroke-linecap="round"/><circle cx="6.8" cy="-2.2" r="1.5" fill="#9A6C30"/><circle cx="-2.2" cy="1.1" r="1.3" fill="#9A6C30"/><circle cx="1.5" cy="6.6" r="1.3" fill="#8A5E28"/></g><g transform="translate(12 -23) rotate(22)"><ellipse rx="16" ry="11.5" fill="#E0B36C"/><path d="M-16 0 A16 11.5 0 0 0 16 0 Q4.8 8.6 -16 0 Z" fill="#BF8C45"/><path d="M-8.8 -5.2 Q-3.2 -9.2 3.2 -8.0" fill="none" stroke="#F3D49C" stroke-width="2.6" stroke-linecap="round"/><circle cx="7.2" cy="-2.3" r="1.5" fill="#9A6C30"/><circle cx="-2.4" cy="1.2" r="1.3" fill="#9A6C30"/><circle cx="1.6" cy="6.9" r="1.3" fill="#8A5E28"/></g><g transform="translate(-7 -25) rotate(-4)"><ellipse rx="17" ry="12" fill="#E0B36C"/><path d="M-17 0 A17 12 0 0 0 17 0 Q5.1 9.0 -17 0 Z" fill="#BF8C45"/><path d="M-9.4 -5.4 Q-3.4 -9.6 3.4 -8.4" fill="none" stroke="#F3D49C" stroke-width="2.6" stroke-linecap="round"/><circle cx="7.7" cy="-2.4" r="1.5" fill="#9A6C30"/><circle cx="-2.5" cy="1.2" r="1.3" fill="#9A6C30"/><circle cx="1.7" cy="7.2" r="1.3" fill="#8A5E28"/></g>
    <path d="M-40 -12 C-47 8 -46 30 -38 44 Q-8 50 24 44 C32 30 33 8 26 -12 Z" fill="#D9B98A"/>
    <path d="M8 -12 C16 10 15 32 6 47 Q16 46 24 44 C32 30 33 8 26 -12 Z" fill="#BE9A68"/>
    <path d="M-44.5 12 Q-8 19 30.5 12 L30 27 Q-8 34 -43.5 27 Z" fill="#2FAE66"/><path d="M14 14.6 L30.5 12 L30 27 L13 30 Z" fill="#1F7A47"/>
    <path d="M-43 -16 Q-8 -8 29 -16 Q33 -10 28 -5 Q-8 3 -42 -5 Q-47 -10 -43 -16 Z" fill="#E9D2AA"/><path d="M12 -13.4 L29 -16 Q33 -10 28 -5 L11 -2.3 Q14 -8 12 -13.4 Z" fill="#CFAE7C"/>
    <g transform="translate(37 37) rotate(-12)"><ellipse rx="16" ry="11.5" fill="#E0B36C"/><path d="M-16 0 A16 11.5 0 0 0 16 0 Q4.8 8.6 -16 0 Z" fill="#BF8C45"/><path d="M-8.8 -5.2 Q-3.2 -9.2 3.2 -8.0" fill="none" stroke="#F3D49C" stroke-width="2.6" stroke-linecap="round"/><circle cx="7.2" cy="-2.3" r="1.5" fill="#9A6C30"/><circle cx="-2.4" cy="1.2" r="1.3" fill="#9A6C30"/><circle cx="1.6" cy="6.9" r="1.3" fill="#8A5E28"/></g><g transform="translate(45 27) rotate(24) scale(0.8)"><path d="M0 2 V-9" stroke="#1F7A47" stroke-width="3" stroke-linecap="round"/><path d="M0 -7 C-3 -15 -11 -16 -14 -14 C-13 -7 -6 -4 0 -7 Z" fill="#2FAE66"/><path d="M0 -7 C3 -16 11 -18 15 -16 C14 -8 7 -4 0 -7 Z" fill="#45C27A"/></g></g>`,
  cono: `<g filter="url(#cfs-pega)"><path d="M-14 22 L-4 -22 H4 L14 22 Z" fill="#F28C28"/><path d="M-9 0 H9 L11 9 H-11 Z" fill="#fff"/><path d="M-6.5 -12 H6.5 L7.5 -6 H-7.5 Z" fill="#fff"/>
    <rect x="-20" y="20" width="40" height="7" rx="2" fill="#D96F14"/></g>`,
};

/** Parte redonda de la rueda: igual la gire o no, así que puede ir dentro del filtro sin animarse. */
export const ruedaFija = (cx: number) =>
  `<circle cx="${cx}" cy="128" r="23" fill="#1A1A1A"/><circle cx="${cx}" cy="128" r="12.5" fill="#C9CEC9"/><circle cx="${cx}" cy="128" r="5" fill="#8D948F"/>`;
/** Los tornillos de la llanta: lo único que se ve girar. */
export const tornillos = (cx: number) => {
  let h = '';
  for (let a = 0; a < 360; a += 45) h += `<circle cx="${cx}" cy="119.5" r="1.6" fill="#8D948F" transform="rotate(${a} ${cx} 128)"/>`;
  return h;
};

export function rueda(cx: number, pinchada: boolean) {
  if (pinchada) return `<ellipse cx="${cx}" cy="138" rx="30" ry="13" fill="#1A1A1A"/><ellipse cx="${cx}" cy="136" rx="13" ry="7" fill="#C9CEC9"/><circle cx="${cx}" cy="136" r="3.5" fill="#8D948F"/>`;
  return `<g class="peg-rueda">${ruedaFija(cx)}${tornillos(cx)}</g>`;
}

export const CALCO = '<g transform="translate(268 68) scale(.24)" filter="url(#cfs-pega)">'
  + '<image href="/brand/logo-tejado.png" x="-28" y="-46" width="56" height="42.8"/><image href="/brand/logo-palabra.png" x="-95" y="2" width="190" height="39.6"/></g>';


export { CAMION_CUERPO };
