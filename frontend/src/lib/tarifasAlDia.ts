import { useEffect } from 'react';
import { getTarifa, getTarifas } from '../api/client';
import type { FichaTarifa, Tarifa } from './tarifas';

/**
 * Las tarifas leídas, guardadas mientras la app está abierta para ir y volver entre pantallas sin esperar.
 *
 * El ordenador de la oficina y la tableta tienen la app abierta días enteros: hasta el 29/12/2026 lo guardado no caducaba y
 * enseñaban los precios de cuando se abrió. Ahora, cada 10 minutos (y al volver a la app) se pregunta al servidor qué
 * tarifas han cambiado (`version`) y solo esas se vuelven a pedir; la pantalla cambia sola, sin moverse de sitio.
 */
export const cache: Record<string, Tarifa> = {};
export const fichas: Record<string, FichaTarifa> = {};
const leyendo: Record<string, Promise<Tarifa>> = {};
const oyentes = new Set<(prov: string) => void>();

const CADA = 10 * 60000;
const SI_FALLA = 60000;
let mirado = Date.now();
let mirando = false;
let enMarcha = false;

/** Guarda una tarifa recién leída y avisa a las pantallas que la estén enseñando. */
export function guardarTarifa(prov: string, t: Tarifa): Tarifa {
  cache[prov] = t;
  for (const k of Object.keys(fichas)) if (k.startsWith(prov + '|')) delete fichas[k];
  vigilar();
  oyentes.forEach(f => f(prov));
  return t;
}

export const leerTarifa = (prov: string) =>
  leyendo[prov] ??= getTarifa(prov).then(r => guardarTarifa(prov, r.data)).finally(() => { delete leyendo[prov]; });

/** Vuelve a pedir las tarifas guardadas que han cambiado. Sin red o con la app tapada no hace nada: ya se mirará. */
export async function ponerAlDia(): Promise<void> {
  if (mirando || Date.now() - mirado < CADA || document.visibilityState !== 'visible' || !navigator.onLine) return;
  if (!Object.keys(cache).length) return;
  mirando = true;
  mirado = Date.now();
  try {
    for (const p of (await getTarifas()).data) {
      const t = cache[p.id];
      if (t && p.version && p.version !== t.version) await leerTarifa(p.id);
    }
  } catch {
    mirado = Date.now() - CADA + SI_FALLA; // se prueba otra vez en un minuto; mientras, se queda lo que había
  } finally { mirando = false; }
}

function vigilar() {
  if (enMarcha) return;
  enMarcha = true;
  mirado = Date.now();
  setInterval(ponerAlDia, 60000);
  document.addEventListener('visibilitychange', ponerAlDia);
  window.addEventListener('focus', ponerAlDia);
  window.addEventListener('online', ponerAlDia);
}

/** Llama a `f` cuando una tarifa se ha vuelto a leer. */
export function useAlCambiarTarifa(f: (prov: string) => void) {
  useEffect(() => { oyentes.add(f); return () => { oyentes.delete(f); }; }, [f]);
}
