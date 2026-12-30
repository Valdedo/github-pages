// De lo que manda el servidor a lo que enseñan las pantallas. Los días van contados desde hoy (0 = hoy, -3 = hace tres).
import { colaCargas } from '../lib/offlineCargas';

const cero = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
export const dias = s => { if (!s) return null; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return Math.round((new Date(y, m - 1, d, 12) - cero()) / 864e5); };

const llano = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const MIN = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'en', 'a', 'al']);
/* TreyFACT escribe los nombres en mayúsculas: aquí se leen mejor en normal. Solo es cómo se ven. */
export const bonito = n => {
  const t = (n || '').trim().replace(/\s+/g, ' ');
  if (!t || t !== t.toUpperCase() || !/[A-ZÁÉÍÓÚÑ]{3}/.test(t)) return t;
  return t.toLowerCase().split(' ').map((w, i) => (/^\(?(s\.?l\.?u?|s\.?a|c\.?b|s\.?c|s\.l\.l|s\.?coop)\.?,?\)?$/.test(w) ? w.toUpperCase()
    : i && MIN.has(w) ? w : w.replace(/(^|[-("'./&])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()))).join(' ');
};
/* «PÉREZ LÓPEZ, JOSÉ» y «José Pérez López» son el mismo cliente */
export const claveCli = n => llano(n).replace(/\b(s\.?\s?l\.?\s?u?|s\.?\s?a|c\.?\s?b)\.?(?=\s|,|$)/g, ' ').replace(/[^a-z0-9ñ ]+/g, ' ').split(' ').filter(p => p && !MIN.has(p)).sort().join('_');

const COPIA = x => {
  const v = [[x.emailed_at, 'correo'], [x.whatsapp_at, 'whatsapp'], [x.copia_at, /^No quiso copia/.test(x.nota || '') ? 'no' : 'papel']].filter(a => a[0]).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  return v[0]?.[1] || null;
};
const nomCarga = c => {
  const n = [...new Set(c.entregas.map(e => bonito(e.cliente)).filter(Boolean))];
  return !n.length ? 'Carga vacía' : n.length === 1 ? n[0] : `${n[0]} y ${n.length - 1} más`;
};

export function armar(R, S) {
  const C = new Map();
  const cli = (nombre, tel, codigo) => {
    const n = bonito(nombre) || 'Sin nombre', k = claveCli(nombre) || 'sin_nombre';
    let c = C.get(k);
    if (!c) C.set(k, c = { id: k, n, tel: '', correo: '', copia: null, obras: [], codigos: [], auto: false, nota: null });
    if (tel && !c.tel) c.tel = String(tel).replace(/\D/g, '').slice(-9);
    if (codigo && !c.codigos.includes(codigo)) c.codigos.push(codigo);
    return c;
  };
  const cont = new Map(R.contactos.map(x => [x.codigo, x]));

  // Albaranes de venta
  S.ventas = R.firmas.map(x => {
    const ct = x.codigo_cliente && cont.get(x.codigo_cliente), c = cli(x.cliente, ct?.telefono, x.codigo_cliente);
    if (ct?.email && !c.correo) c.correo = ct.email;
    if (ct?.auto_email) c.auto = true;
    if (!c.nota && x.codigo_cliente) c.nota = x.id;   // por qué albarán se guarda su contacto
    const obra = (x.obra || '').trim();
    if (obra && !c.obras.includes(obra)) c.obras.push(obra);
    const firmado = x.status === 'firmado';
    return { id: 'v' + x.id, nid: x.id, num: x.numero, cli: c.id, obra, dia: dias(x.fecha || x.created_at) ?? 0, total: x.importe, pags: x.page_count || 1,
      firmado: firmado ? { quien: x.signed_by || c.n, dia: dias(x.signed_at) ?? 0, sin: x.sin_firma || null, at: x.signed_at } : null,
      copia: firmado ? COPIA(x) : null, copiaAt: x.emailed_at || x.whatsapp_at || x.copia_at || '', facturado: !!x.facturado_at, facAt: x.facturado_at || '', ref: x.factura_ref || '', nota: x.nota || '',
      carga: x.carga_id && x.carga_estado !== 'entregada' ? x.carga_id : null, cargaHecha: x.carga_estado === 'entregada', hoja: x.firma_entrega || null, status: x.status };
  });
  // La copia se recuerda como la última vez que se le dio
  const ult = {};
  for (const v of S.ventas) if (v.copia && v.copia !== 'no' && (!ult[v.cli] || v.copiaAt > ult[v.cli].copiaAt)) ult[v.cli] = v;
  for (const k in ult) C.get(k).copia = ult[k].copia;

  // Encargos: pedidos y reparaciones juntos
  const P = R.pedidos.filter(x => x.status !== 'cancelado').map(x => {
    const est = { pendiente: 'pedir', pedido: 'espera', parcial: 'espera', recibido: x.aviso_at ? 'avisado' : 'llegado', entregado: 'entregado' }[x.status];
    return { id: 'p' + x.id, nid: x.id, tipo: 'pedido', cli: cli(x.client_name, x.client_phone).id, tel: x.client_phone || '', que: x.resumen || x.reference || x.notes || 'Pedido', prov: x.supplier_name || 'Sin proveedor', est,
      dia: dias(x.order_date || x.created_at) ?? 0, llega: dias(est === 'espera' || est === 'pedir' ? x.expected_date : x.received_date), avisado: dias(x.aviso_at), notas: x.notes || '', status: x.status,
      parte: x.status === 'parcial' ? (x.lines_received ? `${x.lines_received} de ${x.line_count}` : 'una parte') : null, orden: x.created_at };
  });
  const Q = R.reparaciones.map(x => {
    const est = { recibida: 'pedir', en_taller: 'espera', reparada: x.aviso_at ? 'avisado' : 'llegado', entregada: 'entregado' }[x.status];
    return { id: 'r' + x.id, nid: x.id, tipo: 'reparacion', cli: cli(x.client_name, x.client_phone).id, tel: x.client_phone || '', que: [x.tool_description, x.tool_brand, x.tool_model].filter(Boolean).join(' '), averia: x.problem_description || '',
      prov: x.taller || 'Sin taller', est, dia: dias(x.date_received) ?? 0, llega: dias(est === 'espera' || est === 'pedir' ? x.date_estimated_return : x.date_repaired), avisado: dias(x.aviso_at),
      importe: x.final_price ?? x.estimated_price ?? null, notas: x.notes || '', status: x.status, o: x, orden: x.created_at };
  });
  S.encargos = [...P, ...Q].sort((a, b) => a.dia - b.dia);

  // Lo que falta en la tienda y los recados
  const nt = x => ({ id: x.id, dia: dias(x.created_at) ?? 0, quien: x.de, de: x.de });
  S.faltas = R.notas.filter(x => x.tipo === 'falta').map(x => ({ ...nt(x), que: x.texto, prov: x.proveedor || 'Sin proveedor' }));
  S.recados = R.notas.filter(x => x.tipo === 'recado').map(x => ({ ...nt(x), txt: x.texto, para: x.para || x.de }));

  // Patatas de siembra
  if (R.patatas) {
    S.campana = R.patatas.campana; S.variedades = R.patatas.variedades;
    S.patatas = R.patatas.encargos.map(x => ({ id: x.id, cli: cli(x.client_name, x.client_phone).id, nombre: x.client_name, tel: x.client_phone || '', notas: x.notes || '', dia: dias(x.created_at) ?? 0, lin: x.lineas }));
  }

  // Cargas. Lo marcado sin cobertura sigue marcado aunque lo del servidor (o la copia guardada) aún no lo sepa
  const cola = new Map(); for (const x of colaCargas()) cola.set(x.tipo + (x.lineaId ?? x.entregaId), x);
  const marca = l => cola.get('marca' + l.id), lista = e => { const x = cola.get('lista' + e.id); return x ? x.lista : !!e.lista_at; };
  S.cargas = R.cargas.map(o => ({ id: String(o.id), nid: o.id, nom: nomCarga(o), enviada: !!o.enviada_at, dia: dias(o.created_at) ?? 0, estado: o.estado,
    ent: o.entregas.map(e => ({ id: e.id, v: e.albaran_id ? 'v' + e.albaran_id : null, num: e.albaran_numero || e.numero || '', cli: cli(e.cliente, e.telefono).id, cliente: bonito(e.cliente), obra: e.lugar || '', notas: e.notas || '', dudas: e.dudas || '', servir: e.servir, pagado: e.pagado, tel: e.telefono || '',
      lin: e.lineas.map(l => ({ id: l.id, c: l.cantidad, u: l.unidad || '', d: l.descripcion, k: l.codigo, ok: marca(l)?.ok ?? l.cargado_ok, parte: marca(l) ? null : l.cargado, duda: l.duda })), lista: lista(e), firmantes: e.firmantes || [], cambiado: !!e.albaran_cambiado,
      hecho: e.estado === 'entregada' ? { quien: e.firmado_por, sin: e.sin_firma, dia: dias(e.firmado_at) ?? 0, foto: e.foto_entrega } : null })) }));

  // Compras
  S.compras = R.compras.map(d => ({ id: d.id, prov: d.supplier_name || '', num: d.doc_number || '', dia: dias(d.doc_date || d.created_at) ?? 0, subido: dias(d.created_at) ?? 0, n: d.article_count, archivo: d.original_filename,
    est: d.terminado_at ? 'hecho' : 'colocar', lee: d.status === 'processing' || d.status === 'uploaded', cola: d.status === 'uploaded', error: d.status === 'error', drive: d.drive_estado || null, carpeta: d.drive_carpeta || '', gemelo: d.gemelo_id || null }));

  // Papelera
  S.basura = R.basura.map(b => ({ id: b.id, tipo: b.tipo, n: b.titulo, de: bonito(b.cliente), quien: b.quien, dia: dias(b.borrado_at) ?? 0 }));

  // Turnos
  if (R.ajustes) {
    const a = R.ajustes;
    S.rot = { ancla: a.ancla, inicio: a.inicio, semanas: a.semanas }; S.tipos = a.tipos; S.vacPrev = a.vac_previas || {};
    S.equipo = a.empleados; S.fest = a.festivos; S.vac = a.vacaciones.map(v => ({ id: v.id, k: v.empleado, ini: v.inicio, fin: v.fin, nota: v.nota || '', dias: v.dias }));
  }
  const T = {};
  for (const c of Object.values(R.cuadrante)) for (const e of c.empleados) for (const d of e.dias) if (d.cambio) T[e.id + '|' + d.fecha] = { tipo: d.clase === 'trabajo' ? d.tipo : 'libre', nota: d.nota || '' };
  S.turnos = T;

  // Vencimientos
  if (R.venc) {
    S.facturas = R.venc.facturas.map(f => ({ ...f, num: f.num || '', p: bonito(f.p).replace(/,?\s+(S\.?\s?[LA]\.?(U\.?)?|S\.?COOP\.?)$/i, ''), t: f.t || 0, fd: dias(f.fd), pz: f.pz.map(x => ({ d: dias(x.d), t: x.t ?? 0 })) }));
    for (const f of S.facturas) if (f.fd == null) f.fd = f.pz.length ? f.pz[0].d - 30 : 0;
    S.facturas.sort((a, b) => b.fd - a.fd);
    S.vaj = R.venc.ajustes; S.venc = R.venc;
  }
  S.clientes = [...C.values()].filter(c => c.id !== 'sin_nombre').sort((a, b) => a.n.localeCompare(b.n, 'es'));
  S.cliDe = C;
}
