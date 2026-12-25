import { esEncargado } from '../auth';

/**
 * Inicio nuevo «En pruebas» (25/12/2026): la dirección A · Tablón que eligió Andrés el 16/11/2026, dentro de la app.
 * Una sola lista con lo que hay que hacer y, arriba, el buscador de precios. Solo Andrés hasta que lo apruebe;
 * puede volver al de siempre desde el pie de la pantalla (clave `cfInicio`).
 * Para todos: `INICIO_NUEVO_PARA_TODOS = true`.
 */
export const INICIO_NUEVO_PARA_TODOS = false;
const CLAVE = 'cfInicio';

const elDeSiempre = (): boolean => { try { return localStorage.getItem(CLAVE) === 'siempre'; } catch { return false; } };
export const inicioNuevo = (): boolean => INICIO_NUEVO_PARA_TODOS || (esEncargado() && !elDeSiempre());
export const puedeCambiarInicio = (): boolean => !INICIO_NUEVO_PARA_TODOS && esEncargado();
export const cambiarInicio = (nuevo: boolean) => {
  try { if (nuevo) localStorage.removeItem(CLAVE); else localStorage.setItem(CLAVE, 'siempre'); } catch { /* nada */ }
  window.location.reload();
};
