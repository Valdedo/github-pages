// Más: clientes, turnos, etiquetas, papelera, los códigos, lo de este aparato y volver a la versión de siempre.
import { cerrados, pegadas } from './album.js';
import { TODAS } from './coleccion.js';
import { verAsis, javiQuitado } from './asis/asis.js';
import { hayNueva } from '../components/NuevaVersion';
import { abiertos } from './asis/apuntes.js';
import { html, S, haz, trae, avisa, hoja, cierra, pregunta, ir, abre, api, Ico, Cab, Fila, Seccion, Girando, useState, useEffect, nomDe, yo, esAdmin, enTienda, esMelchor, pl, fCorta, fLarga, Av } from './nucleo.js';
import { dias as diasDe } from './datos.js';
import { abreHola } from './hola.js';
import { horario } from './turnos.js';
import { useEtiquetasTarifa } from '../lib/etiquetasTarifa';
import { activarAvisos, desactivarAvisos, estadoAvisos } from '../lib/avisos';
import { cerrarSesion, setSesion, sesionPersonal } from '../auth';
import { setReparto } from '../reparto';
import { version27 } from '../lib/version27';
import { salva, tocaSalva, quiereSalva, ponSalva } from './salva.js';

export const siempreTab = () => { try { const v = localStorage.getItem('cf27tab'); return v ? v === 'si' : null; } catch { return null; } };
const ponTab = si => { try { localStorage.setItem('cf27tab', si ? 'si' : 'no'); } catch { /* nada */ } };
/* Los avisos al móvil: cómo están en este aparato y el botón que los pone o los quita */
export function usaAvisos() {
  const [av, sav] = useState(null);
  useEffect(() => { estadoAvisos().then(sav).catch(() => {}); }, []);
  return [av, av === 'instalar' ? () => hoja('Instalar la app', () => html`<p>En Safari, toca «Compartir» y luego «Añadir a pantalla de inicio». Ábrela desde ese icono y vuelve aquí.</p>`) : async () => { try { if (av === 'activados') { await desactivarAvisos(); sav('desactivados'); avisa('Avisos quitados en este aparato'); } else { const e = await activarAvisos(); sav(e); if (e === 'activados') avisa('Avisos activados en este aparato'); else if (e === 'bloqueados') avisa('El navegador los tiene bloqueados: hay que permitirlos en sus ajustes', null, true); } } catch { avisa('No se pudieron activar. Prueba otra vez con cobertura.', null, true); } }];
}
const FilaAvisos = () => { const [av, cambia] = usaAvisos(); return av && av !== 'no-soportado' ? html`<${Fila} i="campana" c="p" t="Avisos en este aparato" d=${{ activados: 'Activados. Toca para quitarlos', desactivados: 'Quitados. Toca para activarlos', bloqueados: 'Bloqueados en el navegador', instalar: 'Primero hay que instalar la app' }[av]} on=${cambia}/>` : null; };
const Quien = () => html`<div class="yo-f"><${Av} n=${yo().n}/><span><b>${yo().n}</b><span>${horario(S.quien, 0).t}</span></span></div>`;
/* El código de la tienda solo lo cambia Andrés: en los aparatos compartidos no sale */
/* Para saber si un aparato tiene lo último, y ponerlo sin cerrar la app */
function Aldia() {
  const [e, se] = useState('Mirándolo…'), mira = async () => { const h = await hayNueva(); se(h ? 'Hay una versión nueva. Toca para ponerla' : h === null ? 'No se ha podido mirar. Toca para probar otra vez' : 'Tienes la última versión'); return h; };
  useEffect(() => { mira(); }, []);
  return html`<${Fila} i="girar" c="p" t="Actualizar la app" d=${e} on=${async () => { if (await mira()) location.reload(); else avisa('Ya tienes la última versión'); }}/>`;
}
const Pie = () => html`<div class="bts">${sesionPersonal() && html`<button class="bt" onClick=${miCodigo}><${Ico} n="llave"/>Mi código</button>`}<button class="bt r" onClick=${() => pregunta('Cerrar la sesión', 'En este aparato habrá que volver a escribir el código.', 'Cerrar sesión', () => { cerrarSesion(); setReparto(false); location.href = '/'; }, true)}><${Ico} n="salir"/>Cerrar sesión</button></div>`;

export function Mas() {
  const et = useEtiquetasTarifa(), [tb, stb] = useState(siempreTab() === true), [sv, ssv] = useState(quiereSalva());
  /* Melchor y Manolo: lo justo */
  if (!enTienda()) return html`<${Cab} t="Más"/><div class="pag main"><div class="cuerpo"><${Quien}/><div class="pila rej">${esMelchor() && html`<${FilaAvisos}/>`}<${Fila} i="info" c="p" t="Qué cambia en la app" d="Lo que salió la primera vez" on=${() => abreHola()}/></div><${Pie}/></div></div>`;
  const A = [...(esAdmin() ? [['apuntes', 'nota', 'Mis apuntes', abiertos().length ? `${pl(abiertos().length, 'cosa')} sin hacer. Solo los ves tú` : 'Solo los ves tú']] : []), ['clientes', 'gente', 'Clientes', 'Todo lo pendiente de cada uno'], ['turnos', 'cal', 'Turnos', 'Quién está y quién libra'], ['vencimientos', 'banco', 'Vencimientos', 'Lo que carga el banco'], ['cierre', 'mesok', 'Cierre del mes', 'Qué falta por firmar y facturar'], ['etiquetas', 'imp', 'Etiquetas', et.length ? `${et.length} en la hoja` : 'La hoja de imprimir'], ['tableta', 'tableta', 'Modo tableta', 'Precios en grande para el mostrador'], ['papelera', 'bas', 'Papelera', S.basura.length ? pl(S.basura.length, 'cosa borrada', 'cosas borradas') : 'Lo borrado, 30 días'], ['album', 'pega', 'Álbum de pegatinas', cerrados().length ? pl(cerrados().length, 'sobre') + ' por abrir' : `${pegadas()} de ${TODAS.length}`]];
  return html`<${Cab} t="Más"/><div class="pag main"><div class="cuerpo"><${Quien}/>
    <div class="pila rej">${A.filter(a => a[0] !== 'vencimientos' || esAdmin()).map(([a, i, t, d]) => html`<${Fila} i=${i} c="p" t=${t} d=${d} a=${a}/>`)}</div>
    <${Seccion} t="Ajustes" cols>${esAdmin() && html`<${Fila} i="llave" c="p" t="Códigos" d="El de cada uno para entrar" a="codigos"/><${Fila} i="ajus" c="p" t="Márgenes y precios" d="Lo que se gana y cómo se redondea" on=${() => abre('/ajustes')}/><${Fila} i="gente" c="p" t="Quién tiene la 2027" d="Todos, desde el 2 de enero" a="lanza"/><${Fila} i="voz" c="p" t="Javi, el asistente" d="Hablarle, lo que gasta y lo que no encontró" on=${verAsis}/><${Aldia}/>`}
      ${!esAdmin() && !javiQuitado() && html`<${Fila} i="voz" c="p" t="Javi, el asistente" d="Qué le puedes pedir y cómo" on=${verAsis}/>`}
      <${FilaAvisos}/>
      <${Fila} i="tableta" c="p" t="Abrir siempre en modo tableta" d=${tb ? 'Sí, en este aparato' : 'No, en este aparato'} on=${() => { ponTab(!tb); stb(!tb); avisa(!tb ? 'Este aparato abrirá en modo tableta' : 'Este aparato abrirá en Hoy'); }}/>
      <${Fila} i="reloj" c="p" t="Salvapantallas" d=${!tocaSalva() ? 'Sale en la tableta y en el ordenador' : sv ? 'Sale al minuto sin tocar nada' : 'Quitado en este aparato'} on=${() => salvaHoja(sv, ssv)}/>
      <${Fila} i="info" c="p" t="Qué cambia" d="Lo que se quita, se junta y se añade" a="cambios"/><${Fila} i="antes" c="p" t="Volver a la versión de siempre" d="Los datos son los mismos en las dos" on=${() => pregunta('Volver a la de siempre', 'La app se abre como antes en este aparato. Para volver a esta, toca el círculo de arriba y «Ir a la versión 2027».', 'Volver a la de siempre', () => version27.poner(false))}/><//>
    <${Pie}/></div></div>`;
}
/* ── Andrés: quién abre la 2027 y desde cuándo. Cambia en su aparato al abrir la app, o en unos minutos si la tiene abierta ── */
const ROL_DE = { patricia: 'tienda', oscar: 'tienda', tienda: 'tienda', melchor: 'reparto', manolo: 'consulta' };
export function Lanza() {
  const [d, sd] = useState(null), [m, sm] = useState(null);
  useEffect(() => { api.api.get('/api/v27/lanzamiento').then(r => sd(r.data)).catch(e => sm(api.describeApiError(e))); }, []);
  const ya = d && diasDe(d.desde) <= 0, dia = d && fLarga(diasDe(d.desde)).toLowerCase(), corto = n => (n.startsWith('Ordenador') ? 'La tienda' : n);
  const como = p => (p.modo === 'no' ? 'Sigue con la de siempre' : p.modo === 'ya' || ya ? 'Ya la tiene' : `Desde el ${dia}`);
  /* Javi se le puede quitar a cada uno sin tocar lo demás. Cambia al volver a abrir la app */
  const [sin, ssin] = useState(null), JAVI = ['patricia', 'oscar', 'tienda'];
  useEffect(() => { api.api.get('/api/v27/asistente').then(r => ssin(r.data.sin || [])).catch(() => {}); }, []);
  const javi = (p, puesto) => { cierra(); haz({ msg: `${corto(p.nombre)}: ${puesto ? 'con' : 'sin'} Javi`, api: async () => { ssin((await api.api.put('/api/v27/asistente/quien', { persona: p.id, puesto })).data.sin); }, des: async () => { ssin((await api.api.put('/api/v27/asistente/quien', { persona: p.id, puesto: !puesto })).data.sin); } }); };
  const pone = (p, modo, msg) => { const antes = p.modo; cierra(); haz({ msg, ya: () => { p.modo = modo; }, api: async () => { sd((await api.api.put('/api/v27/lanzamiento', { persona: p.id, modo })).data); }, des: async () => { sd((await api.api.put('/api/v27/lanzamiento', { persona: p.id, modo: antes })).data); } }); };
  const abreP = p => hoja(corto(p.nombre), () => html`<div class="pila"><p class="nota">${p.id === 'tienda' ? 'El ordenador, el teléfono y la tableta que entran con el código de la tienda. ' : ''}${como(p)}.${sin && JAVI.includes(p.id) && sin.includes(p.id) ? ' Sin Javi.' : ''}</p>
    <button class="bt f g t" onClick=${() => { cierra(); abreHola(ROL_DE[p.id], corto(p.nombre)); }}>Ver lo que le sale al abrirla</button>
    ${!ya && p.modo !== 'ya' && html`<button class="bt t" onClick=${() => pone(p, 'ya', `${corto(p.nombre)}: con la 2027 desde ya`)}>Ponérsela ya</button>`}
    ${p.modo !== 'no' && html`<button class="bt t" onClick=${() => pone(p, 'no', `${corto(p.nombre)}: con la de siempre`)}>${ya || p.modo === 'ya' ? 'Volverle a la de siempre' : 'Que siga con la de siempre'}</button>`}
    ${p.modo && html`<button class="bt t" onClick=${() => pone(p, null, ya ? `${corto(p.nombre)}: con la 2027` : `${corto(p.nombre)}: el ${dia}`)}>${ya ? 'Ponerle la 2027' : 'Dejarlo para su día'}</button>`}
    ${sin && JAVI.includes(p.id) && html`<button class="bt t" onClick=${() => javi(p, sin.includes(p.id))}>${sin.includes(p.id) ? 'Ponerle a Javi' : 'Quitarle a Javi, el asistente'}</button>`}</div>`);
  return html`<${Cab} atras="Más" padre="mas" t="Quién tiene la 2027" sub=${d ? (ya ? 'Para todos' : `Para todos, el ${dia}`) : ''}/><div class="pag main"><div class="cuerpo">${m ? html`<p class="tar">${m}</p>` : !d ? html`<${Girando} t="Un momento…"/>` : html`<div class="pila">${d.personas.map(p => html`<${Fila} key=${p.id} av=${corto(p.nombre)} t=${corto(p.nombre)} d=${como(p)} on=${() => abreP(p)}/>`)}</div>
    <p class="nota">Les cambia sola al abrir la app. Si algo no va bien con alguien, tócalo y vuélvele a la de siempre: los datos son los mismos.</p>`}</div></div>`;
}
/* En el móvil no sale solo, pero se puede ver */
const salvaHoja = (sv, ssv) => hoja('Salvapantallas', () => html`<div class="pila"><p>${tocaSalva() ? 'Sale cuando pasa un minuto sin tocar nada. Al tocar la pantalla se vuelve a donde se estaba.' : 'En la tableta y en el ordenador sale cuando pasa un minuto sin tocar nada. En el móvil no sale solo.'}</p><button class="bt f g t" onClick=${() => { cierra(); salva({ siempre: true }); }}>Verlo ahora</button>${tocaSalva() && html`<button class="bt t" onClick=${() => { ponSalva(!sv); ssv(!sv); cierra(); avisa(sv ? 'Salvapantallas quitado en este aparato' : 'Salvapantallas puesto en este aparato'); }}>${sv ? 'Quitarlo en este aparato' : 'Ponerlo en este aparato'}</button>`}</div>`);
const QUE = { pedido: ['encargos', 'encargos'], reparacion: ['her', 'reparaciones'], patatas: ['brote', 'patatas'] };
export function Papelera() {
  return html`<${Cab} atras="Más" padre="mas" t="Papelera" sub="Lo borrado se guarda 30 días"/><div class="pag main"><div class="cuerpo">${S.basura.length ? html`<div class="pila">${S.basura.map(b => html`<article class="enc" key=${b.id}><span class="av"><${Ico} n=${QUE[b.tipo]?.[0] || 'bas'}/></span><div class="x"><b>${b.n}</b><span>${b.de}</span><small>Lo borró ${nomDe(b.quien)}, ${fCorta(b.dia)}</small></div><button class="a f" onClick=${() => haz({ msg: 'Recuperado', ya: s => { s.basura = s.basura.filter(x => x.id !== b.id); }, api: () => api.api.post(`/api/v27/papelera/${b.id}/recuperar`), toca: ['basura', { pedido: 'pedidos', reparacion: 'reparaciones', patatas: 'patatas' }[b.tipo]] })}>Recuperar</button></article>`)}</div>` : html`<p class="tar">No hay nada borrado. Aquí van los pedidos, las reparaciones y las patatas que se borran.</p>`}</div></div>`;
}
const VE = { admin: 'Lo ve todo', tienda: 'Todo menos vencimientos y códigos', reparto: 'Sus cargas, firmas y turnos', consulta: 'Solo mirar precios y vencimientos', pda: 'Precios y códigos de barras' };
export function Codigos() {
  const [P, sp] = useState(null), [m, sm] = useState(null);
  useEffect(() => { api.accesoEstado().then(r => sp(r.data.personas || [])).catch(e => sm(api.describeApiError(e))); }, []);
  const pone = p => hoja('Código de ' + p.nombre, () => {
    const [v, sv] = useState(''), [e, se] = useState(null), [l, sl] = useState(false);
    const va = async x => { x.preventDefault(); sl(true); se(null); try { const { data } = await api.accesoCodigo(p.id, v); if (data.token && data.rol) setSesion(data.token, data.rol, data.persona); cierra(); avisa(`Código de ${p.nombre} cambiado`); sp(L => L.map(y => (y.id === p.id ? { ...y, tiene_codigo: true } : y))); } catch (z) { se(api.describeApiError(z)); } sl(false); };
    return html`<form class="pila" onSubmit=${va}><p class="nota">Seis números o letras como mínimo, sin espacios. ${p.nombre} tendrá que escribir el nuevo la próxima vez que entre.</p><label class="campo"><span>Código nuevo</span><input id="cod-nuevo" autocomplete="off" maxlength="32" value=${v} onInput=${x => sv(x.target.value.replace(/\s/g, ''))}/></label>${e && html`<p class="rojo-t">${e}</p>`}<button class="bt f g t" disabled=${v.length < 6 || l}>Guardar</button></form>`;
  });
  return html`<${Cab} atras="Más" padre="mas" t="Códigos" sub="Cada uno entra con el suyo"/><div class="pag main"><div class="cuerpo">${m ? html`<p class="tar">${m}</p>` : !P ? html`<${Girando} t="Un momento…"/>` : html`<div class="pila rej">${P.map(p => html`<div class="enc" key=${p.id}><${Av} n=${p.nombre}/><div class="x"><b>${p.nombre}</b><span>${p.id === 'tienda' ? 'Para los aparatos compartidos' : VE[p.rol] || ''}</span>${!p.tiene_codigo && html`<small class="r">Todavía no tiene código</small>`}</div><button class="a" onClick=${() => pone(p)}>${p.tiene_codigo ? 'Cambiar' : 'Ponerlo'}</button></div>`)}</div>
    <button class="bt t" onClick=${() => pregunta('Cerrar todas las sesiones', 'Todos los móviles y ordenadores tendrán que volver a escribir su código. Tú sigues dentro en este.', 'Cerrarlas', async () => { try { const { data } = await api.accesoCerrarTodas(); setSesion(data.token, data.rol, data.persona); avisa('Sesiones cerradas en los demás aparatos'); } catch (e) { avisa(api.describeApiError(e), null, true); } }, true)}>Cerrar sesión en todos los aparatos</button>`}</div></div>`;
}
const miCodigo = () => hoja('Cambiar mi código', () => {
  const [d, sd] = useState({ a: '', b: '', c: '' }), [e, se] = useState(null), [l, sl] = useState(false), ok = d.a && /^\d{6,8}$/.test(d.b) && d.b === d.c;
  const C = (k, t) => html`<label class="campo"><span>${t}</span><input id=${'mc-' + k} type="password" autocomplete=${k === 'a' ? 'current-password' : 'new-password'} inputmode=${k === 'a' ? undefined : 'numeric'} maxlength=${k === 'a' ? 32 : 8} value=${d[k]} onInput=${x => sd({ ...d, [k]: x.target.value.replace(k === 'a' ? /\s/g : /\D/g, '') })}/></label>`;
  return html`<form class="pila" onSubmit=${async x => { x.preventDefault(); sl(true); se(null); try { const { data } = await api.accesoMiCodigo(d.a, d.b); setSesion(data.token, data.rol, data.persona); cierra(); avisa('Tu código está cambiado'); } catch (z) { se(api.describeApiError(z)); } sl(false); }}>${C('a', 'El de ahora')}${C('b', 'El nuevo, de 6 a 8 números')}${C('c', 'El nuevo otra vez')}${d.c && d.b !== d.c && html`<p class="nota">Los dos nuevos no son iguales.</p>`}${e && html`<p class="rojo-t">${e}</p>`}<button class="bt f g t" disabled=${!ok || l}>Guardar</button></form>`;
});
const CAM = [['Se quita', 'r', [['Consultar precio, Catálogo y Etiquetas 100×50', 'Eran tres sitios para lo mismo. Todo está en Precios.'], ['Análisis de compras', 'En el día a día no aportaba.'], ['El tutorial y el correo en Inicio', 'El correo se mira en el correo.']]],
  ['Se junta', '', [['Pedidos, Reparaciones y Patatas', 'En Encargos, ordenados por lo que toca: avisar, pedir, esperar, recoger.'], ['Venta, Compra y Cargas', 'En Albaranes. Subir de venta y subir de compra siguen separados.'], ['Tarifas de la tienda y de la tableta', 'Los mismos precios en todos los sitios, con la cuenta del cliente a mano.']]],
  ['Se mejora', '', [['Después de firmar', 'El albarán desaparece. Sale «Firmado» con imprimir, WhatsApp, correo o sin copia, y vuelve sola a la lista.'], ['La copia de cada cliente', 'La app recuerda cómo se le dio la última vez y la pone la primera.'], ['El buscador', 'Encuentra precios, clientes, encargos y albaranes desde Hoy.'], ['Las tarifas', 'Dentro de una familia se filtra por tipo de pieza y por medida.'], ['Los turnos', 'Semana y mes, de todos y de cada uno.'], ['Vencimientos', 'Semanas, calendario o meses, qué se le paga a cada proveedor y las facturas que conviene mirar.'], ['Un albarán olvidado en pantalla', 'A los dos minutos se cierra solo y vuelve a la lista.']]],
  ['Es nuevo', 'b', [['Apuntar con una frase', 'Se escribe o se dicta y la app sabe si es pedido, reparación, falta o recado.'], ['Lo que falta en la tienda', 'Se apunta con «Se acaba» en cualquier precio y queda en Encargos, en la pestaña Faltas, por proveedor.'], ['Los recados', 'En Apuntar, para uno mismo, para otro o para toda la tienda. Salen en Hoy.'], ['La ficha del cliente', 'Todo lo que tiene pendiente en una pantalla.'], ['Cierre del mes', 'Lo que falta por firmar o facturar, y los números de TreyFACT que nadie subió.'], ['La papelera', 'Los pedidos, reparaciones y patatas borrados se recuperan durante 30 días.'], ['Las pegatinas', 'También al entregar, al mandar la copia y en los avisos, con un álbum donde se van pegando.'], ['El salvapantallas', 'En la tableta y en el ordenador, al minuto sin tocar nada. Al tocar se vuelve a donde se estaba.']]]];
export function Cambios() { return html`<${Cab} atras="Más" padre="mas" t="Qué cambia" sub="Repaso de todas las funciones" der=${html`<button class="bt b" onClick=${() => abreHola()}>En breve</button>`}/><div class="pag main"><div class="cuerpo dos">${CAM.map(([t, c, L]) => html`<section class="pila"><h2 class="h2">${t}</h2>${L.filter(x => x[0] !== 'Vencimientos' || esAdmin()).map(([a, b]) => html`<div class=${'tar camb ' + c}><b class="tt">${a}</b><span>${b}</span></div>`)}</section>`)}</div></div>`; }
