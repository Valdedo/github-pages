// La presentación de la versión 2027 (Andrés, 30/12/2026: «una breve introducción de los cambios cuando la abran por primera vez»).
// La cuenta Javi (31/12/2026: «quiero que sea este propio asistente el que les presente las novedades… y para lo que lo pueden usar»).
// Sale una vez por persona y aparato, después de la animación de abrir, y cada uno ve la suya: lo que cambia para él y nada más.
// Melchor, Manolo y la tableta del mostrador no tienen a Javi: ahí solo lo presenta, sin prometer que se le pueda preguntar.
// Se puede volver a ver en Más. Si cambian los nombres de los apartados, cambiarlos aquí.
import { html, U, Ico, Logo, useState, useEffect, useRef, yo, rol } from './nucleo.js';
import { Javi } from './asis/javi.js';
import { abreAsis, javiQuitado, seHabla, PARA_QUE, boca } from './asis/asis.js';

const CLAVE = 'cf27hola', quien = () => (yo().rol === 'tienda' && yo().n === 'La tienda' ? 'tienda' : yo().n);
const vistas = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '[]'); } catch { return []; } };
const ancho = () => matchMedia('(min-width:1000px)').matches;

/* t y x: lo que dice · va: [antes, ahora, icono de ahora] · pasos: [icono, qué, detalle] · boton: sale como está en la pantalla · pie: lo último */
const P = {
  tienda: (n, javi) => [
    n === 'La tienda' ? { t: 'Hola', x: 'Soy Javi, el ayudante nuevo de la app. Estrena versión y me toca contaros los cambios. Es un minuto.' } : { t: `Hola, ${n}`, x: 'Soy Javi, el ayudante nuevo de la app. Estrena versión y me toca contarte los cambios. Es un minuto.' },
    { t: 'Dónde está cada cosa', x: 'Los datos son los de siempre. Lo que cambia es el sitio.', va: [['Lo pendiente de cada día', 'Hoy', 'hoy'], ['Tarifas y Consultar precio', 'Precios', 'precios'], ['Pedidos, Reparaciones y Patatas', 'Encargos', 'encargos'], ...(ancho() ? [['Ventas y Compras', 'Albaranes', 'albaranes'], ['Órdenes de carga', 'Cargas', 'camion'], ['Clientes, etiquetas y lo demás', 'Más', 'puntos']] : [['Ventas, Compras y Órdenes de carga', 'Albaranes', 'albaranes'], ['Turnos y todo lo demás', 'Más', 'puntos']])] },
    { t: 'Lo que antes no había', x: 'Cuatro cosas que vienen bien a diario.', pasos: [['lupa', 'Buscar desde Hoy', 'Un precio, un cliente o un albarán.'], ['firma', 'Al firmar, la copia', 'En papel, WhatsApp o correo. Y vuelve sola a la lista.'], ['falta', 'Lo que falta en la tienda', 'Se apunta y le llega a Andrés.'], ['bas', 'La papelera', 'Lo que borres sin querer está ahí 30 días.']] },
    ...(javi ? [
      { t: 'Y luego estoy yo', x: `Este es mi botón. ${ancho() ? 'Está en la esquina de abajo, a la derecha.' : 'Está abajo, a la derecha.'}`, boton: true, pasos: [['edi', 'Tócame', 'Y me escribes lo que necesites.'], ...(seHabla() ? [['mic', 'Mantenme pulsado', 'Y me hablas. Te contesto hablando.']] : [['mic', 'O díctame', 'Con el micrófono del teclado.']])] },
      { t: 'Pídeme lo que quieras', x: 'Háblame normal, como a uno más de la tienda.', pasos: PARA_QUE, pie: 'No firmo, no borro y no cambio precios, así que no puedes romper nada.', prueba: true },
    ] : []),
  ],
  /* La tableta del mostrador abre en precios, sin menú: ahí lo que hay que saber es otra cosa */
  tableta: (n, javi) => [
    { t: 'Hola', x: 'Soy Javi, el ayudante nuevo de la app, que estrena versión. Esta tableta abre directa en los precios, en grande.' },
    { t: 'En el mostrador', x: `Tres cosas y listo.${javi ? ' A mí me tenéis en el ordenador y en los móviles.' : ''}`, pasos: [['precios', 'Busca o toca', 'El precio sale en grande, con IVA.'], ['cesta', 'Cada toque en la foto suma uno', 'La cuenta está arriba, a la derecha.'], ['salir', 'Lo demás de la app', 'En el botón de salir, arriba del todo.']] },
  ],
  reparto: n => [
    { t: `Hola, ${n}`, x: 'Soy Javi, el ayudante de la app. Tiene otra cara, pero se hace lo mismo que antes.' },
    { t: 'Para cargar', x: 'Tres pasos, siempre los mismos.', pasos: [['camion', 'Toca la carga', 'Sale en Hoy, con tu horario.'], ['ok', 'Marca lo que subes', 'O todo de una vez.'], ['sig', 'Dale a «Listo para llevar»', 'Ya puedes salir.']] },
    { t: 'Al entregar', x: 'Según esté el cliente o no.', pasos: [['firma', 'Si está, que firme', 'Con el dedo, en tu móvil.'], ['foto', 'Si no, toca «No está»', 'Y haz una foto de cómo queda.']], pie: 'Y ya está. No hay más.' },
  ],
  consulta: n => [
    { t: `Hola, ${n}`, x: 'Soy Javi, el ayudante de la app. Tiene otra cara, pero tienes lo mismo que antes.' },
    { t: ancho() ? 'A la izquierda, dos botones' : 'Abajo, dos botones', x: 'Los precios y los vencimientos. No hay más que aprender.', pasos: [['precios', 'Precios', 'Busca por el nombre o la medida.'], ['banco', 'Vencimientos', 'Lo que carga el banco y cuándo.']] },
  ],
};
/* A Andrés no le sale sola (la tiene desde Navidad): la ve desde Más, la de cada uno */
export const debeHola = () => rol() !== 'admin' && !vistas().includes(quien());
export const abreHola = (r, n) => { U.hola = { r: r || (document.querySelector('.a27 .tb') ? 'tableta' : rol() === 'admin' ? 'tienda' : rol()), n: n || yo().n }; U.pinta(); };
const cierraHola = () => { if (rol() !== 'admin') try { localStorage.setItem(CLAVE, JSON.stringify([...new Set([...vistas(), quien()])])); } catch { /* sin sitio: volverá a salir */ } U.hola = null; U.pinta(); };

/* Las letras van saliendo mientras mueve la boca. Las que faltan ya ocupan su sitio, para que no se mueva nada */
const LETRA = 21, quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function Dice({ p, habla, foco }) {
  const [n, sn] = useState(quieto() ? p.x.length : 0);
  useEffect(() => {
    if (quieto()) return; const t0 = Date.now() + 260; habla.current = true;
    const i = setInterval(() => { const k = Math.max(0, Math.min(p.x.length, Math.floor((Date.now() - t0) / LETRA))); sn(k); if (k >= p.x.length) { habla.current = false; clearInterval(i); } }, 45);
    return () => { habla.current = false; clearInterval(i); };
  }, []);
  return html`<div class="hola-b"><h1 tabindex="-1" ref=${foco}>${p.t}</h1><p aria-hidden="true">${p.x.slice(0, n)}<i>${p.x.slice(n)}</i></p><p class="solo-voz">${p.x}</p></div>`;
}
export function Hola() {
  const { r, n } = U.hola, L = P[r](n, !javiQuitado()), [i, si] = useState(0), z = useRef(), p = L[Math.min(i, L.length - 1)], fin = i >= L.length - 1, x0 = useRef(null), habla = useRef(false), salta = useRef(Date.now() + 1500);
  const va = k => { if (k >= L.length) return cierraHola(); if (k >= 0) { salta.current = k === L.length - 1 ? Date.now() + 1100 : 0; si(k); } };
  const lee = () => ({ est: habla.current ? 'habla' : 'calma', niv: habla.current ? boca() : 0, hasta: salta.current, duerme: true });
  useEffect(() => { document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; }; }, []);
  useEffect(() => { z.current?.focus({ preventScroll: true }); const k = e => { if (e.key === 'Escape') { e.stopPropagation(); cierraHola(); } if (e.key === 'ArrowRight') va(Math.min(i + 1, L.length - 1)); if (e.key === 'ArrowLeft') va(i - 1); }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [i]);
  return html`<div class="hola" role="dialog" aria-modal="true" aria-label="Qué cambia en la app" onTouchStart=${e => { x0.current = e.touches[0].clientX; }} onTouchEnd=${e => { const d = e.changedTouches[0].clientX - (x0.current ?? 0); if (Math.abs(d) > 60) va(d < 0 ? Math.min(i + 1, L.length - 1) : i - 1); }}>
    <header>${!fin && html`<button class="bt lin" onClick=${cierraHola}>Saltar</button>`}</header>
    <div class=${'hola-c' + (p.va || p.pasos ? (p.va || p.pasos.length > 3 ? ' larga' : '') : ' solo')}><${Dice} key=${'d' + i} p=${p} habla=${habla} foco=${z}/>
      ${p.boton ? html`<span class="hola-j bot" key="b"><i/><span><${Javi} lee=${lee} clip=${[40, 48, 31]}/></span></span>` : html`<span class="hola-j" key="j"><${Javi} lee=${lee}/></span>`}
      <div class="hola-t" key=${'t' + i}>${p.va ? html`<ul class="hola-v">${p.va.map(([a, b, ic]) => html`<li><span>${a}</span><b><${Ico} n=${ic} t=${22}/>${b}</b></li>`)}</ul>`
        : p.pasos ? html`<ol class="hola-p">${p.pasos.map(([ic, a, b]) => html`<li><span class="av v"><${Ico} n=${ic} t=${24} g=${2.2}/></span><span><b>${a}</b><small>${b}</small></span></li>`)}</ol>` : html`<div class="hola-l"><${Logo}/><span>Versión 2027</span></div>`}
        ${p.pie && html`<p class="nota">${p.pie}</p>`}</div></div>
    <footer><div class="hola-n" role="img" aria-label=${`${i + 1} de ${L.length}`}>${L.map((_, k) => html`<i class=${k === i ? 'on' : ''}></i>`)}</div><button class="bt f g t" onClick=${() => va(i + 1)}>${fin ? 'Empezar' : 'Siguiente'}</button><div class="hola-a">${i > 0 && html`<button class="bt lin" onClick=${() => va(i - 1)}>Atrás</button>`}${fin && p.prueba && html`<button class="bt lin" onClick=${() => { cierraHola(); abreAsis(); }}>Preguntarle algo</button>`}</div></footer></div>`;
}
