// Las pantallas de la versión 2027 van escritas en plantillas `html` (htm) sobre React.
import { createElement, Fragment, Children, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import htm from 'htm';

const NOMBRE = { class: 'className', for: 'htmlFor', autofocus: 'autoFocus', autocomplete: 'autoComplete', inputmode: 'inputMode', enterkeyhint: 'enterKeyHint',
  maxlength: 'maxLength', tabindex: 'tabIndex', 'stroke-width': 'strokeWidth', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray', 'fill-opacity': 'fillOpacity', 'text-anchor': 'textAnchor', 'font-size': 'fontSize', 'font-weight': 'fontWeight', referrerpolicy: 'referrerPolicy' };
const estilos = new Map();
/* «width:40%;--n:2» → { width: '40%', '--n': '2' } */
const estilo = s => {
  if (estilos.has(s)) return estilos.get(s);
  const o = {};
  for (const p of s.split(';')) {
    const i = p.indexOf(':');
    if (i < 0) continue;
    const k = p.slice(0, i).trim(), v = p.slice(i + 1).trim();
    if (k) o[k.startsWith('--') ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
  }
  if (estilos.size < 2000) estilos.set(s, o);
  return o;
};
function h(tipo, props, ...hijos) {
  let p = props;
  if (typeof tipo === 'string' && props) {
    p = {};
    for (const k in props) {
      const v = props[k];
      if (k === 'style' && typeof v === 'string') { p.style = estilo(v); continue; }
      const texto = (tipo === 'input' && props.type !== 'file') || tipo === 'textarea';
      p[k === 'onInput' && texto ? 'onChange' : NOMBRE[k] || k] = v;
    }
  }
  // Las listas llevan su clave puesta sola (la suya si la traen)
  return createElement(tipo, p, ...hijos.map(x => (Array.isArray(x) ? Children.toArray(x) : x)));
}
const plantilla = htm.bind(h);
export const html = (...a) => { const r = plantilla(...a); return Array.isArray(r) ? createElement(Fragment, null, ...r) : r; };
export { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback };
