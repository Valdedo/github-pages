import { esEncargado } from '../auth';
import type { PatataEncargo, PatataLinea } from '../types';

/**
 * Patatas de siembra (16/12/2026, pedido por Andrés): apartado dentro de Pedidos (`/pedidos/patatas`).
 * «En pruebas», solo Andrés. Cuando lo apruebe: `PATATAS_PARA_TODOS = true`.
 */
export const PATATAS_PARA_TODOS = false;
export const verPatatas = () => PATATAS_PARA_TODOS || esEncargado();

/**
 * Variedades que salen siempre, las más pedidas primero: las seis primeras, por los sacos de siembra comprados a
 * Almacenes Blanco en la campaña de 2024 (Drive); Agria, porque también se trajo ese año.
 * Datos de cada una: «Guía de cultivo de la patata para fresco en Asturias» (SERIDA), tabla 2.
 */
export const VARIEDADES: [string, string][] = [
  ['Baraka', 'Tardía · para guisos'],
  ['Monalisa', 'Muy temprana · para cocer'],
  ['Jaerla', 'Muy temprana · para cocer'],
  ['Spunta', 'Temprana · para todo'],
  ['Desirée', 'Media · roja, para freír'],
  ['Kennebec', 'Temprana · para todo'],
  ['Agria', 'Media · para freír y guisos'],
];
/** Otras que se cultivan en Asturias según la misma guía: se ofrecen en «Otra variedad». */
export const OTRAS = ['Red Pontiac', 'Caesar', 'Frisia'];

export const cant = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
export const sacos = (n: number) => `${cant(n)} ${n === 1 ? 'saco' : 'sacos'}`;
export const suma = (ls: { sacos: number }[]) => ls.reduce((s, l) => s + l.sacos, 0);
/** «3 Baraka · 1 Spunta» */
export const resumen = (ls: PatataLinea[]) => ls.map(l => `${cant(l.sacos)} ${l.variedad}`).join(' · ');
export const porLlevar = (e: PatataEncargo) => e.lineas.filter(l => !l.llevado_at);
export const sinCobrar = (e: PatataEncargo) => e.lineas.filter(l => l.llevado_at && !l.cobrado);

/** Primero las de siempre (en su orden) y luego las demás, por nombre. */
export function ordenar(nombres: string[]): string[] {
  const pos = (n: string) => { const i = VARIEDADES.findIndex(([v]) => v === n); return i < 0 ? 99 : i; };
  return [...new Set(nombres)].sort((a, b) => pos(a) - pos(b) || a.localeCompare(b, 'es'));
}

/** Importe de unas líneas con los precios puestos; null si falta alguno (mejor nada que un total corto). */
export function importe(ls: { variedad: string; sacos: number }[], precios: Map<string, number>): number | null {
  if (!ls.length || ls.some(l => !precios.has(l.variedad))) return null;
  return Math.round(ls.reduce((s, l) => s + l.sacos * precios.get(l.variedad)!, 0) * 100) / 100;
}
