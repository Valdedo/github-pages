import { esEncargado } from '../auth';

/**
 * Versión 2027 de la app entera (25/12/2026), «En pruebas»: solo con el código de Andrés. Todo el código está en `v27/`.
 * Usa los mismos datos que la de siempre. Se quita y se pone por aparato: «Más → Volver a la versión de siempre» y, en la
 * de siempre, el círculo de la cuenta → «Probar la versión 2027» (clave `cfVersion27`).
 * Para todos haría falta: las pantallas de Melchor y Manolo, quitar `solo_andres` de `api/version27.py` y
 * `VERSION_27_PARA_TODOS = true`.
 */
export const VERSION_27_PARA_TODOS = false;
const CLAVE = 'cfVersion27';
const laDeSiempre = (): boolean => { try { return localStorage.getItem(CLAVE) === 'siempre'; } catch { return false; } };

export const version27 = {
  puesta: (): boolean => (VERSION_27_PARA_TODOS || esEncargado()) && !laDeSiempre(),
  puede: (): boolean => VERSION_27_PARA_TODOS || esEncargado(),
  poner: (si: boolean) => {
    try { if (si) localStorage.removeItem(CLAVE); else localStorage.setItem(CLAVE, 'siempre'); } catch { /* nada */ }
    window.location.href = '/';
  },
};
