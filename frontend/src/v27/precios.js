// Precios: un solo sitio para buscar, mirar, sacar la etiqueta, sumar la cuenta y apuntar que falta.
import { una } from './album.js';
import { calculadora } from './calc.js';
import { html, S, U, pon, haz, avisa, hoja, cierra, ir, cambia, volver, abre, fuera, api, Ico, Precio, Cab, Fila, Seccion, Largo, Girando, eur, llano, useState, useRef, useEffect, copiar, esAdmin, esManolo, yo, cli, pl, tel, Av, Tejado, proveedores } from './nucleo.js';
import { bonito } from './datos.js';
import { claveFamilia, fotoArticulo, pegatina, PEGATINA_PROVEEDOR, conIva, totalEscala, mesLargo, webDe } from '../lib/tarifas';
import { anadirEtiquetas, estaEnEtiquetas, quitarEtiqueta, useEtiquetasTarifa, vaciarEtiquetas } from '../lib/etiquetasTarifa';
import { EscanerCodigo } from '../components/EscanerCodigo';
import '../pages/recibir.css';

export const DB = { arts: null, orden: {}, idx: new Map(), t: {}, lista: null, falla: {}, cuando: 0, leyendo: false };
const UD = { ud: 'Por unidad', saco: 'Por saco', bolsa: 'Por bolsa', kg: 'Por kilo', m: 'Por metro', rollo: 'Por rollo', caja: 'Por caja', paca: 'Por paca', cubo: 'Por cubo', bot: 'Por bote' };
const PALABRAS = { gas: 'bombona gas butano propano', morteros: 'saco obra', piensos: 'pienso comida animales', sabio: 'malla alambre valla', silva: 'malla valla ganado', inyectometal: 'fontaneria agua laton', tornilleria: 'tornillo tornilleria', ladrillos: 'ladrillo', dinak: 'chimenea tubo estufa', pladur: 'placa yeso' };

/* Un nombre corto y fijo para cada artículo (vale entre un día y otro y cabe en la dirección) */
const huella = t => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
export const idDe = (prov, ref) => `${prov}.${huella(ref)}`;
const por = s => (s || '').replace(/(\d)\s*[Xx*]\s*(?=\d)/g, '$1×');
/* «TUBO CUADRADO 50X50» → «Tubo cuadrado 50×50» (las siglas se quedan) */
const SIGLAS = /^(IPN|IPE|HEB|UPN|PVC|PE|PP|ABS|DIN|ISO|INOX|AISI|MT|CU|PN\d*|SN\d*|DN\d*|PEX|EPDM|HTA|M\d.*|H|M|T|TT|TTMU|RF|TDT|TC|DP|SW|GLP|LED|SDS|WC|II|III|IV)$/;
const frase = t => { t = por((t || '').trim()); if (t !== t.toUpperCase() || !/[A-ZÁÉÍÓÚÑ]{4}/.test(t)) return t; return t.split(' ').map((w, i) => (SIGLAS.test(w) || /\d/.test(w) ? w : i ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())).join(' '); };

/* Cada familia, por subcategorías; las piezas que repiten medida vuelven a su grupo (como en `seccionesDe` de Tarifas) */
function partes(f) {
  const suelto = new Map(), usados = new Set(), o = [];
  for (const g of f.grupos) if (!g.titulo) for (const m of g.medidas) suelto.set(m.ref, m);
  for (const g of f.grupos) {
    if (g.titulo) { const it = [...g.medidas]; for (const r of g.repes || []) { const m = suelto.get(r); if (m) { usados.add(r); const i = it.map(x => x.valor).lastIndexOf(m.valor); it.splice(i < 0 ? it.length : i + 1, 0, m); } } o.push({ s: g.seccion, n: g.titulo, it }); }
    else for (const m of g.medidas) o.push({ s: g.seccion, n: null, it: [m] });
  }
  return o.filter(x => x.n || !usados.has(x.it[0].ref));
}
function meter(t) {
  const F = [], T = { id: t.id, n: 0, fams: F, nom: t.nombre, edita: !!t.pvp_editable, act: t.actualizada, aviso: t.aviso, ver: t.version }, arts = [];
  for (const f of t.familias) {
    const fam = { n: f.nombre, id: f.id, gs: [], num: 0 }; F.push(fam);
    for (const p of partes(f)) {
      const gn = frase(p.s || f.nombre); let g = fam.gs.find(y => y.n === gn); if (!g) fam.gs.push(g = { n: gn, i: '', arts: [] });
      const rep = new Set(), vis = new Set(); for (const m of p.it) (vis.has(m.valor) ? rep : vis).add(m.valor);
      for (const m of p.it) {
        const fm = m.formato || ''; let n = p.n ? frase(p.n) : frase(m.descripcion), md = p.n ? por([m.valor, m.ud_medida].filter(Boolean).join(' ')) : '';
        if (!p.n && fm && n.endsWith(' · ' + fm)) n = n.slice(0, -(fm.length + 3));
        const cod = m.comodin ? '' : m.codigo || ''; let o = p.n && !md ? frase(m.descripcion) : fm; if (rep.has(m.valor)) o = [fm, m.metros > 1 ? `${m.metros} m` : cod].filter(Boolean).join(' · ');
        const x = { id: idDe(t.id, m.ref), t: t.id, ref: m.ref, f: f.nombre, g: gn, n, m: md, o, u: m.ud_venta || 'ud', c: cod, e: m.ean || '', p: conIva(m), s: m.pvp, i: fotoArticulo(f.nombre, m.descripcion, m.foto) || pegatina(claveFamilia(f.nombre)), res: pegatina(claveFamilia(f.nombre)),
          k: m.ms || (m.mp ? [m.mp] : null), a: !!m.calc && !m.pvp_app, r: (m.escalas || []).map(e => ({ n: e.nombre, t: totalEscala(e, true), p: conIva(e) })), pr: m.producto || null, mt: m.metros > 1 ? m.metros : null, co: !m.solo_pvp, dt: m };
        if (m.mp && m.op != null) DB.orden[t.id + '|' + m.mp] = m.op;
        x.b = llano([n, md, o, gn, f.nombre, cod, x.e, (m.alias || []).join(' '), m.original, m.formato, t.nombre, PALABRAS[t.id]].filter(Boolean).join(' '));
        arts.push(x); g.arts.push(x); if (!g.i) g.i = x.i; fam.num++; T.n++;
      }
    }
    if (!fam.num) F.pop();
  }
  return { T, arts };
}
/* Todas las tarifas, de cuatro en cuatro: se va pudiendo buscar según llegan.
   Con la app abierta se mira cada 10 minutos cuáles han cambiado (`version`, la da el servidor) y solo esas se vuelven a pedir. */
const CADA = 6e5;
const partesDe = {};
const junta = () => { const o = (DB.lista || []).map(x => x.id).filter(k => partesDe[k]); DB.arts = o.flatMap(k => partesDe[k].arts); DB.t = Object.fromEntries(o.map(k => [k, partesDe[k].T])); DB.idx = new Map(DB.arts.map(x => [x.id, x])); };
export async function cargarPrecios(otra) {
  if (DB.leyendo || (DB.cuando && !otra && Date.now() - DB.cuando < CADA)) return;
  DB.leyendo = true;
  try {
    const L = (await api.getTarifas()).data; DB.lista = L; DB.falla = {}; U.pinta();
    const cola = L.filter(p => otra || !partesDe[p.id] || !p.version || partesDe[p.id].T.ver !== p.version); let toca = 0; if (!cola.length) junta();
    const uno = async () => { while (cola.length) { const p = cola.shift(); try { partesDe[p.id] = meter((await api.getTarifa(p.id)).data); } catch (e) { DB.falla[p.id] = api.describeApiError(e); } junta(); if (Date.now() - toca > 250 || !cola.length) { toca = Date.now(); U.pinta(); } } };
    await Promise.all([uno(), uno(), uno(), uno()]);
    DB.mal = null; DB.cuando = Object.keys(DB.falla).length ? Date.now() - CADA + 6e4 : Date.now(); // si falló alguna, otra vez en un minuto
  } catch (e) { DB.mal = api.describeApiError(e); if (DB.arts) DB.cuando = Date.now() - CADA + 6e4; }
  DB.leyendo = false; U.pinta();
}
export const releer = async id => { try { const r = (await api.actualizarTarifa(id)).data; partesDe[id] = meter(r); delete DB.falla[id]; junta(); avisa('Tarifa leída otra vez'); } catch (e) { avisa(api.describeApiError(e), null, true); } };
export const TARIFAS = () => (DB.lista || []).map(x => [x.id, x.nombre, pegatina(PEGATINA_PROVEEDOR[x.id] || 'prov-hierros'), x.sub, x.articulos]);
export const nomTar = id => DB.lista?.find(x => x.id === id)?.nombre || '';
export const pvp = x => x.p ?? 0;
export const sinIva = x => x.s ?? 0;
export const porUd = x => UD[x.u] || 'Por ' + x.u;
const POR={ud:'la unidad',saco:'el saco',bolsa:'la bolsa',kg:'el kilo',m:'el metro',rollo:'el rollo',caja:'la caja',paca:'la paca',cubo:'el cubo',bot:'el bote'};
export const porEl=x=>POR[x.u]||'el '+x.u;
export const detalle = x => [x.m, x.o].filter(Boolean).join(' · ');
/* Nombre con su medida, sin repetir: «Hexagonal M6» + «M6×20» → «Hexagonal M6×20» */
export const junto = x => { const m = x.m || '', w = x.n.split(' ').pop(); return m && /^M?\d/.test(w) && m.startsWith(w) ? x.n.slice(0, -w.length) + m : [x.n, m].filter(Boolean).join(' '); };
export const entero = x => junto(x) + (x.o ? ' · ' + x.o : '');
export const precioTxt = x => (x.p == null ? 'Sin precio' : (x.a ? '≈ ' : '') + eur3(x.p));
/* Por debajo de un euro, si tiene tercer decimal se dice (un ladrillo a 0,242 €) */
export const eur3 = v => { const m = Math.round((v + 1e-9) * 1000); return v > 0 && m < 1000 && m % 10 ? eur(m / 1000, 3) : eur(v); };
export function buscar(q,max=300){
  if(!DB.arts)return[];const k=llano(q).split(/\s+/).filter(Boolean);if(!k.length)return[];const j=k.join(' ');const o=[];
  for(const x of DB.arts){let p=0,ok=true;for(const w of k){let i=x.b.indexOf(w);if(/^\d/.test(w))while(i>0&&/[\d.,/]/.test(x.b[i-1]))i=x.b.indexOf(w,i+1);if(i<0&&!(w.length>4&&w.endsWith('s')&&x.b.includes(w.slice(0,-1)))){ok=false;break}if(i===0)p+=6;else if(x.b[i-1]===' ')p+=3;if(/^m?\d+(x\d+)*$/.test(w)&&new RegExp('(^|\\s)'+w.replace(/\//g,'\\/')+'(\\s|$)').test(x.b))p+=6}
    if(!ok)continue;if(x.e===j||llano(x.c)===j)p+=100;if(llano(x.n).startsWith(j))p+=8;if(x.t==='gas'||x.t==='morteros')p+=2;if(x.p==null)p-=4;o.push([p,x])}
  return o.sort((a,b)=>b[0]-a[0]).slice(0,max).map(a=>a[1]);
}
/* En modo tableta, tocar un artículo lo enseña al lado; en lo demás, abre su ficha */
export const TAB={toca:null,sel:null};
export const abreArt=x=>TAB.toca?TAB.toca(x):ir('precio-'+x.id);
const vaT=r=>ir((TAB.toca?'tableta-':'')+r);
/* La foto; si no se puede ver, el dibujo de su familia */
export const Foto=({x,f,r})=>{const d=f||x?.i,[mal,sm]=useState(false);useEffect(()=>sm(false),[d]);const s=mal?(r||x?.res):d;return s?html`<img src=${s} alt="" loading="lazy" referrerpolicy="no-referrer" onError=${()=>!mal&&sm(true)}/>`:html`<span></span>`};
export const Art=({x,on,sel})=>html`<a class=${'art'+(sel||TAB.sel===x.id?' sel':'')} href=${'/#precio-'+x.id} onClick=${e=>{e.preventDefault();on?on():abreArt(x)}}><span class="im"><${Foto} x=${x}/></span><span class="x"><b>${x.n}</b><span>${detalle(x)||(x.c?x.c:porUd(x))}</span></span><span class="pr">${precioTxt(x)}${x.p!=null&&x.u!=='ud'&&html`<small>${{m:'el metro',kg:'el kilo'}[x.u]||'el '+x.u}</small>`}</span></a>`;

/* Tarjeta de producto, para mirar de lado */
export const Prod=({x})=>html`<a class="prod" href=${'/#precio-'+x.id} onClick=${e=>{e.preventDefault();abreArt(x)}}><span class="im"><${Foto} x=${x}/></span><b>${precioTxt(x)}</b><span>${x.n}${x.m?' '+x.m:''}</span></a>`;

/* ── Buscador: escribe, o lee con el lector o la cámara ── */
export function Buscador({q,set,ph='Buscar un precio',auto}){
  const r=useRef();useEffect(()=>{if(auto&&matchMedia('(min-width:1000px)').matches)r.current?.focus()},[]);
  return html`<form class="bus" role="search" onSubmit=${e=>{e.preventDefault();const a=buscar(q,2);if(a.length&&(a.length===1||a[0].e===q.trim()||llano(a[0].c)===llano(q.trim())))abreArt(a[0]);r.current.blur()}}>
    <label><${Ico} n="lupa" t=${20}/><input ref=${r} id="buscar" type="text" autocomplete="off" enterkeyhint="search" aria-label=${ph} placeholder=${ph} value=${q} onInput=${e=>set(e.target.value)}/></label>
    ${q?html`<button type="button" class="x" aria-label="Borrar" onClick=${()=>{set('');r.current.focus()}}><${Ico} n="x"/></button>`:html`<button type="button" class="cod" aria-label="Leer un código de barras" onClick=${leerCodigo}><${Ico} n="cod" t=${22}/></button>`}
  </form>`}
export const leerCodigo=()=>{U.camara=true;U.pinta()};
/* La cámara: se queda abierta hasta dar con el precio. También vale el lector de mano o escribirlo */
export function Camara(){const [av,sa]=useState(null);const cie=()=>{U.camara=false;U.pinta()};const lee=c=>{const sin=c.replace(/^0+/,''),x=DB.arts?.find(a=>a.e&&(a.e===c||a.e.replace(/^0+/,'')===sin)||a.c===c);if(x){cie();abreArt(x)}else sa({texto:DB.arts?`El ${c} no está en ninguna tarifa`:'Todavía se están cargando los precios',mal:true,accion:DB.arts&&!esManolo()?{texto:'Apuntarlo para mirarlo luego',alPulsar:()=>{cie();faltaHoja('Código '+c)}}:undefined})};
  return html`<div class="cf-antes"><${EscanerCodigo} titulo="lo que quieras mirar" aviso=${av} onCodigo=${lee} onCerrar=${cie}/></div>`}
export const apuntaFalta=(que,prov)=>haz({msg:'Apuntado: está en Encargos, Faltas',api:async()=>(await api.api.post('/api/v27/notas',{tipo:'falta',texto:que,proveedor:prov||null}).then(r=>(una('falta'),r))).data,des:n=>api.api.put('/api/v27/notas/'+n.id,{hecho:true}),toca:['notas']});
/* Con `x`, para cambiar una que ya está apuntada */
export const quitaFalta=x=>haz({msg:'Quitado de la lista',ya:()=>{S.faltas=S.faltas.filter(f=>f.id!==x.id)},api:()=>api.api.put('/api/v27/notas/'+x.id,{hecho:true}),des:()=>api.api.put('/api/v27/notas/'+x.id,{hecho:false}),toca:['notas']});
const cambiaFalta=(x,que,prov)=>{const p=x.prov==='Sin proveedor'?'':x.prov,g=(t,v)=>api.api.put('/api/v27/notas/'+x.id,{texto:t,proveedor:v||''}),a=x.que;return haz({msg:'Guardado',ya:()=>{x.que=que;x.prov=prov||'Sin proveedor'},api:()=>g(que,prov),des:()=>g(a,p),toca:['notas']})};
export const yaFalta=que=>S.faltas.some(f=>f.que===que);
export const faltaHoja=(que='',prov='',x)=>hoja(x?'Falta en la tienda':'Se está acabando',()=>{if(prov==='Sin proveedor')prov='';const [q,sq]=useState(que),[p,sp]=useState(prov),PV=[...new Set([prov,...proveedores()].filter(Boolean))].slice(0,8);return html`<form class="pila" onSubmit=${e=>{e.preventDefault();if(!q.trim())return;x?cambiaFalta(x,q.trim(),p.trim()):apuntaFalta(q.trim(),p.trim());cierra()}}>${!x&&html`<p>Queda apuntado en Encargos, en la pestaña Faltas.</p>`}<label class="campo"><span>Qué falta</span><input id="falta" value=${q} onInput=${e=>sq(e.target.value)}/></label><div class="campo"><span>A quién se le pide</span><div class="ops">${PV.map(y=>html`<button type="button" class=${p===y?'on':''} onClick=${()=>sp(p===y?'':y)}>${y}</button>`)}</div><input id="falta-prov" aria-label="Otro proveedor" placeholder="Otro proveedor" value=${PV.includes(p)?'':p} onInput=${e=>sp(e.target.value)}/></div><button class="bt f g t" disabled=${!q.trim()}>${x?'Guardar':'Apuntar'}</button></form>`});

export function ResPrecios({q}){let r=buscar(q),cerca=false;if(!r.length&&/\d/.test(q)){const q2=llano(q).split(/\s+/).filter(w=>!/\d/.test(w)).join(' ');if(q2){r=buscar(q2);cerca=r.length>0}}if(!DB.arts)return DB.mal?html`<div class="tar pila"><b class="h2">No se han podido leer los precios</b><p class="nota">${DB.mal}</p><button class="bt f" onClick=${()=>cargarPrecios(true)}>Reintentar</button></div>`:html`<${Girando} t="Leyendo las tarifas…"/>`;
  return r.length?html`${cerca&&html`<div class="tar pila"><b class="h2">No hay «${q}»</b><p class="nota">Debajo, lo parecido en otras medidas.</p>${!esManolo()&&html`<button class="bt" onClick=${()=>faltaHoja(q)}>Apuntar que lo piden</button>`}</div>`}<${Seccion} t=${cerca?'Parecido':'Precios'} n=${r.length>=300?'más de 300':pl(r.length,'artículo')}><${Largo} items=${r} n=${12} cols pinta=${x=>html`<${Art} key=${x.id} x=${x}/>`}/><//>`:html`<div class="tar pila"><b class="h2">Ningún precio con «${q}»</b>${esManolo()?html`<p class="nota">Prueba con otra palabra o con la medida.</p>`:html`<p class="nota">Si es algo que os piden, apúntalo y no se olvida.</p><div class="bts"><button class="bt f" onClick=${()=>faltaHoja(q)}>Apuntar que falta</button></div>`}</div>`}

export function Precios(){const [q,sq]=useState(()=>new URLSearchParams(location.search).get('q')||'');const vis=S.vistos.map(i=>DB.idx.get(i)).filter(Boolean);const T=TARIFAS(),mal=Object.keys(DB.falla);
  /* Es la primera pantalla de Manolo: con el logotipo y su círculo */
  return html`<${Cab} t="Precios" ...${esManolo()?{marca:true,der:html`<button class="solo-mov" aria-label="Más opciones" onClick=${()=>ir('mas')}><${Av} n=${yo().n}/></button>`}:{}}/><div class="pag main"><div class="cuerpo"><${Buscador} q=${q} set=${sq} auto ph="Nombre, medida o código"/>
  ${q?html`<${ResPrecios} q=${q}/>`:html`<${Seccion} t="Tarifas" cols>${T.length?T.map(([k,n,f,sub,num])=>html`<a class="art" href=${'/#tarifa-'+k} onClick=${e=>{e.preventDefault();ir('tarifa-'+k)}}><span class="im"><${Foto} f=${f}/></span><span class="x"><b>${n}</b><span>${DB.falla[k]?'No se pudo leer':sub||(DB.t[k]?pl(DB.t[k].n,'precio'):'')}</span></span><span class="desde">${DB.t[k]?DB.t[k].n.toLocaleString('es-ES'):''}<${Ico} n="sig" t=${20}/></span></a>`):html`<${Girando} t="Leyendo las tarifas…"/>`}<//>
  ${mal.length>0&&html`<div class="tar pila"><b class="h2">${mal.length===1?`No se pudo leer ${nomTar(mal[0])}`:`No se pudieron leer ${mal.length} tarifas`}</b><p class="nota">Las demás funcionan.</p><button class="bt" onClick=${()=>cargarPrecios(true)}>Reintentar</button></div>`}
  ${vis.length>0&&html`<${Seccion} t="Lo último que miraste" cols>${vis.slice(0,6).map(x=>html`<${Art} key=${x.id} x=${x}/>`)}<//>`}`}</div></div>`}

/* ── Una tarifa: entera si es corta; si es larga, por familias ── */
export function Tarifa({p}){const t=DB.t[p],T=[p,nomTar(p)];const [q,sq]=useState('');if(!t)return html`<${Cab} atras="Precios" padre="precios" t=${T[1]}/><div class="pag main"><${NoEsta} p=${p}/></div>`;
  const der=html`<button class="bt b" onClick=${()=>{avisa('Leyendo la hoja…');releer(p)}} aria-label="Volver a leer la tarifa"><${Ico} n="girar"/><span class="solo-pc">Volver a leer</span></button>`,sub=`${pl(t.n,'precio')}${t.act?', '+cuandoAct(t.act):''}`;
  const viejo=t.aviso&&html`<p class="tar viejo">${t.aviso}</p>`;
  if(t.n<=60)return html`<${Cab} atras="Precios" padre="precios" t=${T[1]} sub=${sub} der=${der}/><div class="pag main">${viejo}<${Lista} clave=${p} tar=${p} gs=${t.fams.flatMap(f=>f.gs)}/></div>`;
  const R=q.trim()?buscar(q,2000).filter(x=>x.t===p):null;
  return html`<${Cab} atras="Precios" padre="precios" t=${T[1]} sub=${sub} der=${der}/><div class="pag main"><div class="cuerpo">${viejo}<${Bus} id="entarifa" v=${q} set=${sq} ph=${`Buscar en ${T[1].toLowerCase()}`}/>
  ${R?(R.length?html`<${Seccion} t="Encontrado" n=${pl(R.length,'precio')}><${Largo} items=${R} n=${14} cols pinta=${x=>html`<${Art} key=${x.id} x=${x}/>`}/><//>`:html`<p class="nota">Nada con «${q}» en esta tarifa.</p>`)
   :html`<div class="pila rej">${t.fams.map((f,i)=>html`<a class="art" href=${`/#familia-${p}-${i}`} onClick=${e=>{e.preventDefault();ir(`familia-${p}-${i}`)}}><span class="im"><${Foto} f=${f.gs[0].i}/></span><span class="x"><b>${f.n}</b><span>${f.gs.slice(0,3).map(g=>g.n.replace(/ (DIN|ISO) .*/,'')).join(', ')}${f.gs.length>3?'…':''}</span></span><span class="desde">${f.num}<${Ico} n="sig" t=${20}/></span></a>`)}</div>`}</div></div>`}
/* Aún no ha llegado, o no se pudo leer */
export const NoEsta=({p})=>DB.falla[p]?html`<div class="tar pila"><b class="h2">No se pudo leer esta tarifa</b><p class="nota">${DB.falla[p]}</p><button class="bt f" onClick=${()=>cargarPrecios(true)}>Reintentar</button></div>`:DB.leyendo||!DB.arts?html`<${Girando} t="Leyendo la tarifa…"/>`:html`<p class="tar">Eso ya no está en las tarifas.</p>`;
const cuandoAct=a=>/^\d{4}-/.test(a)?'del '+mesLargo(a.slice(0,10)):a;
export const Bus=({id,v,set,ph})=>html`<div class="bus"><label><${Ico} n="lupa" t=${20}/><input id=${id} type="text" autocomplete="off" aria-label=${ph} placeholder=${ph} value=${v} onInput=${e=>set(e.target.value)}/></label>${v&&html`<button class="x" aria-label="Borrar" onClick=${()=>set('')}><${Ico} n="x" t=${18}/></button>`}</div>`;
export function Familia({p}){const [k,i,j]=p.split('-'),f=DB.t[k]?.fams[i];if(!f)return html`<${Cab} atras="Precios" padre=${'tarifa-'+k} t=""/><div class="pag main"><${NoEsta} p=${k}/></div>`;return html`<${Cab} atras=${nomTar(k)} padre=${'tarifa-'+k} t=${f.n} sub=${`${nomTar(k)}, ${pl(f.num,'precio')}`}/><div class="pag main"><${Lista} clave=${k+i} tar=${k} gs=${f.gs} tipo0=${j}/></div>`}

/* La familia entera, por tipos, con dos filtros arriba: el tipo de pieza (con su foto) y la medida.
   Lo elegido se recuerda al ir a un precio y volver. */
const FIL={};
export function Lista({clave,tar,gs,tipo0}){const [f,sf]=useState(()=>{const g=FIL[clave];return tipo0!=null&&(!g||g.de!==tipo0)?{med:null,tipo:+tipo0,q:'',a:{},de:tipo0}:g||{med:null,tipo:null,q:'',a:{}}});const pone=x=>{FIL[clave]={...f,...x};sf(FIL[clave])};
  const q=llano(f.q).split(/\s+/).filter(Boolean),dentro=(x,m=f.med)=>(!m||(x.k||[]).includes(m))&&q.every(w=>{const i=x.b.indexOf(w);return i>=0&&!(/^\d/.test(w)&&/[\d.,/]/.test(x.b[i-1]||'')&&!new RegExp('(^|[^\\d.,/])'+w.replace(/[/.]/g,'\\$&')).test(x.b))});
  /* Medidas: salen si hay cuatro o más y alguna junta piezas distintas («todo lo de M8») */
  const M=new Map();gs.forEach((g,i)=>{if(f.tipo==null||f.tipo===i)for(const x of g.arts)if(x.k)(M.get(x.k[0])||M.set(x.k[0],new Set).get(x.k[0])).add(g.n+x.n)});
  const meds=[...M.keys()].sort((a,b)=>(DB.orden[tar+'|'+a]??1e9)-(DB.orden[tar+'|'+b]??1e9)||a.localeCompare(b,'es',{numeric:true}));const hayM=meds.length>=4&&(f.tipo!=null||[...M.values()].some(s=>s.size>1));
  const G=gs.map((g,i)=>({g,i,arts:g.arts.filter(x=>dentro(x))}));const V=G.filter(x=>x.arts.length&&(f.tipo==null||f.tipo===x.i));const n=V.reduce((a,x)=>a+x.arts.length,0),tot=gs.reduce((a,g)=>a+g.arts.length,0);
  const pc=matchMedia('(min-width:1000px)').matches,base=!!f.med||q.length>0||(pc&&tot<=40);const fil=f.med||f.tipo!=null||q.length;
  return html`<div class="cuerpo lis">${tot>12&&html`<${Bus} id="enfamilia" v=${f.q} set=${v=>pone({q:v})} ph=${tar==='tornilleria'?'Nombre o medida: 8x50':'Nombre, medida o código'}/>`}
   ${gs.length>1&&html`<div class="tipos" role="group" aria-label="Tipo de pieza">${G.map(({g,i,arts})=>html`<button class=${f.tipo===i?'on':arts.length?'':'no'} aria-pressed=${f.tipo===i} onClick=${()=>pone({tipo:f.tipo===i?null:i})}><span class="im"><${Foto} f=${g.i}/></span>${g.n}</button>`)}</div>`}
   ${hayM&&html`<div class="meds"><div class="pes" role="group" aria-label="Medida"><button class=${f.med?'':'on'} onClick=${()=>pone({med:null,a:{}})}>Todas</button>${meds.map(m=>html`<button class=${f.med===m?'on':''} aria-pressed=${f.med===m} onClick=${()=>pone({med:f.med===m?null:m,a:{}})}>${m}</button>`)}</div></div>`}
   ${fil?html`<p class="cuantos"><b>${pl(n,'precio')}</b>${[f.med&&` de ${f.med}`,f.tipo!=null&&` en ${gs[f.tipo].n}`].filter(Boolean).join('')}<button class="bt lin" onClick=${()=>pone({med:null,tipo:null,q:'',a:{}})}>Quitar filtros</button></p>`:null}
   ${V.map(({g,arts})=>html`<${Grupo} key=${g.n} g=${g} arts=${arts} base=${base} a=${f.a} pone=${(k,v)=>pone({a:{...f.a,[k]:v}})}/>`)}${!V.length&&html`<p class="nota">No hay nada con esos filtros.</p>`}</div>`}
/* Un tipo de pieza: cada pieza en una línea; la que tiene varias medidas se abre */
function Grupo({g,arts,base,a,pone}){const m=new Map();for(const x of arts)m.has(x.n)?m.get(x.n).push(x):m.set(x.n,[x]);const L=[...m];const [v,sv]=useState(24);
  return html`<section class="pila"><h2 class="h2">${g.n}<small>${arts.length}</small></h2><div class="pila rej">${L.slice(0,v).map(([n,X])=>{const k=g.n+'|'+n,ab=a[k]??(base||L.length===1);if(X.length===1)return html`<${Art} key=${k} x=${X[0]}/>`;
    return html`<div class=${'pila'+(ab?' ancho':'')} key=${k}><button class=${'art'+(ab?' on':'')} aria-expanded=${ab} onClick=${()=>pone(k,!ab)}><span class="im"><${Foto} x=${X[0]}/></span><span class="x"><b>${n}</b><span>${X.length<=4?X.map(x=>x.m||x.o).join(' · '):`${X.length} medidas, de ${X[0].m||X[0].o} a ${X.at(-1).m||X.at(-1).o}`}</span></span><span class="desde">${!ab&&X.some(x=>x.p!=null)&&`desde ${eur3(Math.min(...X.filter(x=>x.p!=null).map(pvp)))}`}<span class="abre"><${Ico} n="sig" t=${20}/></span></span></button>
     ${ab&&html`<div class="pila rej">${X.map(x=>html`<a class=${'art med'+(TAB.sel===x.id?' sel':'')} href=${'/#precio-'+x.id} onClick=${e=>{e.preventDefault();abreArt(x)}}><span class="x"><b>${x.m||x.o}</b>${x.c&&html`<span>${x.c}</span>`}</span><span class="pr">${precioTxt(x)}</span></a>`)}</div>`}</div>`})}</div>${L.length>v&&html`<button class="bt t" onClick=${()=>sv(v+48)}>Ver ${Math.min(48,L.length-v)} más</button>`}</section>`}

/* ── Un precio ── */
export const enCuenta=id=>S.cuenta.find(l=>l.id===id)?.n||0;
/* Lo de una línea de la cuenta: un artículo, con «#0» su palé o rollo entero, o algo puesto a mano («mano~…»: q nombre, v precio con IVA, d operación) */
const aMano=id=>{const l=S.cuenta.find(y=>y.id===id);return l?{id,n:l.q||'Varios',p:l.v,s:l.v/1.21,m:'',o:'',c:'',r:[],dt:{},mano:l.d||'Añadido a mano'}:null};
export const deId=id=>{if(id.startsWith('mano~'))return aMano(id);const [a,k]=id.split('#'),x=DB.idx.get(a);if(!x||k==null)return x;const r=x.r[k];return r?.t?{...x,id,p:r.t,s:x.s!=null&&x.p?r.t*x.s/x.p:null,m:[x.m,r.n].filter(Boolean).join(' · '),r:[]}:null};
export const nCuenta=n=>String(n).replace('.',',');
/* Escribir cuántos (480 ladrillos, 3,5 metros…), o el palé o el rollo entero */
export const cuantos=(id,luego)=>hoja('¿Cuántos?',()=>{const x=deId(id),[v,sv]=useState(enCuenta(id)?nCuenta(enCuenta(id)):''),n=parseFloat(v.replace(',','.')),fin=()=>{cierra();luego?.()};const pone=(i,k,mas)=>{pon(s=>{const l=s.cuenta.find(y=>y.id===i);if(l)l.n=mas?l.n+k:k;else s.cuenta.push({id:i,n:k,ok:false})});fin()};const R=x.r.map((r,i)=>[r,i]).filter(([r])=>r.t);
  return html`<form class="pila" onSubmit=${e=>{e.preventDefault();if(n>0)pone(id,Math.round(n*1000)/1000)}}><b class="tt">${entero(x)}</b><label class="campo"><span>Cantidad</span><input id="cuantos" class="gor" autofocus inputmode="decimal" autocomplete="off" value=${v} onFocus=${e=>e.target.select()} onInput=${e=>sv(e.target.value.replace(/[^\d.,]/g,''))}/></label><button class="bt f g t" disabled=${!(n>0)}>${n>0?`Poner ${nCuenta(n)}, ${eur(n*pvp(x))}`:'Poner'}</button>${R.map(([r,i])=>html`<button type="button" class="bt t" onClick=${()=>pone(id+'#'+i,1,true)}>${r.n}, ${eur(r.t)}</button>`)}</form>`});
export const suma=(id,n)=>pon(s=>{const l=s.cuenta.find(y=>y.id===id);if(l){l.n=Math.max(0,l.n+n);if(!l.n)s.cuenta=s.cuenta.filter(y=>y!==l)}else if(n>0)s.cuenta.push({id,n,ok:false})});
/* Poner en la cuenta algo que no está en las tarifas; con `l`, cambiar uno ya puesto */
export const sumaMano=(v,q,d,msg)=>pon(s=>{s.cuenta.push({id:'mano~'+Date.now().toString(36),n:1,ok:false,q,v,d})},msg);
const anadeMano=()=>calculadora({t:'Añadir a mano',suma:(v,q,d)=>{sumaMano(v,q,d);verCuenta()}});
const cambiaMano=l=>calculadora({t:'Cambiar',linea:l,suma:(v,q,d)=>{pon(s=>{const y=s.cuenta.find(z=>z.id===l.id);if(y)Object.assign(y,{v,q,d:d||(v===y.v?y.d:'')})});verCuenta()}});
export const PROV={tornilleria:'Cofan',inyectometal:'Inyectometal',sabio:'El Sabio',piensos:'Almacenes Blanco',zabaleta:'Zabaleta',hierros:'Hierros Santander',isoltubex:'Isoltubex',silva:'Silva Moreira',pladur:'Construdeco',dinak:'Construdeco',ladrillos:'Construdeco'};
export const Uso=({x})=>x.pr?html`<section class="pila"><h2 class="h2">Para qué sirve</h2>${x.pr.uso&&html`<p>${x.pr.uso}</p>`}${x.pr.datos?.length>0&&html`<div>${x.pr.datos.map(([a,b])=>html`<div class="par"><span>${a}</span><span>${b}</span></div>`)}</div>`}${x.pr.consejo&&html`<p class="nota">${x.pr.consejo}</p>`}${x.pr.fuente&&html`<a class="nota lnk" href=${x.pr.fuente} target="_blank" rel="noopener">Ficha de ${x.pr.fuente_nombre||webDe(x.pr.fuente)}</a>`}</section>`:null;
export const Escalas=({x})=>x.r.length||x.mt||x.dt.ud_m2||x.dt.ud_pale?html`<dl class="datos">${x.r.map(r=>html`<div class="dato"><dt>${r.n}${r.t?`, a ${eur3(r.p)}`:''}</dt><dd>${eur3(r.t||r.p)}</dd></div>`)}${x.mt&&x.p!=null&&html`<div class="dato"><dt>El metro sale a</dt><dd>${eur3(x.p/x.mt)}</dd></div>`}${x.dt.ud_m2&&html`<div class="dato"><dt>Entran por m²</dt><dd>${String(x.dt.ud_m2).replace('.',',')}${x.p!=null?`, ${eur(x.p*x.dt.ud_m2)}`:''}</dd></div>`}${x.dt.ud_pale&&html`<div class="dato"><dt>El palé trae</dt><dd>${pl(x.dt.ud_pale,'pieza')}</dd></div>`}${x.dt.kg_ud&&html`<div class="dato"><dt>Cada uno pesa</dt><dd>${String(x.dt.kg_ud).replace('.',',')} kg</dd></div>`}</dl>`:null;
export function PrecioPag({p}){const x=DB.idx.get(p);useEffect(()=>{if(x&&S.vistos[0]!==x.id)pon(s=>{s.vistos=[x.id,...s.vistos.filter(i=>i!==x.id)].slice(0,12)})},[p,!!x]);const etqs=useEtiquetasTarifa();
  if(!x)return html`<${Cab} atras="Precios" padre="precios" t=""/><div class="pag main"><${NoEsta} p=${p.split('.')[0]}/></div>`;
  const v=x.p,[e,c]=(v??0).toFixed(2).split('.'),n=enCuenta(x.id);const ti=DB.t[x.t],fi=ti.fams.findIndex(f=>f.n===x.f),gi=ti.fams[fi].gs.findIndex(g=>g.n===x.g);const her=ti.fams[fi].gs[gi].arts.filter(y=>y.id!==x.id);const mis=her.filter(y=>y.n===x.n);const otras=(mis.length?mis:her),io=ti.fams[fi].gs[gi].arts.indexOf(x),po=y=>ti.fams[fi].gs[gi].arts.indexOf(y);const cerca=[...otras].sort((a,b)=>Math.abs(po(a)-io)-Math.abs(po(b)-io)).slice(0,6).sort((a,b)=>po(a)-po(b));
  const ro=esManolo(),et=estaEnEtiquetas(etqs,x.t,x.ref);
  return html`<${Cab} atras="Precios" padre="precios" t="" der=${html`<button class="bt b" onClick=${()=>ir(ti.n<=60?'tarifa-'+x.t:`familia-${x.t}-${fi}-${gi}`)}>${x.g}</button>`}/>
  <div class="pag main"><div class="cuerpo dos"><div class="pila" style="gap:18px">
    <div class="pf"><${Foto} x=${x}/></div>
    <div><h1 class="pn">${x.n}</h1><p class="nota">${[detalle(x),x.c&&'código '+x.c].filter(Boolean).join(' · ')||x.g}</p></div>
    ${v==null?html`<div class="pp"><span>Sin precio de venta todavía.</span></div>`:html`<div class="pp"><b aria-label=${eur3(v)}>${x.a&&html`<i>≈</i>`}${v<1&&Math.round(v*1000)%10?html`0<sup>,${String(Math.round(v*1000)).padStart(3,'0')} €</sup>`:html`${Number(e).toLocaleString('es-ES')}<sup>,${c} €</sup>`}</b><span>${porUd(x)}, con IVA${x.s!=null&&html`<br/>${eur3(x.s)} sin IVA`}</span></div>`}
    ${!ro&&v!=null&&html`${n?html`<div class="encu"><span class="cuenta"><button aria-label="Quitar uno" onClick=${()=>suma(x.id,-1)}>−</button><button class="nn" aria-label="Escribir cuántos" onClick=${()=>cuantos(x.id)}>${nCuenta(n)}</button><button aria-label="Añadir uno" onClick=${()=>suma(x.id,1)}>+</button></span><span>En la cuenta</span><b>${eur(n*v)}</b></div>`:html`<button class="bt f g t" onClick=${()=>suma(x.id,1)}>Sumar a la cuenta</button>`}`}
    ${ro&&x.co&&html`<div class="accs"><button onClick=${()=>costeHoja(x)}><${Ico} n="ojo"/>Coste y compras</button></div>`}${!ro&&html`<div class="accs">${v!=null&&html`<button onClick=${()=>etiquetaHoja(x)}><${Ico} n="imp"/>${et?'En la hoja':'Etiqueta'}</button>`}<button onClick=${()=>yaFalta(entero(x))?ir('faltas'):faltaHoja(entero(x),PROV[x.t]||'')}><${Ico} n="falta"/>${yaFalta(entero(x))?'Ya en Faltas':'Se acaba'}</button>${x.co&&html`<button onClick=${()=>costeHoja(x)}><${Ico} n="ojo"/>Coste</button>`}${esAdmin()&&ti.edita&&html`<button onClick=${()=>cambiaPrecio(x)}><${Ico} n="edi"/>Cambiar</button>`}</div>`}
    <${Escalas} x=${x}/>${x.a&&html`<p class="nota">Precio calculado, sin comprobar con la balda.</p>`}
  </div><div class="pila" style="gap:28px"><${Uso} x=${x}/>
    ${cerca.length>0&&html`<${Seccion} t=${mis.length?'Otras medidas':'Del mismo grupo'}>${cerca.map(y=>html`<${Art} key=${y.id} x=${y}/>`)}<//>`}
  </div></div></div>`}
/* Coste, margen y compras: solo al tocarlo, que delante hay un cliente */
export const costeHoja=x=>hoja('Coste y compras',()=>{const [d,sd]=useState(null),[m,sm]=useState(null);useEffect(()=>{api.getFichaTarifa(x.t,x.ref).then(r=>sd(r.data)).catch(e=>sm(api.describeApiError(e)))},[]);if(m)return html`<p class="tar">${m}</p>`;if(!d)return html`<${Girando} t="Buscando las compras…"/>`;
  const H=[...(d.historial||[])].reverse(),sube=H.length>1?(H[0].precio/H[1].precio-1)*100:d.evol,f=d.factura,num=v=>String(Math.round(v*10)/10).replace('.',',');
  return html`<div class="pila"><b class="tt">${entero(x)}</b><dl class="datos"><div class="dato"><dt>Cuesta${d.ud_venta&&d.ud_venta!=='ud'?` (${d.ud_venta})`:''}</dt><dd>${d.coste!=null?eur3(d.coste):'No se sabe'}</dd></div><div class="dato"><dt>Margen sobre el coste</dt><dd class=${d.margen<0?'rojo-t':''}>${d.margen!=null?num(d.margen)+' %':'—'}</dd></div>${sube!=null&&Math.abs(sube)>=.05&&html`<div class="dato"><dt>Desde la compra anterior</dt><dd class=${sube>0?'rojo-t':''}>${sube>0?'Sube':'Baja'} ${num(Math.abs(sube))} %</dd></div>`}${d.pvp_fab!=null&&html`<div class="dato"><dt>Tarifa de ${d.pvp_fab_de||'fábrica'}</dt><dd>${eur(d.pvp_fab)}</dd></div>`}${d.minimo!=null&&html`<div class="dato"><dt>Lo más barato que se compró</dt><dd>${eur3(d.minimo)}</dd></div>`}</dl>
  ${H.length>0&&html`<section class="pila"><h2 class="h2">Lo que ha ido costando${d.ud_compra&&d.ud_compra!==d.ud_venta?html`<small>por ${d.ud_compra}</small>`:''}</h2><${Curva} L=${d.historial}/><div>${H.slice(0,6).map(h=>html`<div class="par"><span>${mesLargo(h.fecha)}</span><span>${eur3(h.precio)}</span></div>`)}</div></section>`}
  ${f?html`<section class="pila"><h2 class="h2">${f.tipo==='Presupuesto'?'De dónde sale el coste':'Última compra'}</h2><p>${f.tipo||'Factura'} ${f.numero}${f.fecha?', '+mesLargo(f.fecha):''}</p>${f.enlace&&html`<a class="bt t" href=${f.enlace} target="_blank" rel="noopener"><${Ico} n="factura"/>${/file\/d\//.test(f.enlace)?'Abrir el PDF':'Buscarla en Drive'}</a>`}</section>`:d.origen&&html`<p class="nota">${d.origen}</p>`}
  ${[d.apunte,d.nota&&d.nota[0]+d.nota.slice(1).toLowerCase(),d.antes?.length&&'Códigos de antes: '+d.antes.join(', '),d.aviso].filter(Boolean).map(t=>html`<p class="nota">${t}</p>`)}</div>`});
const Curva=({L})=>{if(L.length<3)return null;const a=L.map(x=>x.precio),mn=Math.min(...a),mx=Math.max(...a),r=mx-mn||1,P=a.map((v,i)=>[4+i*(292/(a.length-1)),58-(v-mn)/r*48]);return html`<svg class="curva" viewBox="0 0 300 66" role="img" aria-label=${`De ${eur3(a[0])} a ${eur3(a.at(-1))}`}><path d=${'M'+P.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join(' L')} fill="none" stroke="var(--v)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx=${P.at(-1)[0]} cy=${P.at(-1)[1]} r="4.5" fill="var(--v)"/></svg>`};
const cambiaPrecio=x=>hoja('Cambiar el precio',()=>{const [v,s]=useState((x.p??0).toFixed(2).replace('.',','));const n=parseFloat(v.replace(',','.'));const manda=async val=>{cierra();const r=await haz({msg:val==null?'Vuelve el precio de la hoja':'Precio cambiado y etiqueta nueva en la hoja',ya:()=>{if(val!=null){x.p=val;x.s=val/1.21;x.a=false}},api:async()=>(await api.putPvpTarifa(x.t,x.ref,val)).data,des:()=>api.putPvpTarifa(x.t,x.ref,null)});if(r)anadirEtiquetas([{prov:x.t,ref:x.ref,nombre:junto(x)}]);try{partesDe[x.t]=meter((await api.getTarifa(x.t)).data);junta();U.pinta()}catch{}};
  return html`<form class="pila" onSubmit=${e=>{e.preventDefault();if(n>0)manda(n)}}><b>${entero(x)}</b><label class="campo"><span>Precio con IVA</span><input id="pvp" inputmode="decimal" value=${v} onInput=${e=>s(e.target.value)}/></label><p class="nota">${n>0?`Sin IVA: ${eur(n/1.21)}. `:''}Vale para toda la tienda. La etiqueta nueva se pone sola en la hoja de imprimir.</p><button class="bt f g t" disabled=${!(n>0)}>Guardar</button>${x.dt.pvp_app&&html`<button type="button" class="bt t" onClick=${()=>manda(null)}>Volver al precio de la hoja</button>`}</form>`});

/* ── Etiqueta de balda, con el diseño que ya usáis ── */
const EL='0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(' '),PA='LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split(' ');
const ean13=e=>{const d=[...e].map(Number),inv=s=>[...s].map(b=>b==='1'?'0':'1').join('');return'101'+d.slice(1,7).map((n,i)=>PA[d[0]][i]==='L'?EL[n]:[...inv(EL[n])].reverse().join('')).join('')+'01010'+d.slice(7).map(n=>inv(EL[n])).join('')+'101'};
export const Etiqueta=({x})=>{const v=pvp(x),[e,c]=v.toFixed(2).split('.');const bars=/^\d{13}$/.test(x.e||'')?ean13(x.e):null;const nom=junto(x);return html`<div class="etq"><div class="etq-v"><span class=${'etq-p'+(e.length>2?' tres':'')}><b>${e}</b><i>,${c}<u>€</u></i></span><span class="etq-u">${porUd(x)}<em>IVA incluido</em></span></div><div class="etq-d"><b style=${nom.length>34?'font-size:5.4cqw':''}>${nom}${x.o&&!x.m?' '+x.o:''}</b><span class="etq-t"><${Tejado} w="100%" b="#8FB8A0"/></span><div class="etq-b">${bars&&html`<svg viewBox="0 0 95 26" preserveAspectRatio="none">${[...bars].map((b,i)=>b==='1'?html`<rect x=${i} y="0" width="1" height="26" fill="#111"/>`:'')}</svg>`}<span>${x.c?'CÓDIGO '+x.c:x.e||''}</span></div></div></div>`};
const etqDe=x=>({prov:x.t,ref:x.ref,nombre:junto(x)});
const SIG='cfEtiquetaSiguiente';const sigue=()=>{try{const n=Number(localStorage.getItem(SIG));return n>=1&&n<=12?n:1}catch{return 1}};
const mandaEtq=(L,ini)=>{fuera(api.etiquetasTarifaUrl(L.map(e=>({prov:e.prov,ref:e.ref})),ini));try{localStorage.setItem(SIG,String((ini-1+L.length)%12+1))}catch{}};
export const etiquetaHoja=x=>hoja('Etiqueta de balda',()=>{const L=useEtiquetasTarifa(),esta=estaEnEtiquetas(L,x.t,x.ref);return html`<div class="pila"><${Etiqueta} x=${x}/><p class="nota">${L.length?`En la hoja de imprimir hay ${pl(L.length,'etiqueta')}. En cada folio caben 12.`:'La hoja de imprimir está vacía: en cada folio caben 12.'}</p><button class="bt f g t" onClick=${()=>{if(esta)quitarEtiqueta(x.t,x.ref);else anadirEtiquetas([etqDe(x)]);avisa(esta?'Etiqueta quitada de la hoja':'Etiqueta en la hoja');cierra()}}>${esta?'Quitarla de la hoja':'Añadir a la hoja'}</button>${L.length>0&&html`<button class="bt t" onClick=${()=>{cierra();ir('etiquetas')}}>Ver la hoja (${L.length})</button>`}<button class="bt t w" onClick=${()=>{cierra();mandaEtq([etqDe(x)],sigue())}}><${Ico} n="imp"/>Imprimir solo esta</button></div>`});
export function Etiquetas(){const L=useEtiquetasTarifa(),[ini,si]=useState(sigue);const T=L.map(e=>[e,DB.idx.get(idDe(e.prov,e.ref))]);return html`<${Cab} atras="Más" padre="mas" t="Etiquetas" sub=${L.length?`${pl(L.length,'etiqueta')}, ${pl(Math.ceil((L.length+ini-1)/12),'folio')}`:'La hoja está vacía'}/><div class="pag main"><div class="cuerpo">${L.length?html`<div class="tar pila"><div class="lin-c" style="justify-content:space-between"><span><b class="tt">Empezar en la pegatina ${ini}</b><span class="nota" style="display:block">Si el folio ya está empezado</span></span><span class="cuenta"><button aria-label="Una antes" disabled=${ini<=1} onClick=${()=>si(ini-1)}>−</button><b>${ini}</b><button aria-label="Una después" disabled=${ini>=12} onClick=${()=>si(ini+1)}>+</button></span></div><button class="bt f g t" onClick=${()=>{mandaEtq(L,ini);si(sigue());una('etiqueta')}}><${Ico} n="imp"/>Imprimir la hoja</button></div><div class="etqs">${T.map(([e,x])=>html`<div class="pila" key=${e.prov+e.ref}>${x?html`<${Etiqueta} x=${x}/>`:html`<p class="tar">${e.nombre}</p>`}<button class="bt lin" onClick=${()=>{quitarEtiqueta(e.prov,e.ref);avisa('Etiqueta quitada',()=>anadirEtiquetas([e]))}}>Quitar</button></div>`)}</div><button class="bt w" onClick=${()=>{const antes=[...L];vaciarEtiquetas();avisa('Hoja vacía',()=>anadirEtiquetas(antes))}}>Vaciar la hoja</button>`:html`<div class="tar pila"><p>Abre un precio y toca «Etiqueta». También se ponen solas al cambiar un precio.</p><button class="bt f" onClick=${()=>ir('precios')}>Buscar un precio</button></div>`}</div></div>`}

/* ── La cuenta del cliente que tienes delante ── */
export const lineas=()=>S.cuenta.map(l=>({...l,x:deId(l.id)})).filter(l=>l.x);
/* Lo que vale uno, delante de la cantidad y del total (Andrés, 31/12/2026: con 8 tuercas solo salían los 0,40 €) */
const cadaUno=l=>l.x.p==null?null:l.x.mano?l.n!==1&&eur3(l.x.p)+' cada uno':`${l.x.a?'≈ ':''}${eur3(l.x.p)} ${l.x.id.includes('#')?'cada uno':porEl(l.x)}`;
const Nota=({l,d})=>{const u=cadaUno(l);return html`<span class="nota">${u&&html`<b>${u}</b>`}${u&&d?' · ':''}${d}</span>`};
export const total=()=>lineas().reduce((a,l)=>a+l.n*pvp(l.x),0);
export const Bolsa=()=>S.cuenta.length&&DB.arts?html`<button class="bolsa" onClick=${verCuenta}><span>Ver la cuenta (${S.cuenta.length})</span><b>${eur(total())}</b></button>`:null;
export const verCuenta=()=>hoja('La cuenta',()=>{const L=lineas();const sin=L.reduce((a,l)=>a+l.n*sinIva(l.x),0);const [msg,sm]=useState(false);
  const txt=`Buenas, estos son los precios de Casa Fonso:\n\n${L.map(l=>`${nCuenta(l.n)} × ${entero(l.x)}: ${eur(l.n*pvp(l.x))}`).join('\n')}\n\nTotal con IVA: ${eur(total())}\n\nCasa Fonso · Materiales de construcción`;
  const mano=html`<button class="bt t" onClick=${anadeMano}><${Ico} n="calc"/>Añadir algo a mano</button>`;if(!L.length)return html`<div class="pila"><p>No hay nada en la cuenta. Toca un artículo para sumarlo, o ponlo a mano si no está en las tarifas.</p>${mano}</div>`;
  if(msg)return html`<div class="pila"><p class="tar" style="white-space:pre-wrap">${txt}</p><a class="bt f g t" href=${'https://wa.me/?text='+encodeURIComponent(txt)} target="_blank" rel="noopener" onClick=${()=>una('cuenta')}><${Ico} n="wa"/>Abrir WhatsApp y elegir a quién</a><div class="bts"><button class="bt" onClick=${()=>copiar(txt)}><${Ico} n="copiar"/>Copiar</button><button class="bt w" onClick=${()=>sm(false)}>Volver a la cuenta</button></div></div>`;
  return html`<div class="pila">${L.map(l=>html`<div class="lin-c lcu"><button class=${'chk'+(l.ok?' on':'')} aria-label="Pasado a TreyFACT" aria-pressed=${l.ok} onClick=${()=>pon(s=>{const y=s.cuenta.find(z=>z.id===l.id);y.ok=!y.ok})}>${l.ok&&html`<${Ico} n="ok" t=${22} g=${3}/>`}</button>${l.x.mano?html`<button class="lcu-m" aria-label=${'Cambiar '+l.x.n} onClick=${()=>cambiaMano(l)}><b class="tt">${l.x.n}</b><${Nota} l=${l} d=${l.x.mano}/></button>`:html`<div class="lcu-m"><b class="tt">${l.x.n}</b><${Nota} l=${l} d=${[detalle(l.x),l.x.c].filter(Boolean).join(' · ')}/></div>`}<span class="cuenta"><button aria-label="Quitar uno" onClick=${()=>suma(l.id,-1)}>−</button><button class="nn" aria-label="Escribir cuántos" onClick=${()=>cuantos(l.id,verCuenta)}>${nCuenta(l.n)}</button><button aria-label="Añadir uno" onClick=${()=>suma(l.id,1)}>+</button></span><b class="im">${eur(l.n*pvp(l.x))}</b></div>`)}
  ${mano}
  <div class="total"><span>Total con IVA<small>${eur(sin)} sin IVA</small></span><b>${eur(total())}</b></div><p class="nota">Marca cada línea según la pasas a TreyFACT.</p>
  <button class="bt f g t" onClick=${()=>sm(true)}><${Ico} n="wa"/>Mandar los precios al cliente</button><button class="bt r t" onClick=${()=>{pon(s=>{s.cuenta=[]},'Cuenta vacía');cierra()}}>Terminar y vaciar</button></div>`});
