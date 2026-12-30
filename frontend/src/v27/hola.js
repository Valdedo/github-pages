// La presentación de la versión 2027 (Andrés, 30/12/2026: «una breve introducción de los cambios cuando la abran por primera vez»).
// Sale una vez por persona y aparato, después de la animación de abrir, y cada uno ve la suya: lo que cambia para él y nada más.
// Se puede volver a ver en Más. Si cambian los nombres de los apartados, cambiarlos aquí.
import { html, U, Ico, useState, useEffect, useRef, yo, rol } from './nucleo.js';
import { Escena, Dormido, Ilus } from './pegatinas.js';

const CLAVE = 'cf27hola', quien = () => (yo().rol === 'tienda' && yo().n === 'La tienda' ? 'tienda' : yo().n);
const vistas = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '[]'); } catch { return []; } };
const ancho = () => matchMedia('(min-width:1000px)').matches;

/* d: el dibujo · t: título · x: texto · va: [antes, ahora, icono de ahora] · pasos: [icono, qué, detalle] */
const P = {
  tienda: n => [
    { d: 'camion', t: n === 'La tienda' ? 'La app estrena versión' : `Hola, ${n}`, x: `${n === 'La tienda' ? '' : 'La app estrena versión. '}Los datos son los de siempre: cambia cómo se ve y dónde está cada cosa.` },
    { t: 'Dónde está ahora', va: [['Lo pendiente de cada día', 'Hoy', 'hoy'], ['Tarifas y Consultar precio', 'Precios', 'precios'], ['Pedidos, Reparaciones y Patatas', 'Encargos', 'encargos'], ...(ancho() ? [['Ventas y Compras', 'Albaranes', 'albaranes'], ['Órdenes de carga', 'Cargas', 'camion'], ['Clientes, etiquetas y lo demás', 'Más', 'puntos']] : [['Ventas, Compras y Órdenes de carga', 'Albaranes', 'albaranes'], ['Turnos y todo lo demás', 'Más', 'puntos']])] },
    { d: 'nota', t: 'Apuntar, en una frase', x: 'Escribe o dicta «Para José, 4 rejillas de 20, pedir a Zabaleta». La app sabe si es un pedido, una reparación, un recado o algo que falta en la tienda.' },
    { d: 'firmado', t: 'Al firmar', x: 'El albarán ya no se queda en la pantalla. Eliges cómo dar la copia (papel, WhatsApp o correo) y vuelve sola a la lista.' },
  ],
  /* La tableta del mostrador abre en precios, sin menú: ahí lo que hay que saber es otra cosa */
  tableta: () => [
    { d: 'camion', t: 'La app estrena versión', x: 'Esta tableta abre directa en los precios, en grande.' },
    { t: 'En el mostrador', pasos: [['precios', 'Busca o toca', 'El precio sale en grande, con IVA.'], ['cesta', 'Cada toque en la foto suma uno', 'La cuenta está arriba, a la derecha.'], ['salir', 'Lo demás de la app', 'En el botón de salir, arriba del todo.']] },
  ],
  reparto: n => [
    { d: 'camion', t: `Hola, ${n}`, x: 'La app tiene otra cara, pero se hace lo mismo que antes.' },
    { t: 'Para cargar', pasos: [['camion', 'Toca la carga', 'Sale en Hoy, con tu horario.'], ['ok', 'Marca lo que subes', 'O todo de una vez.'], ['sig', 'Dale a «Listo para llevar»', 'Ya puedes salir.']] },
    { d: 'entregado', t: 'Al entregar', x: 'Que firme el cliente con el dedo. Si no está, toca «No está» y haz una foto de cómo queda.' },
  ],
  consulta: n => [
    { d: 'camion', t: `Hola, ${n}`, x: 'La app tiene otra cara. Tienes lo mismo que antes: los precios y los vencimientos.' },
    { t: ancho() ? 'A la izquierda, dos botones' : 'Abajo, dos botones', pasos: [['precios', 'Precios', 'Busca por el nombre o la medida.'], ['banco', 'Vencimientos', 'Lo que carga el banco y cuándo.']] },
  ],
};
/* A Andrés no le sale sola (la tiene desde Navidad): la ve desde Más, la de cada uno */
export const debeHola = () => rol() !== 'admin' && !vistas().includes(quien());
export const abreHola = (r, n) => { U.hola = { r: r || (document.querySelector('.a27 .tb') ? 'tableta' : rol() === 'admin' ? 'tienda' : rol()), n: n || yo().n }; U.pinta(); };
const cierraHola = () => { if (rol() !== 'admin') try { localStorage.setItem(CLAVE, JSON.stringify([...new Set([...vistas(), quien()])])); } catch { /* sin sitio: volverá a salir */ } U.hola = null; U.pinta(); };

export function Hola() {
  const { r, n } = U.hola, L = P[r](n), [i, si] = useState(0), z = useRef(), p = L[i], fin = i === L.length - 1, x0 = useRef(null);
  const va = k => { if (k >= L.length) return cierraHola(); if (k >= 0) si(k); };
  useEffect(() => { document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; }; }, []);
  useEffect(() => { z.current?.focus({ preventScroll: true }); const k = e => { if (e.key === 'Escape') { e.stopPropagation(); cierraHola(); } if (e.key === 'ArrowRight') va(Math.min(i + 1, L.length - 1)); if (e.key === 'ArrowLeft') va(i - 1); }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [i]);
  return html`<div class="hola" role="dialog" aria-modal="true" aria-label="Qué cambia en la app" onTouchStart=${e => { x0.current = e.touches[0].clientX; }} onTouchEnd=${e => { const d = e.changedTouches[0].clientX - (x0.current ?? 0); if (Math.abs(d) > 60) va(d < 0 ? Math.min(i + 1, L.length - 1) : i - 1); }}>
    <header>${!fin && html`<button class="bt lin" onClick=${cierraHola}>Saltar</button>`}</header>
    <div class="hola-c" key=${i}>${p.d === 'camion' ? html`<${Dormido} despierto/>` : p.d === 'nota' ? html`<${Ilus} d="nota" t=${190}/>` : p.d ? html`<${Escena} k=${p.d}/>` : null}
      <h1 tabindex="-1" ref=${z}>${p.t}</h1>${p.x && html`<p>${p.x}</p>`}
      ${p.va && html`<ul class="hola-v">${p.va.map(([a, b, ic]) => html`<li><span>${a}</span><b><${Ico} n=${ic} t=${22}/>${b}</b></li>`)}</ul>`}
      ${p.pasos && html`<ol class="hola-p">${p.pasos.map(([ic, a, b]) => html`<li><span class="av v"><${Ico} n=${ic} t=${24} g=${2.2}/></span><span><b>${a}</b><small>${b}</small></span></li>`)}</ol>`}</div>
    <footer><div class="hola-n" role="img" aria-label=${`${i + 1} de ${L.length}`}>${L.map((_, k) => html`<i class=${k === i ? 'on' : ''}></i>`)}</div><button class="bt f g t" onClick=${() => va(i + 1)}>${fin ? 'Empezar' : 'Siguiente'}</button>${i > 0 ? html`<button class="bt lin" onClick=${() => va(i - 1)}>Atrás</button>` : html`<span class="hola-h"></span>`}</footer></div>`;
}
