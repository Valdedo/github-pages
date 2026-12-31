// Hoy: lo que hay que hacer, de más a menos urgente, y un buscador que encuentra de todo.
import { html, S, ir, abre, Ico, Cab, Fila, Seccion, Vacio, Girando, useState, cli, pl, Av, fLarga, casa, yo, GENTE, esAdmin, eur, trae } from './nucleo.js';
import { Buscador, ResPrecios, Prod, DB, buscar, leerCodigo } from './precios.js';
import { cuentas, tarde, FilaEnc } from './encargos.js';
import { porFirmar, atrasados, FilaV, FilaCli } from './albaranes.js';
import { pend, Recados, misRecados, abreC } from './cargas.js';
import { horario, EQUIPO } from './turnos.js';
import { vencen } from './venc.js';
import { EnHoy } from './asis/apuntes.js';
const lista=a=>{const u=[...new Set(a)];return u.length>3?`${u.slice(0,2).join(', ')} y ${u.length-2} más`:u.join(', ')};
export function cosas(){const c=cuentas(),o=[];const ret=S.encargos.filter(tarde);
  if(ret.length)o.push({n:ret.length,c:'r',i:'reloj',t:ret.length===1?'Pedido con retraso':'Pedidos con retraso',d:'Llamar a '+lista(ret.map(x=>x.prov)),a:'encargos-espera-todo'});
  const at=atrasados();if(at.length&&new Date().getDate()>=10)o.push({n:at.length,c:'r',i:'factura',t:'Sin facturar de otros meses',d:lista(at.map(x=>cli(x.cli).n)),a:'cierre'});
  if(c.llegado)o.push({n:c.llegado,i:'wa',t:c.llegado===1?'Cliente por avisar':'Clientes por avisar',d:lista(S.encargos.filter(x=>x.est==='llegado').map(x=>cli(x.cli).n)),a:'encargos-llegado-todo'});
  const cg=S.cargas.filter(x=>pend(x).length);if(cg.length)o.push({n:cg.length,i:'camion',t:cg.length===1?'Carga en curso':'Cargas en curso',d:lista(cg.flatMap(x=>pend(x).map(e=>cli(e.cli).n))),a:cg.length===1?'carga-'+cg[0].id:'cargas'});
  /* Cada fila abre su pestaña, con el mismo número */
  const E=t=>S.encargos.filter(x=>x.est==='pedir'&&x.tipo===t),pe=E('pedido'),re=E('reparacion'),fa=S.faltas,PR=L=>lista(L.map(x=>x.prov.replace(/^Sin.*/,'Sin decir a quién')));
  if(pe.length)o.push({n:pe.length,i:'encargos',t:pe.length===1?'Encargo por pedir':'Encargos por pedir',d:PR(pe),a:'encargos-pedir-pedido'});
  if(re.length)o.push({n:re.length,i:'her',t:'Por llevar al taller',d:lista(re.map(x=>cli(x.cli).n)),a:'encargos-pedir-reparacion'});
  if(fa.length)o.push({n:fa.length,i:'falta',t:fa.length===1?'Falta en la tienda':'Faltan en la tienda',d:lista(fa.map(x=>x.que)),a:'faltas'});
  if(esAdmin()){const v=vencen();if(v.V.length)o.push({n:v.V.length,i:'banco',t:`Se cargan ${eur(v.t)}`,d:`Hasta ${v.hasta}: ${lista(v.V.map(x=>x.p))}`,a:'vencimientos'})}
  const f=porFirmar();if(f.length)o.push({n:f.length,c:'p',i:'firma',t:f.length===1?'Albarán sin firmar':'Albaranes sin firmar',d:f[0].dia>=0?'Todos de hoy':`El más antiguo, de hace ${pl(-f[0].dia,'día')}`,a:'albaranes'});
  const sc=S.compras.filter(x=>x.drive==='sin_carpeta');if(sc.length)o.push({n:sc.length,c:'p',i:'carpeta',t:sc.length===1?'Compra sin carpeta en Drive':'Compras sin carpeta en Drive',d:lista(sc.map(x=>x.prov||'Sin proveedor')),...(sc.length===1?{on:()=>abreC(sc[0])}:{a:'compras'})});
  const k=S.compras.filter(x=>x.est==='colocar');if(k.length)o.push({n:k.length,c:'p',i:'compra',t:k.length===1?'Compra por colocar':'Compras por colocar',d:lista(k.map(x=>x.prov||'Sin proveedor')),a:'compras'});
  return o}
export function Todo({q}){const cl=S.clientes.filter(c=>casa(c.n+' '+c.tel,q)).slice(0,3),al=S.ventas.filter(x=>casa(`${x.num} ${cli(x.cli).n} ${x.obra}`,q)).slice(0,4),en=S.encargos.filter(x=>x.est!=='entregado'&&casa(`${x.que} ${cli(x.cli).n} ${x.prov}`,q)).slice(0,4);const hay=cl.length||al.length||en.length,pr=buscar(q,1).length;
  return html`${cl.length>0&&html`<${Seccion} t="Clientes" cols>${cl.map(c=>html`<${FilaCli} c=${c}/>`)}<//>`}${en.length>0&&html`<${Seccion} t="Encargos">${en.map(x=>html`<${FilaEnc} x=${x}/>`)}<//>`}${al.length>0&&html`<${Seccion} t="Albaranes">${al.map(x=>html`<${FilaV} x=${x}/>`)}<//>`}${(pr||!hay)&&html`<${ResPrecios} q=${q}/>`}`}
const ATAJOS=[['mas','Apuntar',()=>ir('apuntar')],['firma','Firmar',()=>ir('albaranes')],['cod','Leer código',leerCodigo],['camion','Cargas',()=>ir('cargas')],['gente','Clientes',()=>ir('clientes')]];
export function Hoy(){const [q,sq]=useState('');const L=cosas();const R=misRecados();const vis=S.vistos.map(i=>DB.idx.get(i)).filter(Boolean);const hab=(DB.arts||[]).filter(x=>x.t==='gas').slice(0,6);const P=[...vis,...hab.filter(x=>!vis.includes(x))].slice(0,8);const G=S.rot?EQUIPO():[];
  return html`<${Cab} marca t="Hoy" sub=${fLarga(0)} der=${html`<button class="solo-mov" aria-label=${'Eres '+yo().n+'. Más opciones'} onClick=${()=>ir('mas')}><${Av} n=${yo().n}/></button>`}/><div class="pag main">${S.mal&&html`<div class="tar pila" style="margin-bottom:16px"><b class="h2">No hay conexión con la app</b><p class="nota">${S.mal}</p><button class="bt f" onClick=${()=>trae()}>Reintentar</button></div>`}<div class="cuerpo"><${Buscador} q=${q} set=${sq} auto ph="Precio, cliente o albarán"/>
   ${q.trim()?html`<${Todo} q=${q}/>`:html`<div class="ataj">${ATAJOS.map(([i,t,f],k)=>html`<button onClick=${f}><span class=${k?'':'p'}><${Ico} n=${i} t=${24}/></span>${t}</button>`)}</div>
   <div class="cuerpo dos"><div class="pila" style="gap:22px">${esAdmin()&&html`<${EnHoy}/>`}<${Seccion} t="Pendiente" n=${html`<span class="solo-mov">${fLarga(0)}</span>`}>${!S.listo&&!L.length?html`<${Girando} t="Mirando qué hay para hoy…"/>`:L.length?L.map(x=>html`<${Fila} key=${x.t} ...${x}/>`):html`<${Vacio} t="Todo al día" d="Lo que vaya entrando sale aquí."/>`}<//></div>
   <div class="pila" style="gap:28px">${R.length>0&&html`<${Recados} R=${R}/>`}
    ${P.length>0&&html`<section class="pila"><h2 class="h2">${vis.length?'Lo último que miraste':'Precios a mano'} <button class="bt lin" onClick=${()=>ir('precios')}>Ver todos</button></h2><div class="desf">${P.map(x=>html`<${Prod} key=${x.id} x=${x}/>`)}</div></section>`}
    ${G.length>0&&html`<section class="pila"><h2 class="h2">En la tienda <button class="bt lin" onClick=${()=>ir('turnos')}>Turnos</button></h2><div class="gente">${G.map(k=>html`<div><${Av} n=${GENTE[k]?.n||k}/><b>${GENTE[k]?.n||k}</b><span>${horario(k,0).c}</span></div>`)}</div></section>`}</div></div>`}</div></div>`}
