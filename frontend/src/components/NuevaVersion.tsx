import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { cola } from '../lib/offline';
import { colaCargas } from '../lib/offlineCargas';
import { accesoEstado } from '../api/client';
import { getToken } from '../auth';
import { guardarLanzamiento, version27 } from '../lib/version27';

/** El archivo principal de la app que está cargado ahora (cambia de nombre con cada versión). */
const actual = () => (document.querySelector('script[type="module"][src*="/assets/"]') as HTMLScriptElement | null)?.getAttribute('src') || '';

/** ¿Hay una versión más nueva que la que está cargada? `null` si no se puede saber (sin red). */
export async function hayNueva(): Promise<boolean | null> {
  const mia = actual();
  if (!mia) return false;
  try {
    const r = await fetch('/', { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } });
    if (!r.ok) return null;
    const html = await r.text();
    const nueva = html.match(/<script[^>]+type="module"[^>]+src="([^"]*\/assets\/[^"]+)"/)?.[1]
      || html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1];
    return !!nueva && nueva !== mia;
  } catch { return null; }
}

/** Pantallas de inicio de cada uno (Inicio, el reparto de Melchor, la portada de la tableta). */
const INICIOS = ['/', '/reparto', '/mostrador'];
const QUIETO = 2 * 60000;

let ultimoToque = Date.now();
if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    window.addEventListener(ev, () => { ultimoToque = Date.now(); }, { passive: true, capture: true });
  }
}

/** Solo en la pantalla de inicio, sin tocar nada hace un rato, sin ventanas abiertas, sin escribir y sin nada por enviar. */
function sePuedeRecargar() {
  if (!INICIOS.includes(window.location.pathname) || window.location.search) return false;
  if (!['', '#hoy', '#tableta'].includes(window.location.hash)) return false; // versión 2027: todas sus pantallas están en «/»
  if (Date.now() - ultimoToque < QUIETO) return false;
  if (document.fullscreenElement) return false; // la tableta a pantalla completa: recargar la sacaría
  if (document.querySelector('.modal-overlay, .upload-overlay, [role="dialog"], .tuto')) return false;
  const a = document.activeElement;
  // El buscador de Inicio tiene siempre el cursor puesto en el ordenador: vacío no cuenta como estar escribiendo
  if (a && (a.tagName === 'SELECT' || ((a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && (a as HTMLInputElement).value))) return false;
  return cola().length === 0 && colaCargas().length === 0;
}

/**
 * Los ordenadores de la tienda tienen la app abierta todo el día: si se publica algo nuevo,
 * no lo verían hasta recargar. Cada pocos minutos (y al volver a la pestaña) se mira si hay
 * versión nueva y, si la hay, sale una barra para actualizar. Recarga sola si la app está en Inicio sin nada a medias.
 * Lo mismo el día que le toca la versión 2027 (o si Andrés se la da o se la quita): también con la app abierta de la víspera.
 */
export function NuevaVersion() {
  const [hay, setHay] = useState(false);
  const conLa27 = useRef(version27.puesta());
  useEffect(() => {
    if (import.meta.env.DEV) return;
    if (!actual()) return;
    let parar = false;
    const mirar = async () => {
      if (parar || document.visibilityState !== 'visible' || !navigator.onLine) return;
      const cambia = () => { if (sePuedeRecargar()) window.location.reload(); else setHay(true); };
      if (getToken()) await accesoEstado().then(({ data }) => { if (data.rol) guardarLanzamiento(data.v27); }).catch(() => { /* a la próxima */ });
      if (version27.puesta() !== conLa27.current) return cambia();
      if (await hayNueva() && !parar) cambia();
    };
    const t = setInterval(mirar, 5 * 60000);
    const alVolver = () => { if (document.visibilityState === 'visible') mirar(); };
    document.addEventListener('visibilitychange', alVolver);
    const primera = setTimeout(mirar, 20000);
    return () => { parar = true; clearInterval(t); clearTimeout(primera); document.removeEventListener('visibilitychange', alVolver); };
  }, []);
  // Con la barra puesta, se recarga en cuanto se vuelve a Inicio y se deja quieta la app
  useEffect(() => {
    if (!hay) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible' && sePuedeRecargar()) window.location.reload(); }, 30000);
    return () => clearInterval(t);
  }, [hay]);
  if (!hay) return null;
  return (
    <div className="nueva-version" role="status">
      <RefreshCw size={18} />
      <span><b>Hay una versión nueva de la app</b><small>Actualiza para ver lo último. No se pierde nada.</small></span>
      <button className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>Actualizar</button>
    </div>
  );
}
