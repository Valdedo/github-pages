import { esEncargado, getRol } from '../auth';

/**
 * Versión 2027 de la app entera. Todo el código está en `v27/` y usa los mismos datos que la de siempre.
 * Andrés la tiene desde el 25/12/2026; los demás, **solos, desde el 2 de enero de 2027** (Andrés, 30/12/2026).
 * - El día lo da el servidor (`DESDE` en `api/version27.py`) y va con la sesión (`/api/acceso/estado`): se guarda en el aparato, así
 *   el cambio llega aunque ese día no haya cobertura. Si aún no lo ha dicho, vale `LANZA`.
 * - Andrés puede adelantársela o quitársela a cada uno desde Más → «Quién la tiene» (`modo`: «ya» o «no»), sin publicar nada.
 * - Por aparato: Más → «Volver a la versión de siempre» (Andrés y la tienda) y, en la de siempre, el círculo → la 2027 (`cfVersion27`).
 * El guion de `index.html` hace la misma cuenta para poner el fondo antes de cargar: si cambia aquí, cambiarlo allí.
 */
export const LANZA = '2027-01-02';
export interface Lanzamiento { desde: string; modo: 'ya' | 'no' | null }
const CLAVE = 'cfVersion27', DIA = 'cfV27';
const laDeSiempre = (): boolean => { try { return localStorage.getItem(CLAVE) === 'siempre'; } catch { return false; } };
const dia = (): Lanzamiento => { try { return { desde: LANZA, modo: null, ...JSON.parse(localStorage.getItem(DIA) || '{}') }; } catch { return { desde: LANZA, modo: null }; } };
export const guardarLanzamiento = (v?: Lanzamiento) => { try { if (v) localStorage.setItem(DIA, JSON.stringify(v)); else localStorage.removeItem(DIA); } catch { /* sin sitio: vale la fecha de aquí */ } };
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const leToca = (): boolean => {
  const rol = getRol();
  if (!rol || rol === 'pda') return false;
  if (esEncargado()) return true;
  const { desde, modo } = dia();
  return modo === 'ya' || (modo !== 'no' && hoy() >= desde);
};

export const version27 = {
  puesta: (): boolean => leToca() && !laDeSiempre(),
  puede: leToca,
  poner: (si: boolean) => {
    try { if (si) localStorage.removeItem(CLAVE); else localStorage.setItem(CLAVE, 'siempre'); } catch { /* nada */ }
    window.location.href = '/';
  },
};
