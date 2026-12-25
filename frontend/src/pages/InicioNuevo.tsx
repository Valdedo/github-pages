/** Inicio nuevo «En pruebas» (dic. 2026, dirección A · Tablón). Ver `lib/inicioNuevo.ts`. Estilos `inicio-nuevo.css` (`ih-*`). */
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarClock, ChevronRight, Clock, FolderInput, Mail, ReceiptEuro, Search, ShoppingCart, Truck, Upload, Wrench } from 'lucide-react';
import {
  getHoy, getFirmasAvisos, getCorreo, getVencimientos, getTurnosHoy, uploadFirmas, describeApiError,
  type CorreoResumen, type Cuadrante, type FirmasAvisos, type HoyResumen, type TurnoDia, type VencResumen,
} from '../api/client';
import { ConnectionError } from '../components/ConnectionError';
import { AvisosCard } from '../components/AvisosCard';
import { MenuCuenta } from '../components/MenuCuenta';
import { Ilustracion } from '../components/Pegatinas';
import { Logo } from '../components/Logo';
import { getYo, sesionPersonal, veVencimientos } from '../auth';
import { euros } from '../lib/texto';
import { cambiarInicio, puedeCambiarInicio } from '../lib/inicioNuevo';
import './inicio-nuevo.css';

const VISIBLES = 6;
const GMAIL = 'https://mail.google.com/mail/?authuser=casafonsomc@gmail.com';

interface Fila { id: string; dibujo: ReactNode; titulo: string; detalle: string; to: string; boton: string; urge?: boolean; fuera?: boolean }

const hoyTexto = () => {
  const t = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const lista = (xs: string[], n: number) => (xs.length ? `${xs.slice(0, 2).join(', ')}${n > 2 ? '…' : ''}` : '');
const horas = (t?: TurnoDia) => (!t ? '' : t.clase === 'trabajo' ? t.horario.replace(' · ', ' y ')
  : t.clase === 'festivo' ? 'Festivo' : t.clase === 'vacaciones' ? 'Vacaciones' : 'Libra');
const icono = (el: ReactNode, tono = '') => <span className={`ih-ico ${tono}`}>{el}</span>;
const peg = (dibujo: Parameters<typeof Ilustracion>[0]['dibujo']) => <span className="ih-peg"><Ilustracion dibujo={dibujo} tam={62} /></span>;

/** Las cosas por hacer, lo que más corre arriba. Cada una dice qué hacer, de quién es y lleva directa a su sitio. */
function filas(h: HoyResumen, av: FirmasAvisos | null, correo: CorreoResumen | null, venc: VencResumen | null): Fila[] {
  const out: Fila[] = [];
  const { avisar_pedidos: ap, avisar_reparaciones: ar, retrasados: rt, por_pedir: pp, por_llevar: pl, cargas: cg, compras: co, sin_carpeta: sc } = h;
  if (ap.n) out.push({
    id: 'avisar-p', dibujo: peg('cajaOk'), boton: 'Avisar', to: ap.id ? `/pedidos/${ap.id}` : '/pedidos',
    titulo: ap.n === 1 ? 'Avisar: ha llegado un pedido' : `Avisar de ${ap.n} pedidos que han llegado`,
    detalle: ap.n === 1 ? [ap.quien[0], ap.que].filter(Boolean).join(' · ') : lista(ap.quien, ap.n),
  });
  if (ar.n) out.push({
    id: 'avisar-r', dibujo: peg('llave'), boton: 'Avisar', to: ar.id ? `/reparaciones/${ar.id}` : '/reparaciones',
    titulo: ar.n === 1 ? 'Avisar: hay una reparación lista' : `Avisar de ${ar.n} reparaciones listas`,
    detalle: ar.n === 1 ? [ar.quien[0], ar.que].filter(Boolean).join(' · ') : lista(ar.quien, ar.n),
  });
  if (cg.n) out.push({
    id: 'cargas', dibujo: icono(<Truck size={22} />), boton: 'Ver', to: cg.id ? `/cargas/${cg.id}` : '/cargas',
    titulo: cg.por_cargar === 0 ? (cg.n === 1 ? 'Entregar una carga' : `Entregar ${cg.n} cargas`)
      : cg.por_cargar === 1 ? 'Preparar una carga' : `Preparar ${cg.por_cargar} cargas`,
    detalle: [cg.por_cargar && cg.n > cg.por_cargar ? `y ${cg.n - cg.por_cargar} ya cargada${cg.n - cg.por_cargar !== 1 ? 's' : ''}` : '', lista(cg.quien, cg.quien.length)].filter(Boolean).join(' · '),
  });
  if (rt.n) out.push({
    id: 'retrasados', urge: true, dibujo: icono(<Clock size={22} />, 'rojo'), boton: 'Ver', to: rt.id ? `/pedidos/${rt.id}` : '/pedidos',
    titulo: rt.n === 1 ? 'Un pedido va con retraso' : `${rt.n} pedidos van con retraso`,
    detalle: [rt.quien.length ? `Llamar a ${lista(rt.quien, rt.quien.length)}` : 'Llamar al proveedor', `${rt.n > 1 ? 'el que más, ' : ''}${rt.dias} día${rt.dias !== 1 ? 's' : ''}`].join(' · '),
  });
  if (pp.n) out.push({
    id: 'pedir', dibujo: icono(<ShoppingCart size={22} />), boton: 'Pedir', to: pp.id ? `/pedidos/${pp.id}` : '/pedidos',
    titulo: pp.n === 1 ? 'Pedir un encargo al proveedor' : `Pedir ${pp.n} encargos al proveedor`, detalle: lista(pp.quien, pp.quien.length) || 'Sin proveedor puesto',
  });
  if (pl.n) out.push({
    id: 'llevar', dibujo: icono(<Wrench size={22} />), boton: 'Ver', to: pl.id ? `/reparaciones/${pl.id}` : '/reparaciones',
    titulo: pl.n === 1 ? 'Llevar una máquina al taller' : `Llevar ${pl.n} máquinas al taller`, detalle: lista(pl.quien, pl.n),
  });
  const viejos = av?.sin_firmar.length ?? 0;
  if (h.por_firmar) {
    const dias = Math.max(0, ...(av?.sin_firmar ?? []).map(x => x.dias));
    out.push({
      id: 'firmar', dibujo: peg('albaranBoli'), boton: 'Firmar', to: '/firmas?vista=firmar',
      titulo: h.por_firmar === 1 ? 'Firmar un albarán' : `Firmar ${h.por_firmar} albaranes`,
      detalle: viejos ? `${viejos === h.por_firmar && viejos > 1 ? 'Todos llevan' : viejos === 1 ? 'Uno lleva' : `${viejos} llevan`} 2 días o más${dias > 2 ? ` · el más antiguo, ${dias} días` : ''}` : 'Todos de ayer o de hoy',
    });
  }
  if (co.n) out.push({
    id: 'compras', dibujo: peg('cajaVacia'), boton: 'Colocar', to: co.id ? `/documento/${co.id}` : '/albaranes',
    titulo: co.n === 1 ? 'Colocar un albarán de compra' : `Colocar ${co.n} albaranes de compra`,
    detalle: [co.con_error ? `${co.con_error} no se pudo leer` : '', lista(co.quien, co.n)].filter(Boolean).join(' · '),
  });
  if (sc.n) out.push({
    id: 'carpeta', dibujo: icono(<FolderInput size={22} />, 'ambar'), boton: 'Elegir', to: sc.id ? `/documento/${sc.id}` : '/albaranes',
    titulo: sc.n === 1 ? 'Elegir la carpeta de un proveedor nuevo' : `Elegir carpeta para ${sc.n} albaranes`, detalle: lista(sc.quien, sc.n) || 'Están guardados en Drive, sin clasificar',
  });
  const cartas = correo?.configurado ? [...correo.sin_leer, ...correo.sin_contestar] : [];
  if (cartas.length) out.push({
    id: 'correo', dibujo: icono(<Mail size={22} />), boton: 'Abrir', fuera: true, to: (cartas.length === 1 && cartas[0].enlace) || GMAIL,
    titulo: cartas.length === 1 ? 'Mirar un correo' : `Mirar ${cartas.length} correos`,
    detalle: cartas.length === 1 ? `${cartas[0].de} · ${cartas[0].resumen || cartas[0].asunto}` : [correo!.sin_leer.length && `${correo!.sin_leer.length} sin leer`, correo!.sin_contestar.length && `${correo!.sin_contestar.length} por contestar`].filter(Boolean).join(' · '),
  });
  const deHoy = venc?.conectado ? venc.dias[0] : null;
  if (deHoy?.facturas.length) out.push({
    id: 'venc', dibujo: icono(<CalendarClock size={22} />), boton: 'Ver', to: '/vencimientos',
    titulo: deHoy.facturas.length === 1 ? 'Hoy vence una factura' : `Hoy vencen ${deHoy.facturas.length} facturas`, detalle: euros(deHoy.total),
  });
  const fact = (av?.sin_facturar ?? []).reduce((t, g) => ({ n: t.n + g.albaranes, e: t.e + g.importe }), { n: 0, e: 0 });
  if (fact.n) {
    const tarde = new Date().getDate() > 10;
    out.push({
      id: 'facturar', urge: tarde, dibujo: icono(<ReceiptEuro size={22} />, tarde ? 'rojo' : 'ambar'), boton: 'Facturar', to: '/firmas?vista=facturar',
      titulo: `Facturar ${fact.n} ${fact.n !== 1 ? 'albaranes' : 'albarán'} de otros meses`,
      detalle: [`${av!.sin_facturar.length} cliente${av!.sin_facturar.length !== 1 ? 's' : ''}`, fact.e > 0 ? euros(fact.e) : ''].filter(Boolean).join(' · '),
    });
  }
  return [...out.filter(f => f.urge), ...out.filter(f => !f.urge)];
}

function Renglon({ f }: { f: Fila }) {
  const dentro = (
    <>
      {f.dibujo}
      <span className="ih-txt"><b>{f.titulo}</b>{f.detalle && <small>{f.detalle}</small>}</span>
      <span className="ih-boton">{f.boton}</span>
      <ChevronRight size={20} className="ih-flecha" />
    </>
  );
  const cls = `ih-fila${f.urge ? ' urge' : ''}`;
  return <li>{f.fuera ? <a href={f.to} target="_blank" rel="noreferrer" className={cls}>{dentro}</a> : <Link to={f.to} className={cls}>{dentro}</Link>}</li>;
}

export function InicioNuevo() {
  const navigate = useNavigate();
  const pdf = useRef<HTMLInputElement>(null);
  const [h, setH] = useState<HoyResumen | null>(null);
  const [av, setAv] = useState<FirmasAvisos | null>(null);
  const [correo, setCorreo] = useState<CorreoResumen | null>(null);
  const [venc, setVenc] = useState<VencResumen | null>(null);
  const [turnos, setTurnos] = useState<Cuadrante | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [todas, setTodas] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [busca, setBusca] = useState('');

  const cargar = useCallback(() => {
    setError(null);
    getHoy().then(r => setH(r.data)).catch(e => setError(describeApiError(e)));
    getFirmasAvisos().then(r => setAv(r.data)).catch(() => { /* sale sin los días */ });
    getCorreo().then(r => setCorreo(r.data)).catch(() => { /* sin correo: no se enseña */ });
    getTurnosHoy().then(r => setTurnos(r.data)).catch(() => { /* sin turnos: no se enseña */ });
    if (veVencimientos()) getVencimientos().then(r => setVenc(r.data)).catch(() => { /* no se enseña */ });
  }, []);
  useEffect(() => {
    cargar();
    const siSeVe = () => { if (!document.hidden) cargar(); };
    const t = setInterval(siSeVe, 60000);
    document.addEventListener('visibilitychange', siSeVe);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', siSeVe); };
  }, [cargar]);

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    navigate(busca.trim() ? `/tarifas?q=${encodeURIComponent(busca.trim())}` : '/tarifas');
  };
  const onFiles = async (fl: FileList | null) => {
    const files = Array.from(fl || []).filter(f => f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf');
    const aviso = (txt: string) => window.dispatchEvent(new CustomEvent('cf-cola-aviso', { detail: txt }));
    if (!files.length) { if (fl?.length) aviso('Solo se pueden subir archivos PDF'); return; }
    setSubiendo(true);
    try {
      const { data, rechazados } = await uploadFirmas(files);
      if (rechazados.length) aviso(`No se pudo subir: ${rechazados.map(r => r.nombre).join(', ')}`);
      const pend = data.filter(d => d.status === 'pendiente');
      navigate(pend.length === 1 && data.length === 1 ? `/firmas/${pend[0].id}` : pend.length ? '/firmas?vista=firmar' : '/firmas?vista=todos');
    } catch (err) { aviso(`No se pudieron subir: ${describeApiError(err)}`); setSubiendo(false); }
  };

  const cosas = h ? filas(h, av, correo, venc) : [];
  const visibles = todas ? cosas : cosas.slice(0, VISIBLES);
  const quedan = cosas.length - visibles.length;
  const yo = sesionPersonal() ? turnos?.empleados.find(e => e.id === getYo()) : undefined;
  const titulo = !h ? 'Hoy en la tienda' : cosas.length === 0 ? 'Todo al día' : cosas.length === 1 ? 'Hoy hay una cosa pendiente' : `Hoy hay ${cosas.length} cosas pendientes`;

  return (
    <div className="page ih">
      <div className="ih-marca"><Logo size={30} /><MenuCuenta className="ih-cuenta" /></div>
      {error && !h && <ConnectionError message={error} onRetry={cargar} />}

      <header className="ih-cab">
        <div>
          <p>{hoyTexto()}{yo?.dias[0] && <span className="ih-turno">{yo.dias[0].clase === 'trabajo' ? `Tu turno: ${horas(yo.dias[0])}` : `${horas(yo.dias[0])}: hoy no trabajas`}</span>}</p>
          <h1>{titulo}</h1>
        </div>
        <form className="ih-buscar" onSubmit={buscar} role="search">
          <Search size={20} aria-hidden="true" />
          <input type="text" enterKeyHint="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar un precio" aria-label="Buscar un precio en las tarifas" />
          <button type="submit" className="btn btn-primary btn-sm" aria-label="Buscar"><span>Buscar</span><ArrowRight size={19} aria-hidden="true" /></button>
        </form>
      </header>

      <div className="ih-cols">
        <section className="ih-lista" aria-label="Para hacer hoy">
          {!h && !error ? <div className="ih-esperando" aria-hidden="true">{[0, 1, 2, 3].map(i => <span key={i} className="skeleton" />)}</div>
            : cosas.length === 0 && h ? (
              <div className="ih-nada"><Ilustracion dibujo="albaranOk" tam={92} /><b>No queda nada pendiente</b><span>Lo que se apunte o llegue saldrá aquí.</span></div>
            ) : (
              <>
                <ul>{visibles.map(f => <Renglon key={f.id} f={f} />)}</ul>
                {(quedan > 0 || todas) && cosas.length > VISIBLES && (
                  <button className="ih-mas" onClick={() => setTodas(v => !v)}>{todas ? 'Ver menos' : `Ver ${quedan} más`}</button>
                )}
              </>
            )}
        </section>

        <aside className="ih-lado">
          <section className="ih-apuntar" aria-label="Apuntar algo nuevo">
            <button onClick={() => { if (pdf.current) { pdf.current.value = ''; pdf.current.click(); } }} disabled={subiendo}>
              <span className="ih-ico"><Upload size={22} /></span><span>{subiendo ? 'Subiendo…' : <>Albarán <i>para firmar</i></>}</span>
            </button>
            <Link to="/pedidos?new=1">{peg('cajaMas')}<span>Nuevo pedido</span></Link>
            <Link to="/reparaciones?new=1">{peg('llaveSola')}<span>Nueva reparación</span></Link>
            <input ref={pdf} type="file" accept="application/pdf" multiple hidden onChange={e => onFiles(e.target.files)} />
          </section>
          {!!turnos?.empleados.length && (
            <Link to="/turnos" className="ih-equipo" aria-label="Quién está hoy. Ver turnos">
              <h2>Hoy en la tienda <ChevronRight size={18} /></h2>
              {turnos.empleados.map(e => (
                <span key={e.id} className={e.dias[0]?.clase === 'trabajo' ? '' : 'libre'}><b>{e.nombre}</b><small>{horas(e.dias[0])}</small></span>
              ))}
            </Link>
          )}
          <AvisosCard />
        </aside>
      </div>

      {puedeCambiarInicio() && (
        <p className="ih-prueba">Inicio nuevo, en pruebas: solo lo ves tú. <button onClick={() => cambiarInicio(false)}>Volver al de siempre</button></p>
      )}
    </div>
  );
}
