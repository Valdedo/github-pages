// El estado: lo que viene del servidor (R), cómo se enseña (S) y lo que se queda en este aparato.
import * as api from '../api/client';
import { getPersona, getYo, getRol } from '../auth';
import { armar } from './datos.js';

export const U = { hoja: null, aviso: null, momento: null, hola: null, pinta: () => {} };

/* ── Lo de este aparato: la cuenta, lo último mirado, las etiquetas y el álbum ── */
const CLAVE = 'cf27';
const leer = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const LOCAL = ['cuenta', 'vistos', 'etiquetas', 'album', 'pega0'];
const guardado = leer(CLAVE, {});
const persona = () => { const p = getPersona(); if (p && p !== 'tienda') return p; return getYo() || (getRol() === 'admin' ? 'andres' : ''); };

export const S = {
  quien: persona(), listo: false, mal: null,
  clientes: [], ventas: [], encargos: [], patatas: [], campana: null, variedades: [], faltas: [], recados: [], cargas: [], compras: [], basura: [],
  turnos: {}, rot: null, tipos: [], vac: [], vacPrev: {}, fest: [], facturas: null, vaj: { umbral: 2000, dias: 5 }, venc: {},
  cuenta: [], vistos: [], etiquetas: [], album: {}, pega0: 1,
  ...Object.fromEntries(LOCAL.filter(k => guardado[k] != null).map(k => [k, guardado[k]])),
};
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(Object.fromEntries(LOCAL.map(k => [k, S[k]])))); } catch { /* sin sitio */ } };

/* ── Avisos de abajo ── */
let tAviso;
export function avisa(t, deshacer, mal) {
  clearTimeout(tAviso);
  U.aviso = { t, deshacer, mal, k: Math.random() };
  tAviso = setTimeout(() => { U.aviso = null; U.pinta(); }, deshacer ? 7000 : mal ? 6500 : 3800);
  U.pinta();
}
export const quitaAviso = () => { U.aviso = null; U.pinta(); };

/* Cambios que solo son de este aparato (la cuenta, las etiquetas…), con «Deshacer» */
export function pon(fn, msg) {
  const antes = JSON.stringify(Object.fromEntries(LOCAL.map(k => [k, S[k]])));
  fn(S); guarda();
  if (msg) avisa(msg, () => { Object.assign(S, JSON.parse(antes)); guarda(); U.pinta(); });
  U.pinta();
}

/* ── Lo del servidor ── */
export const R = { firmas: [], contactos: [], pedidos: [], reparaciones: [], notas: [], patatas: null, cargas: [], compras: [], basura: [], ajustes: null, cuadrante: {}, venc: null, apuntes: null };
const PIDE = {
  firmas: async () => { R.firmas = (await api.api.get('/api/firmas', { params: { limit: 2000 } })).data; },
  contactos: async () => { R.contactos = (await api.api.get('/api/v27/contactos')).data; },
  pedidos: async () => { R.pedidos = (await api.listOrders()).data; },
  reparaciones: async () => { R.reparaciones = (await api.listRepairs()).data; },
  notas: async () => { R.notas = (await api.api.get('/api/v27/notas')).data; },
  apuntes: async () => { R.apuntes = (await api.api.get('/api/v27/apuntes')).data; },   // solo de quien los escribe: `asis/apuntes.js`
  patatas: async () => { R.patatas = (await api.getPatatas()).data; },
  cargas: async () => { R.cargas = (await (getRol() === 'reparto' ? api.paraCargar() : api.listarCargas())).data; },
  compras: async () => { R.compras = (await api.listDocuments()).data; },
  basura: async () => { R.basura = (await api.api.get('/api/v27/papelera')).data; },
  turnos: async () => {
    const [a] = await Promise.all([api.getTurnosAjustes(), ...Object.keys(R.cuadrante).map(leeCuadrante)]);
    R.ajustes = a.data;
  },
  venc: async () => { R.venc = (await api.api.get('/api/v27/vencimientos')).data; },
};
const leeCuadrante = async desde => { R.cuadrante[desde] = (await api.getCuadrante(desde, 62)).data; };
/* Los cambios puestos a mano vienen por tramos de 62 días: al mirar otro mes se pide el suyo */
const pidiendo = new Set();
export const verTramo = desde => {
  if (R.cuadrante[desde] || pidiendo.has(desde)) return;
  pidiendo.add(desde);
  leeCuadrante(desde).then(() => { armar(R, S); U.pinta(); }).catch(() => {}).finally(() => pidiendo.delete(desde));
};

/* Cada uno pide solo lo suyo (el servidor no le daría lo demás) */
const LO_SUYO = { reparto: ['firmas', 'cargas', 'notas', 'turnos'], consulta: ['venc'], tienda: Object.keys(PIDE).filter(k => !['venc', 'apuntes'].includes(k)) };
export const TODO = LO_SUYO[getRol()] || Object.keys(PIDE);
let ultima = 0;
/* Vuelve a armar las pantallas con lo guardado en el aparato (marcas y firmas sin cobertura), sin pedir nada */
export const reponCola = () => { armar(R, S); U.pinta(); };
export const haceDe = () => Date.now() - ultima;
/* Trae del servidor lo que se le diga y repinta. Si algo falla, se queda lo que ya había. */
export async function trae(...que) {
  const k = que.length ? que.filter(x => TODO.includes(x)) : TODO;
  const r = await Promise.allSettled(k.map(x => PIDE[x]()));
  const mal = r.filter(x => x.status === 'rejected');
  if (k.length === TODO.length) {
    ultima = Date.now();
    S.mal = mal.length > TODO.length / 2 ? api.describeApiError(mal[0].reason) : null;
    if (!S.mal) S.listo = true;
  }
  armar(R, S);
  U.pinta();
  return !mal.length;
}

/* ── Hacer algo de verdad: se ve al momento y se manda al servidor. Si falla, se dice y vuelve a como estaba ── */
let enVuelo = 0;
const sucio = new Set();
const fin = async toca => {
  enVuelo--; toca.forEach(x => sucio.add(x));
  if (!enVuelo) { const k = [...sucio]; sucio.clear(); if (k.length) await trae(...k); }
};
export async function haz({ ya, msg, api: f, des, toca = [] }) {
  if (ya) ya(S);
  let sale; const hecha = new Promise(r => { sale = r; });
  if (msg) avisa(msg, des ? async () => {
    const r = await hecha;
    if (!r.ok) return;
    enVuelo++;
    try { await des(r.v); } catch (e) { avisa(api.describeApiError(e), null, true); }
    await fin(toca);
  } : null);
  U.pinta();
  enVuelo++;
  try { const v = await f(); sale({ ok: true, v }); await fin(toca); return v ?? true; }
  catch (e) { sale({ ok: false }); avisa(api.describeApiError(e), null, true); await fin(toca); return null; }
}
export { api };
