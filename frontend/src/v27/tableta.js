// Modo tableta: junto al ordenador de ventas. A la izquierda se busca o se navega por las tarifas; a la derecha, el precio
// en grande y la cuenta del cliente. Todo se toca con el dedo. El coste, tapado (el cliente ve la pantalla).
import { html, S, U, pon, ir, cambia, volver, cierra, Ico, Logo, Seccion, Largo, Girando, eur, useState, useEffect, pl } from './nucleo.js';
import { DB, TAB, TARIFAS, Buscador, ResPrecios, Lista, NoEsta, Art, Foto, Uso, Escalas, nomTar, precioTxt, porUd, detalle, eur3, suma, enCuenta, cuantos, nCuenta, entero, verCuenta, total, lineas, faltaHoja, yaFalta, PROV, etiquetaHoja, costeHoja, sumaMano } from './precios.js';
import { calculadora } from './calc.js';
import { descansa } from './salva.js';

/* La pantalla no se apaga mientras se usa (donde el navegador deja) */
const despierta = () => { let l = null; const pide = () => { if (!document.hidden && !descansa.si) navigator.wakeLock?.request('screen').then(x => { l = x; }).catch(() => {}); }; const suelta = () => l?.release().catch(() => {}); pide(); document.addEventListener('visibilitychange', pide); addEventListener('cf-despierta', pide); addEventListener('cf-duerme', suelta); return () => { document.removeEventListener('visibilitychange', pide); removeEventListener('cf-despierta', pide); removeEventListener('cf-duerme', suelta); suelta(); }; };
const entera = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen?.().catch(() => {}); };
const vibra = () => { try { navigator.vibrate?.(12); } catch { /* nada */ } };
const uno = x => { if (x.p == null) return; suma(x.id, 1); vibra(); };

let sel0 = null;
export function Tableta({ p }) {
  const [sel, ss] = useState(sel0), [q, sq] = useState(''), [, rep] = useState(0);
  const elige = x => { sel0 = x.id; ss(x.id); if (S.vistos[0] !== x.id) pon(s => { s.vistos = [x.id, ...s.vistos.filter(i => i !== x.id)].slice(0, 12); }); };
  TAB.toca = elige; TAB.sel = sel;
  useEffect(() => { TAB.toca = elige; const f = despierta(), c = () => rep(n => n + 1); document.addEventListener('fullscreenchange', c); return () => { TAB.toca = null; TAB.sel = null; f(); document.removeEventListener('fullscreenchange', c); }; }, []);
  const alto = () => document.querySelectorAll('.tb-i,.tb-m').forEach(e => e.scrollTo(0, 0));
  useEffect(() => { alto(); sq(''); if (matchMedia('(max-width:899px)').matches) { sel0 = null; ss(null); } }, [p]);
  useEffect(() => { if (q.length === 1) alto(); }, [q]);
  const [que, prov, fam, tipo] = p.split('-'), t = prov && DB.t[prov], f = t && que === 'familia' ? t.fams[fam] : null, x = sel && DB.idx.get(sel), T = TARIFAS();
  const vis = S.vistos.map(i => DB.idx.get(i)).filter(Boolean).slice(0, 6), cortas = t && t.n <= 60, tit = q ? `Buscando «${q}»` : f ? f.n : prov ? nomTar(prov) : 'Precios';
  const atras = () => (q ? sq('') : volver(que === 'familia' ? 'tableta-tarifa-' + prov : 'tableta'));
  const n = S.cuenta.length;
  return html`<section class="tb">
    <header><button class="tb-l" aria-label="Al principio" onClick=${() => { sq(''); if (p) ir('tableta'); }}><${Logo}/></button><${Buscador} q=${q} set=${sq} ph="Nombre, medida o código"/>
      <button class=${'tb-c' + (n ? ' hay' : '')} onClick=${verCuenta}><${Ico} n="cesta" t=${26}/><span>${n ? eur(total()) : 'Cuenta'}</span>${n > 0 && html`<i>${n}</i>`}</button>
      <button class="tb-b" aria-label="Calculadora" onClick=${() => calculadora({ suma: (v, que, d) => { cierra(); sumaMano(v, que, d, 'Sumado a la cuenta'); } })}><${Ico} n="calc" t=${26}/></button><button class="tb-b" aria-label="Pantalla completa" onClick=${entera}><${Ico} n="entera" t=${26}/></button><button class="tb-b" aria-label="Salir del modo tableta" onClick=${() => { try { sessionStorage.setItem('cf27sal', '1'); } catch { /* nada */ } TAB.toca = null; cambia('hoy'); }}><${Ico} n="salir" t=${26}/></button></header>
    <div class=${'tb-m' + (x ? ' con' : '')}><main class="tb-i">
      ${(q || prov) && html`<div class="tb-t"><button aria-label="Volver" onClick=${atras}><${Ico} n="volver" t=${30} g=${2.1}/></button><h1>${tit}</h1></div>`}
      ${q ? html`<${ResPrecios} q=${q}/>`
      : !prov ? html`<div class="tb-tar">${T.length ? T.map(([k, nom, foto, sub]) => html`<button key=${k} onClick=${() => ir('tableta-tarifa-' + k)}><span class="im"><${Foto} f=${foto}/></span><b>${nom}</b><span>${DB.falla[k] ? 'No se pudo leer' : sub}</span></button>`) : html`<${Girando} t="Leyendo las tarifas…"/>`}</div>
        ${vis.length > 0 && html`<${Seccion} t="Lo último que miraste" cols>${vis.map(y => html`<${Art} key=${y.id} x=${y}/>`)}<//>`}`
      : !t ? html`<${NoEsta} p=${prov}/>`
      : cortas ? t.fams.flatMap(y => y.gs).map(g => html`<${Seccion} key=${g.n} t=${g.n}><div class="tb-ar">${g.arts.map(y => { const c = enCuenta(y.id); return html`<div class=${'tb-a' + (sel === y.id ? ' sel' : '')} key=${y.id}><button class="tb-a1" onClick=${() => { elige(y); uno(y); }}><span class="im"><${Foto} x=${y}/></span><b>${precioTxt(y)}</b><span>${y.n}</span>${detalle(y) && html`<small>${detalle(y)}</small>`}</button>${c > 0 && html`<i>${nCuenta(c)}</i><button class="tb-me" aria-label=${'Quitar uno de ' + y.n} onClick=${() => { suma(y.id, -1); vibra(); }}>−</button>`}</div>`; })}</div><//>`)
      : f ? html`<${Lista} key=${p} clave=${prov + fam} tar=${prov} gs=${f.gs} tipo0=${tipo}/>`
      : que === 'familia' ? html`<p class="tar">Eso ya no está en la tarifa.</p>`
      : html`<div class="tb-tar">${t.fams.map((y, i) => html`<button key=${y.n} onClick=${() => ir(`tableta-familia-${prov}-${i}`)}><span class="im"><${Foto} f=${y.gs[0].i}/></span><b>${y.n}</b><span>${pl(y.num, 'precio')}</span></button>`)}</div>`}
      </main>${x ? html`<${Lado} x=${x} quita=${() => { sel0 = null; ss(null); }}/>` : html`<aside class="tb-d vacia"><${Ico} n="precios" t=${54} g=${1.4}/><b>Toca un artículo</b><span>Aquí sale su precio en grande.</span></aside>`}</div></section>`;
}
/* El precio elegido. Tocar la foto suma uno a la cuenta */
function Lado({ x, quita }) {
  const v = x.p, n = enCuenta(x.id), [e, c] = (v ?? 0).toFixed(2).split('.');
  return html`<aside class="tb-d"><button class="tb-x" aria-label="Cerrar" onClick=${quita}><${Ico} n="x" t=${24}/></button>
    <button class="tb-f" aria-label=${`Sumar uno de ${x.n} a la cuenta`} disabled=${v == null} onClick=${() => uno(x)}><${Foto} x=${x}/>${n > 0 && html`<i key=${n}>${nCuenta(n)}</i>`}</button>
    <h2>${x.n}</h2>${detalle(x) && html`<p class="tb-de">${detalle(x)}</p>`}
    ${v == null ? html`<p class="tb-de">Sin precio de venta.</p>` : html`<div class="tb-p"><b>${x.a && html`<i>≈</i>`}${v < 1 && Math.round(v * 1000) % 10 ? html`0<sup>,${String(Math.round(v * 1000)).padStart(3, '0')} €</sup>` : html`${Number(e).toLocaleString('es-ES')}<sup>,${c} €</sup>`}</b><span>${porUd(x)}, con IVA</span></div>
    <dl class="tb-dt">${x.s != null && html`<div><dt>Sin IVA</dt><dd>${eur3(x.s)}</dd></div>`}${x.c && html`<div><dt>Código</dt><dd>${x.c}</dd></div>`}</dl>
    ${n ? html`<div class="tb-n"><button aria-label="Quitar uno" onClick=${() => suma(x.id, -1)}>−</button><button class="nn" aria-label="Escribir cuántos" onClick=${() => cuantos(x.id)}>${nCuenta(n)}</button><button aria-label="Añadir uno" onClick=${() => uno(x)}>+</button><span>${eur(n * v)}</span></div>` : html`<div class="bts"><button class="bt f g" onClick=${() => uno(x)}>Sumar a la cuenta</button><button class="bt g" onClick=${() => cuantos(x.id)}>Varios</button></div>`}`}
    <div class="accs">${x.co && html`<button onClick=${() => costeHoja(x)}><${Ico} n="ojo"/>Coste</button>`}<button disabled=${yaFalta(entero(x))} onClick=${() => faltaHoja(entero(x), PROV[x.t] || '')}><${Ico} n="falta"/>${yaFalta(entero(x)) ? 'Ya en Faltas' : 'Se acaba'}</button>${v != null && html`<button onClick=${() => etiquetaHoja(x)}><${Ico} n="imp"/>Etiqueta</button>`}</div>
    <${Escalas} x=${x}/><${Uso} x=${x}/></aside>`;
}
