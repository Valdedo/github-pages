/** Patatas de siembra: encargos de la campaña, dentro de Pedidos. Ver `lib/patatas.ts`. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ClipboardList, Copy, Euro, Minus, PackageCheck, Phone, Plus, Tag, Trash2, X } from 'lucide-react';
import { borrarPatatas, cambiarPatatas, crearPatatas, describeApiError, estadoPatatas, getPatatas, listOrders, ponerVariedades } from '../api/client';
import { useCfToast } from '../components/CfToast';
import { Vacio } from '../components/Pegatinas';
import { useConfirm } from '../components/ConfirmModal';
import { ConnectionError } from '../components/ConnectionError';
import { leerImporte } from '../components/AvisoCliente';
import { CampoCliente, EncBloque, EncCabecera, EncFila, EncHechos, EncModal, EncNota, EncPestanas, EncResumen, EncSeccion, clientesConocidos, type EncInfo } from '../components/Encargos';
import { OTRAS, VARIEDADES, cant, importe, ordenar, porLlevar, resumen, sacos, sinCobrar, suma } from '../lib/patatas';
import { coincide, euros, normaliza, plural } from '../lib/texto';
import { mensajeError } from '../lib/descargas';
import { cuando } from '../lib/encargosNuevo';
import type { PatataEncargo, PatatasCampana } from '../types';
import './patatas.css';

const ultimaVez = (e: PatataEncargo) => e.lineas.map(l => l.llevado_at || '').sort().pop() || '';

export function PatatasPage() {
  const { toast, show } = useCfToast();
  const { confirm, ConfirmDialog } = useConfirm();
  const [d, setD] = useState<PatatasCampana | null>(null);
  const [campana, setCampana] = useState<number | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [ficha, setFicha] = useState<PatataEncargo | 'nuevo' | null>(null);
  const [lleva, setLleva] = useState<PatataEncargo | null>(null);
  const [variedad, setVariedad] = useState<string | null>(null);
  const [verPrecios, setVerPrecios] = useState(false);
  const [deOtros, setDeOtros] = useState<{ client_name?: string; client_phone?: string | null }[]>([]);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(() => getPatatas(campana)
    .then(r => { setD(r.data); setError(null); })
    .catch(e => setError(describeApiError(e))), [campana]);
  useEffect(() => { cargar(); }, [cargar]);
  // Lo usan varios a la vez: al volver a la pantalla, lo último
  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') cargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [cargar]);
  // Nombres y teléfonos de los pedidos de siempre, para no volver a escribirlos
  useEffect(() => { listOrders().then(r => setDeOtros(r.data)).catch(() => { /* solo son sugerencias */ }); }, []);

  const encargos = useMemo(() => d?.encargos ?? [], [d]);
  const precios = useMemo(() => new Map((d?.variedades ?? []).filter(v => v.precio != null).map(v => [v.nombre, v.precio!])), [d]);
  const conocidos = useMemo(() => clientesConocidos([...encargos, ...deOtros]), [encargos, deOtros]);

  /** Por variedad: encargados en total, pedidos al proveedor y lo que falta por pedir. */
  const totales = useMemo(() => {
    const enc = new Map<string, number>(), quedan = new Map<string, number>();
    for (const e of encargos) for (const l of e.lineas) {
      enc.set(l.variedad, (enc.get(l.variedad) || 0) + l.sacos);
      if (!l.llevado_at) quedan.set(l.variedad, (quedan.get(l.variedad) || 0) + l.sacos);
    }
    const ped = new Map((d?.variedades ?? []).map(v => [v.nombre, v.pedidos]));
    const nombres = ordenar([...enc.keys(), ...[...ped].filter(([, n]) => n > 0).map(([n]) => n)]);
    return nombres.map(nombre => {
      const encargados = enc.get(nombre) || 0, pedidos = ped.get(nombre) || 0;
      return { nombre, encargados, pedidos, faltan: Math.max(0, encargados - pedidos), quedan: quedan.get(nombre) || 0 };
    });
  }, [encargos, d]);
  const faltan = totales.filter(t => t.faltan > 0);

  const q = busca.trim();
  const lista = encargos.filter(e => !q || coincide(q, e.client_name, e.client_phone, e.notes, resumen(e.lineas)));
  const llevar = lista.filter(e => porLlevar(e).length > 0);
  const deben = lista.filter(e => sinCobrar(e).length > 0);
  const hechos = lista.filter(e => !porLlevar(e).length && !sinCobrar(e).length).sort((a, b) => ultimaVez(b).localeCompare(ultimaVez(a)));
  const sacosFaltan = suma(faltan.map(t => ({ sacos: t.faltan })));
  const infoPedir: EncInfo = { id: 'pedir', titulo: 'Sacos por variedad', corto: 'Por pedir', n: sacosFaltan, color: 'azul', icono: ClipboardList };
  const infoLlevar: EncInfo = { id: 'llevar', titulo: 'Por llevar', corto: 'Por llevar', n: llevar.length, color: 'verde', icono: PackageCheck };
  const infoDeben: EncInfo = { id: 'deben', titulo: 'Se las llevaron sin pagar', corto: 'Sin pagar', n: deben.length, color: 'naranja', icono: Euro };

  const hacer = async (f: () => Promise<unknown>, texto: string, undo?: () => Promise<unknown>) => {
    if (ocupado) return false;
    setOcupado(true);
    try {
      await f();
      await cargar();
      show(texto, undo ? { undo: async () => { await undo(); await cargar(); } } : {});
      return true;
    } catch (e) {
      show(mensajeError(e, 'No se pudo guardar'), { error: true });
      return false;
    } finally { setOcupado(false); }
  };

  const ponerEstado = (e: PatataEncargo, ids: number[], cambio: { llevado?: boolean; cobrado?: boolean }, texto: string) => {
    const antes = e.lineas.filter(l => ids.includes(l.id)).map(l => ({ id: l.id, llevado: !!l.llevado_at, cobrado: l.cobrado }));
    return hacer(() => estadoPatatas(e.id, antes.map(l => ({ ...l, ...cambio }))), texto, () => estadoPatatas(e.id, antes));
  };

  const copiar = async () => {
    const txt = `Patata de siembra para Casa Fonso:\n${faltan.map(t => `- ${t.nombre}: ${sacos(t.faltan)}`).join('\n')}\nTotal: ${sacos(sacosFaltan)}`;
    try { await navigator.clipboard.writeText(txt); show('Lista copiada: pégala en el WhatsApp o el correo del proveedor'); }
    catch { show('No se pudo copiar en este aparato', { error: true }); }
  };
  const yaPedido = () => {
    if (!d) return;
    const antes = faltan.map(t => ({ nombre: t.nombre, pedidos: t.pedidos }));
    hacer(() => ponerVariedades(d.campana, faltan.map(t => ({ nombre: t.nombre, pedidos: t.encargados }))),
      'Apuntado como pedido al proveedor', () => ponerVariedades(d.campana, antes));
  };

  const borrar = async (e: PatataEncargo) => {
    if (!(await confirm({ title: 'Borrar el encargo', message: `¿Borrar las patatas de ${e.client_name}? No se puede deshacer.`, confirmLabel: 'Borrar', danger: true }))) return;
    if (await hacer(() => borrarPatatas(e.id), `Borrado el encargo de ${e.client_name}`)) setFicha(null);
  };

  if (!d) return <div className="page enc-page"><EncPestanas />{error ? <ConnectionError message={error} onRetry={cargar} /> : <div className="enc-cargando">Cargando…</div>}</div>;

  const dinero = (ls: { variedad: string; sacos: number }[]) => { const n = importe(ls, precios); return n == null ? '' : ` · ${euros(n)}`; };

  return (
    <div className="page enc-page pat-page">
      {toast}
      {ConfirmDialog}
      {error && <ConnectionError message={error} onRetry={cargar} />}
      <EncPestanas />
      <EncCabecera titulo="Patatas de siembra" nuevo="Apuntar patatas" onNuevo={() => setFicha('nuevo')}
        busca={busca} setBusca={setBusca} placeholder="Cliente o variedad" />
      <div className="pat-camp">
        {d.campanas.length > 1 ? (
          <label>Campaña <select className="form-input" value={d.campana} onChange={e => setCampana(Number(e.target.value))}>
            {d.campanas.map(c => <option key={c} value={c}>{c}</option>)}
          </select></label>
        ) : <span>Campaña {d.campana}</span>}
        {encargos.length > 0 && <button type="button" className="enc-link pat-precios-btn" onClick={() => setVerPrecios(true)}><Tag size={15} /> Precios</button>}
        {encargos.length > 0 && <span>{plural(encargos.length, 'cliente')} · {sacos(suma(encargos.flatMap(e => e.lineas)))}</span>}
      </div>

      {!encargos.length ? (
        <Vacio dibujo="patatas" titulo="Aún no hay patatas encargadas" texto="Apunta el cliente y los sacos que quiere. La cuenta de lo que hay que pedir sale sola.">
          <div className="pat-vacio-btn">
            <button className="btn btn-primary" onClick={() => setFicha('nuevo')}><Plus size={17} /> Apuntar patatas</button>
            <button className="btn btn-ghost" onClick={() => setVerPrecios(true)}><Tag size={16} /> Poner los precios</button>
          </div>
        </Vacio>
      ) : (
        <>
        {!q && <EncResumen secciones={[infoPedir, infoLlevar, infoDeben]} />}
        <div className="enc-tablero">
          {!q && (
            <section id="sec-pedir" className="enc-sec" aria-label="Sacos por variedad">
              <h2 className="enc-sec-cab"><span className="enc-sec-t">Sacos por variedad</span></h2>
              <div className="pat-tabla" role="table">
                <div className="pat-tr pat-th" role="row">
                  <span role="columnheader">Variedad</span><span role="columnheader">Encargados</span>
                  <span role="columnheader">Pedidos</span><span role="columnheader">Por pedir</span><span role="columnheader">Por llevar</span>
                </div>
                {totales.map(t => (
                  <button type="button" className="pat-tr" role="row" key={t.nombre} onClick={() => setVariedad(t.nombre)}
                    aria-label={`${t.nombre}: cambiar lo pedido o el precio`}>
                    <span role="cell"><b>{t.nombre}</b><small>{precios.has(t.nombre) ? `${euros(precios.get(t.nombre))}/saco` : 'Poner precio'}</small></span>
                    <span role="cell">{cant(t.encargados)}</span>
                    <span role="cell">{cant(t.pedidos)}</span>
                    <span role="cell" className={t.faltan ? 'falta' : 'bien'}>{t.faltan ? cant(t.faltan) : <Check size={17} aria-label="Nada" />}</span>
                    <span role="cell">{cant(t.quedan)}</span>
                  </button>
                ))}
              </div>
              {faltan.length > 0 && (
                <div className="pat-pedir">
                  <span>{sacos(sacosFaltan)} por pedir al proveedor</span>
                  <button className="btn btn-ghost btn-sm" onClick={copiar}><Copy size={15} /> Copiar la lista</button>
                  <button className="btn btn-ghost btn-sm" disabled={ocupado} onClick={yaPedido}><Check size={15} /> Ya están pedidos</button>
                </div>
              )}
            </section>
          )}

          {q && !lista.length && <div className="enc-vacio"><span>Nada con «{q}»</span></div>}

          <EncSeccion info={infoDeben} todo={!!q}>
            {lim => deben.slice(0, lim).map(e => {
              const ls = sinCobrar(e);
              return <EncFila key={e.id} titulo={e.client_name} detalle={resumen(ls)} onAbrir={() => setFicha(e)} tono="pend"
                estado={`Se las llevó ${cuando(ultimaVez(e))}${dinero(ls)}`}
                accion={<button className="btn btn-ghost btn-sm" disabled={ocupado}
                  onClick={() => ponerEstado(e, ls.map(l => l.id), { cobrado: true }, `${e.client_name}: pagado`)}>Ya pagó</button>} />;
            })}
          </EncSeccion>

          <EncSeccion info={infoLlevar} todo={!!q} vacio="No queda nadie por venir">
            {lim => llevar.slice(0, lim).map(e => {
              const ls = porLlevar(e);
              return <EncFila key={e.id} titulo={e.client_name} detalle={resumen(ls)} onAbrir={() => setFicha(e)}
                estado={`${ls.length < e.lineas.length ? 'Le quedan ' : ''}${sacos(suma(ls))}${dinero(ls)}`}
                accion={<button className="btn btn-ghost btn-sm" onClick={() => setLleva(e)}>Se las lleva</button>} />;
            })}
          </EncSeccion>

          <EncHechos titulo="Llevadas y pagadas" items={hechos} abierto={!!q} fila={e => (
            <EncFila key={e.id} titulo={e.client_name} detalle={resumen(e.lineas)} onAbrir={() => setFicha(e)}
              estado={`Se las llevó ${cuando(ultimaVez(e))}${dinero(e.lineas)}`} />
          )} />
        </div>
        </>
      )}

      {ficha && (
        <FichaPatatas key={ficha === 'nuevo' ? 'nuevo' : ficha.id} encargo={ficha === 'nuevo' ? null : ficha} encargos={d.campana === d.actual ? encargos : []}
          conocidos={conocidos} precios={precios} usadas={totales.map(t => t.nombre)} onAbrir={setFicha}
          onCerrar={() => setFicha(null)} onBorrar={borrar}
          onDeshacer={e => { setFicha(null); ponerEstado(e, e.lineas.filter(l => l.llevado_at).map(l => l.id), { llevado: false, cobrado: false }, `${e.client_name}: vuelve a «Por llevar»`); }}
          onGuardado={t => { setFicha(null); if (d.campana !== d.actual && ficha === 'nuevo') setCampana(undefined); else cargar(); show(t); }} />
      )}
      {lleva && (
        <SeLasLleva encargo={lleva} precios={precios} ocupado={ocupado} onCerrar={() => setLleva(null)}
          onOk={async (ids, cobrado) => {
            if (await ponerEstado(lleva, ids, { llevado: true, cobrado }, `${lleva.client_name} se las llevó${cobrado ? ' y pagó' : ' sin pagar'}`)) setLleva(null);
          }} />
      )}
      {verPrecios && (
        <PreciosModal campana={d.campana} nombres={ordenar([...VARIEDADES.map(([v]) => v), ...totales.map(t => t.nombre)])} precios={precios} ocupado={ocupado}
          onCerrar={() => setVerPrecios(false)}
          onOk={async v => { if (await hacer(() => ponerVariedades(d.campana, v), 'Precios guardados')) setVerPrecios(false); }} />
      )}
      {variedad && (
        <VariedadModal nombre={variedad} precio={precios.get(variedad) ?? null} total={totales.find(t => t.nombre === variedad)!}
          onCerrar={() => setVariedad(null)}
          onOk={async v => { if (await hacer(() => ponerVariedades(d.campana, [{ nombre: variedad, ...v }]), `${variedad}: guardado`)) setVariedad(null); }} />
      )}
    </div>
  );
}

/** Apuntar o cambiar. Al cambiar, las cantidades son lo que le queda por llevar. */
function FichaPatatas({ encargo, encargos, conocidos, precios, usadas, onAbrir, onCerrar, onGuardado, onBorrar, onDeshacer }: {
  encargo: PatataEncargo | null; encargos: PatataEncargo[]; conocidos: Map<string, string>; precios: Map<string, number>; usadas: string[];
  onAbrir: (e: PatataEncargo) => void; onCerrar: () => void; onGuardado: (texto: string) => void;
  onBorrar: (e: PatataEncargo) => void; onDeshacer: (e: PatataEncargo) => void;
}) {
  const inicial = useMemo(() => Object.fromEntries((encargo ? porLlevar(encargo) : []).map(l => [l.variedad, cant(l.sacos)])), [encargo]);
  const [cliente, setCliente] = useState(encargo?.client_name ?? '');
  const [telefono, setTelefono] = useState(encargo?.client_phone ?? '');
  const [notas, setNotas] = useState(encargo?.notes ?? '');
  const [n, setN] = useState<Record<string, string>>(inicial);
  const [extra, setExtra] = useState<string[]>([]);
  const [otra, setOtra] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const nombres = ordenar([...VARIEDADES.map(([v]) => v), ...usadas, ...Object.keys(inicial), ...extra]);
  const num = (v: string) => { const x = Number((n[v] || '').trim().replace(',', '.')); return Number.isFinite(x) ? x : NaN; };
  const mas = (v: string, paso: number) => setN(x => {
    const a = Number((x[v] || '0').replace(',', '.')) || 0;
    const b = Math.max(0, a + paso);
    return { ...x, [v]: b ? cant(b) : '' };
  });
  const lineas = nombres.map(variedad => ({ variedad, sacos: num(variedad) })).filter(l => l.sacos > 0);
  const total = importe(lineas, precios);
  const llevadas = encargo?.lineas.filter(l => l.llevado_at) ?? [];
  const yaTiene = !encargo && cliente.trim() ? encargos.find(e => normaliza(e.client_name) === normaliza(cliente)) : undefined;
  const escrito = encargo
    ? cliente !== encargo.client_name || telefono !== (encargo.client_phone ?? '') || notas !== (encargo.notes ?? '') || JSON.stringify(n) !== JSON.stringify(inicial)
    : !!(cliente.trim() || telefono.trim() || notas.trim() || lineas.length);

  const anadirOtra = (v: string) => {
    const t = v.trim().replace(/\s+/g, ' ');
    if (!t) return;
    const igual = nombres.find(x => normaliza(x) === normaliza(t));
    const nombre = igual ?? t.charAt(0).toUpperCase() + t.slice(1);
    if (!igual) setExtra(x => [...x, nombre]);
    if (!num(nombre)) mas(nombre, 1);
    setOtra(null);
  };

  const guardar = async () => {
    if (!cliente.trim()) { setError('Falta el cliente'); return; }
    const mal = nombres.find(v => (n[v] || '').trim() && !(num(v) >= 0));
    if (mal) { setError(`${mal}: pon solo el número de sacos`); return; }
    if (!lineas.length && !llevadas.length) { setError('Falta poner cuántos sacos quiere'); return; }
    setGuardando(true); setError('');
    const datos = { client_name: cliente.trim(), client_phone: telefono.trim() || undefined, notes: notas.trim() || undefined, lineas };
    try {
      if (encargo) await cambiarPatatas(encargo.id, datos); else await crearPatatas(datos);
      onGuardado(encargo ? `${cliente.trim()}: guardado` : `Apuntado: ${cliente.trim()}, ${sacos(suma(lineas))}`);
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar. Comprueba la conexión.'));
    } finally { setGuardando(false); }
  };

  return (
    <EncModal titulo={encargo ? 'Patatas de siembra' : 'Apuntar patatas'} escrito={escrito} error={error} guardando={guardando}
      boton={encargo ? 'Guardar' : 'Apuntar'} onCerrar={onCerrar} onGuardar={guardar}>
      <EncBloque n={1} titulo="Cliente">
        <CampoCliente cliente={cliente} telefono={telefono} setCliente={setCliente} setTelefono={setTelefono} conocidos={conocidos} />
        {encargo?.client_phone && <a className="pat-llamar" href={`tel:${encargo.client_phone}`}><Phone size={15} /> Llamar</a>}
        {yaTiene && (
          <div className="pat-ya">
            <span><b>{yaTiene.client_name}</b> ya tiene apuntado: {resumen(yaTiene.lineas)}</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onAbrir(yaTiene)}>Abrir el suyo</button>
          </div>
        )}
      </EncBloque>
      <EncBloque n={2} titulo={llevadas.length ? 'Le quedan por llevar' : 'Cuántos sacos de 25 kg'} nota={total != null ? euros(total) : lineas.length ? sacos(suma(lineas)) : undefined}>
        {llevadas.length > 0 && (
          <div className="pat-ya bien">
            <span>Ya se llevó: {resumen(llevadas)}{llevadas.some(l => !l.cobrado) ? ' (sin pagar)' : ''}</span>
            <button type="button" className="enc-link" onClick={() => onDeshacer(encargo!)}>No, aún no se las llevó</button>
          </div>
        )}
        <div className="pat-vars">
          {nombres.map(v => (
            <div key={v} className={`pat-var${num(v) > 0 ? ' si' : ''}`}>
              <span className="pat-var-t"><b>{v}</b><small>{VARIEDADES.find(([x]) => x === v)?.[1]}</small></span>
              <button type="button" onClick={() => mas(v, -1)} disabled={!(num(v) > 0)} aria-label={`Quitar un saco de ${v}`}><Minus size={18} /></button>
              <input inputMode="numeric" maxLength={3} value={n[v] || ''} placeholder="0" aria-label={`Sacos de ${v}`} autoComplete="off"
                onFocus={e => e.target.select()} onChange={e => setN(x => ({ ...x, [v]: e.target.value.trim().replace(/\D.*$/, '') }))} />
              <button type="button" onClick={() => mas(v, 1)} aria-label={`Añadir un saco de ${v}`}><Plus size={18} /></button>
            </div>
          ))}
        </div>
        {otra === null ? (
          <button type="button" className="enc-link enc-nota-btn" onClick={() => setOtra('')}><Plus size={15} /> Otra variedad</button>
        ) : (
          <div className="pat-otra">
            <div className="enc-chips">{OTRAS.filter(o => !nombres.includes(o)).map(o => <button type="button" key={o} className="enc-chip" onClick={() => anadirOtra(o)}>{o}</button>)}</div>
            <div className="pat-otra-in">
              <input className="form-input" value={otra} autoFocus placeholder="Nombre de la variedad" aria-label="Nombre de la variedad" onChange={e => setOtra(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); anadirOtra(otra); } }} />
              <button type="button" className="btn btn-ghost" onClick={() => anadirOtra(otra)}>Añadir</button>
            </div>
          </div>
        )}
        <EncNota id="pat-notas" valor={notas} onChange={setNotas} placeholder="Si deja algo a cuenta, si hay que llevárselas…" />
      </EncBloque>
      {encargo && <button type="button" className="enc-link pat-borrar" onClick={() => onBorrar(encargo)}><Trash2 size={15} /> Borrar el encargo</button>}
    </EncModal>
  );
}

/** Viene a por ellas: qué se lleva (todo, si no se quita nada) y si paga. */
function SeLasLleva({ encargo, precios, ocupado, onCerrar, onOk }: {
  encargo: PatataEncargo; precios: Map<string, number>; ocupado: boolean; onCerrar: () => void; onOk: (ids: number[], cobrado: boolean) => void;
}) {
  const ls = porLlevar(encargo);
  const [no, setNo] = useState<number[]>([]);
  const van = ls.filter(l => !no.includes(l.id));
  const total = importe(van, precios);
  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Se las lleva">
        <div className="modal-header">
          <span style={{ fontWeight: 700, fontSize: 17 }}>{encargo.client_name} se lleva</span>
          <button className="modal-close" onClick={onCerrar} aria-label="Cerrar"><X size={18} /></button>
        </div>
        <div className="pat-lleva">
          {ls.map(l => (
            <label key={l.id} className="pat-lleva-l">
              <input type="checkbox" checked={!no.includes(l.id)} onChange={() => setNo(x => (x.includes(l.id) ? x.filter(i => i !== l.id) : [...x, l.id]))} />
              <b>{l.variedad}</b><span>{sacos(l.sacos)}</span>
              <span className="pat-lleva-e">{euros(importe([l], precios))}</span>
            </label>
          ))}
          {encargo.notes && <p className="pat-nota">{encargo.notes}</p>}
          {ls.length > 1 && <small>Si hoy no se lleva alguna, quítale la marca y queda pendiente.</small>}
          {total != null && <div className="pat-total"><span>Total</span><b>{euros(total)}</b></div>}
          <button className="btn btn-primary btn-lg" disabled={ocupado || !van.length} onClick={() => onOk(van.map(l => l.id), true)}>Se las lleva y paga</button>
          <button className="btn btn-ghost" disabled={ocupado || !van.length} onClick={() => onOk(van.map(l => l.id), false)}>Se las lleva, queda sin pagar</button>
        </div>
      </div>
    </div>
  );
}

/** Todos los precios de la campaña de una vez. Solo se guardan los que cambian. */
function PreciosModal({ campana, nombres, precios, ocupado, onCerrar, onOk }: {
  campana: number; nombres: string[]; precios: Map<string, number>; ocupado: boolean; onCerrar: () => void; onOk: (v: { nombre: string; precio: number | null }[]) => void;
}) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(nombres.map(n => [n, precios.has(n) ? String(precios.get(n)).replace('.', ',') : ''])));
  const [error, setError] = useState('');
  const guardar = () => {
    const cambios: { nombre: string; precio: number | null }[] = [];
    for (const n of nombres) {
      const im = leerImporte(v[n]);
      if (!im.ok) { setError(`${n}: ${im.error}`); return; }
      if (im.n !== (precios.get(n) ?? null)) cambios.push({ nombre: n, precio: im.n });
    }
    if (cambios.length) onOk(cambios); else onCerrar();
  };
  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={x => x.stopPropagation()} role="dialog" aria-modal="true" aria-label="Precios del saco">
        <div className="modal-header">
          <span style={{ fontWeight: 700, fontSize: 17 }}>Precios del saco · {campana}</span>
          <button className="modal-close" onClick={onCerrar} aria-label="Cerrar"><X size={18} /></button>
        </div>
        <form className="pat-lleva" onSubmit={x => { x.preventDefault(); guardar(); }}>
          <small>Saco de 25 kg, con IVA. La que no sepas, déjala en blanco.</small>
          {error && <div className="doc-aviso error" role="alert">{error}</div>}
          <div className="pat-precios">
            {nombres.map(n => (
              <label key={n}><b>{n}</b>
                <input className="form-input" inputMode="decimal" autoComplete="off" placeholder="–" value={v[n]} onChange={x => setV(y => ({ ...y, [n]: x.target.value }))} /><span>€</span>
              </label>
            ))}
          </div>
          <button type="submit" className="btn btn-primary" disabled={ocupado}>Guardar</button>
        </form>
      </div>
    </div>
  );
}

/** Sacos pedidos al proveedor y precio de una variedad. */
function VariedadModal({ nombre, precio, total, onCerrar, onOk }: {
  nombre: string; precio: number | null; total: { encargados: number; pedidos: number }; onCerrar: () => void; onOk: (v: { pedidos: number; precio: number | null }) => void;
}) {
  const [p, setP] = useState(total.pedidos ? cant(total.pedidos) : '');
  const [e, setE] = useState(precio != null ? String(precio).replace('.', ',') : '');
  const [error, setError] = useState('');
  const guardar = () => {
    const ped = Number((p.trim() || '0').replace(',', '.'));
    if (!(ped >= 0)) { setError('Pon solo el número de sacos pedidos'); return; }
    const im = leerImporte(e);
    if (!im.ok) { setError(im.error); return; }
    onOk({ pedidos: ped, precio: im.n });
  };
  return (
    <div className="modal-overlay" onClick={onCerrar}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={x => x.stopPropagation()} role="dialog" aria-modal="true" aria-label={nombre}>
        <div className="modal-header">
          <span style={{ fontWeight: 700, fontSize: 17 }}>{nombre}</span>
          <button className="modal-close" onClick={onCerrar} aria-label="Cerrar"><X size={18} /></button>
        </div>
        <form className="pat-lleva" onSubmit={x => { x.preventDefault(); guardar(); }}>
          {error && <div className="doc-aviso error" role="alert">{error}</div>}
          <div>
            <label className="form-label" htmlFor="pat-precio">Precio del saco de 25 kg, con IVA</label>
            <input id="pat-precio" className="form-input" inputMode="decimal" value={e} placeholder="€" autoFocus autoComplete="off" onChange={x => setE(x.target.value)} />
          </div>
          <div>
            <label className="form-label" htmlFor="pat-ped">Sacos pedidos al proveedor <small>(encargados: {cant(total.encargados)})</small></label>
            <input id="pat-ped" className="form-input" inputMode="numeric" maxLength={4} value={p} placeholder="0" autoComplete="off" onChange={x => setP(x.target.value.trim().replace(/\D.*$/, ''))} />
          </div>
          <button type="submit" className="btn btn-primary">Guardar</button>
        </form>
      </div>
    </div>
  );
}
