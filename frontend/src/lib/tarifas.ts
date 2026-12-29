/** Catálogo de tarifas (en pruebas): pegatinas y fotos por familia, y formato de precios. */
import { normaliza, numES } from './texto';

export interface TarifaResumen {
  id: string; nombre: string; sub: string;
  articulos: number | null; familias: number | null; actualizada: string | null; en_pruebas?: boolean;
  /** Cambia cuando la tarifa se vuelve a leer de Drive o se le pone un precio desde la app */
  version?: string | null;
}
export interface TarifaMedida {
  ref: string; codigo?: string | null; original?: string | null; foto?: string | null; descripcion: string; valor: string; ud_medida: string; unidad: string; ud_venta: string;
  coste: number | null; pvp: number | null; pvp_iva: number | null; evol: number | null; fecha: string | null;
  /** Otros códigos del mismo artículo (el antiguo de Zabaleta, el de la tarifa sin neto de Isoltubex) */
  alias?: string[] | null;
  /** Zabaleta lo factura con un código comodín (INC, $4016…) */
  comodin?: boolean;
  /** Metros de un rollo o una barra (para el precio por metro) */
  metros?: number | null;
  /** Medida por la que se filtra la familia («16», «1/2"») y su orden */
  mp?: string | null; op?: number | null;
  /** Todas sus medidas cuando tiene varias (una reducción 3/4"×1/2" sale también en 1/2") */
  ms?: string[];
  /** Precios por cantidad (Silva Moreira: desde 5 rollos y palé completo; ladrillos: palé completo) */
  escalas?: Escala[] | null;
  /** Solo hay precio de venta, sin coste ni compras (bombonas de gas) */
  solo_pvp?: boolean;
  /** Ladrillos: piezas por m², kg por pieza, piezas por palé y para qué se usa */
  ud_m2?: number | null; kg_ud?: number | null; ud_pale?: number | null; uso?: string | null;
  /** Hojas de la tienda (morteros, piensos): «Saco 25 kg» y el IVA si no es el 21 % (piensos al 10 %) */
  formato?: string | null; iva?: number | null;
  /** Mallas y alambres: rollo entero y al corte; el nombre de la fila del rollo («Rollo 50 m») y la nota de la tabla */
  escalas_suelto?: string | null; escalas_nota?: string | null;
  /** Para qué sirve y lo que suele preguntar el cliente (morteros, piensos) */
  producto?: Producto | null;
  /** Tornillería: precio calculado en la hoja (no es el de la etiqueta de la balda) o puesto a mano desde la app */
  calc?: boolean; pvp_app?: boolean;
  /** Código de barras de la caja (tornillería) */
  ean?: string | null;
}
/** Para qué sirve el producto y los datos que suele preguntar el cliente, de la ficha técnica del fabricante
 *  (backend/app/data/fichas_<tarifa>.json). «datos»: [etiqueta, valor]. */
export interface Producto {
  uso: string | null; datos: [string, string][]; consejo?: string | null; fuente?: string | null;
  /** De quién es la ficha si la web no es la del fabricante («Tudela Veguín (declaración de prestaciones)») */
  fuente_nombre?: string | null;
}
/** Precio por cantidad. «pvp» va por unidad de venta; si es un palé que se vende entero (ladrillos), «total» es lo que
 *  vale el palé y «cantidad» las piezas que lleva. */
export interface Escala {
  nombre: string; pvp: number | null; pvp_iva: number | null; margen: number | null;
  cantidad?: number | null; total?: number | null; total_iva?: number | null;
}
/** «repes»: piezas que repiten medida en el grupo y vienen en la lista de sueltos (la vista nueva las junta) */
export interface TarifaGrupo { titulo: string | null; seccion?: string; medidas: TarifaMedida[]; repes?: string[] }
/** «mezclar»: la tarifa va por nombre, así que lo que tiene medidas y lo suelto se enseñan juntos por orden alfabético */
export interface TarifaFamilia { id: string; nombre: string; clave: string; n: number; grupos: TarifaGrupo[]; mezclar?: boolean }
export interface TarifaFactura {
  numero: string; fecha: string; enlace: string; seguro?: boolean;
  /** «Pedido» cuando el coste sale de un pedido y no de una factura (ladrillos) */
  tipo?: string | null;
  cantidad?: number | null; bruto?: number | null; dto1?: number | null; dto2?: number | null;
  /** Precio neto de esa línea (Pladur y Dinak: el del pedido, que puede no ser el de la hoja) */
  precio?: number | null;
}
export interface Tarifa {
  id: string; nombre: string; sub: string; margen: number | null; actualizada: string | null; leida: string | null; version?: string | null;
  aviso: string | null; ultima_factura: (TarifaFactura & { cambios: number | null; nuevos: number | null }) | null;
  familias: TarifaFamilia[];
  /** «cuadricula»: pocos artículos, todos de golpe con foto y precio (bombonas de gas) */
  vista?: string | null;
  /** En el ordenador: «lista» = lista compacta por grupos en vez de la cuadrícula grande (morteros, piensos) */
  vista_ordenador?: string | null;
  /** El encargado puede cambiar el precio de venta desde la app (tornillería) */
  pvp_editable?: boolean;
  /** Arriba de cada familia, sus tipos de pieza con foto; la foto va en el título del tipo y no en cada línea (tornillería) */
  tipos?: boolean;
}
export interface FichaTarifa {
  escalas?: Escala[] | null;
  proveedor: string; proveedor_nombre: string; aviso: string | null;
  familia: { id: string; nombre: string; clave: string };
  descripcion: string; unidad: string; ud_venta: string; ud_compra: string;
  precio: number | null; fecha: string | null; precio_ant: number | null; fecha_ant: string | null;
  evol: number | null; kg_m: number | null; coste: number | null; pvp: number | null; pvp_iva: number | null;
  margen: number | null; historial: { fecha: string; precio: number; codigo?: string }[];
  factura: TarifaFactura | null; posibles: TarifaFactura[]; medida: string | null;
  // Solo en las tarifas que traen cada factura (Zabaleta)
  codigo?: string | null; subcategoria?: string | null; redondeo?: string | null;
  compras?: number | null; minimo?: number | null; nota?: string | null; apunte?: string | null;
  original?: string | null; tipo?: string | null; foto?: string | null;
  // Isoltubex y Dinak: PVP de la tarifa del fabricante y de dónde sale el coste (no traen facturas)
  pvp_fab?: number | null; origen?: string | null;
  /** De quién es ese PVP («Isoltubex», «Dinak 2026») y qué se dice en el panel en vez del nº de factura */
  pvp_fab_de?: string | null; origen_corto?: string | null;
  // Vista nueva: códigos antiguos, otros códigos con los que se factura, comodín y metros del rollo o barra
  antes?: string[] | null; tambien?: { codigo: string; precio: number | null; fecha: string | null }[] | null;
  comodin?: boolean; metros?: number | null;
  // Ladrillos
  ud_m2?: number | null; kg_ud?: number | null; ud_pale?: number | null; uso?: string | null;
  /** Solo hay precio de venta, sin coste ni compras (bombonas de gas) */
  solo_pvp?: boolean;
  /** Hojas de la tienda (morteros, piensos): «Saco 25 kg» y el IVA de la fila */
  formato?: string | null; iva?: number | null;
  escalas_suelto?: string | null; escalas_nota?: string | null;
  /** Para qué sirve y lo que suele preguntar el cliente (morteros, piensos) */
  producto?: Producto | null;
  /** Tornillería: el precio se puede cambiar desde la app; si es calculado o puesto a mano, y el que trae la hoja */
  ref?: string; pvp_editable?: boolean; pvp_calculado?: boolean; pvp_app?: boolean;
  pvp_hoja?: number | null; pvp_hoja_calculado?: boolean; ean?: string | null;
}

/** «www.grupopuma.com» de la dirección de la ficha técnica, para decir de dónde sale. */
export function webDe(url?: string | null): string | null {
  if (!url) return null;
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
}

/** Proveedores que llegarán más adelante (se ven apagados). Pladur y Dinak ya están para todos (19/10/2026): solo salen
 *  aquí si una tarifa vuelve a ponerse «en pruebas». */
export const PROXIMAMENTE = [
  { id: 'pladur', nombre: 'Pladur', sub: 'Construdeco · placas, perfilería y pastas', pegatina: 'prov-pladur' },
  { id: 'dinak', nombre: 'Dinak', sub: 'Construdeco · chimeneas', pegatina: 'prov-dinak' },
];
export const PEGATINA_PROVEEDOR: Record<string, string> = {
  hierros: 'prov-hierros', zabaleta: 'prov-zabaleta', isoltubex: 'prov-isoltubex', silva: 'malla', pladur: 'prov-pladur', dinak: 'prov-dinak',
  ladrillos: 'prov-ladrillos',
  gas: 'prov-gas', morteros: 'prov-morteros', piensos: 'prov-piensos',
  inyectometal: 'iny-i1320',
  sabio: 'sab-triple-torsion',
  tornilleria: 'tor-hexagonal',
};

/** Dibujo de una familia; las mallas de Silva Moreira llevan su foto real (la misma para todas las medidas). */
export const pegatina = (nombre: string) =>
  nombre.startsWith('silva-') ? `/catalogo/silva/${nombre.slice(6)}.webp`
    : nombre.startsWith('sab-') ? `/catalogo/sab/${nombre.slice(4)}.webp`
    : nombre.startsWith('tor-') ? `/catalogo/tor/${nombre.slice(4)}.webp`
    : nombre.startsWith('iny-') ? `/catalogo/iny/${nombre.slice(4)}.webp` : `/catalogo/st-${nombre}.png`;

// Familia de la tarifa → dibujo (pegatina, para navegar) y foto (en la ficha y las medidas).
// Las fotos son de referencia, de tiendas (Obramat / Leroy Merlin): se enlazan, no se copian.
const ADEO = (id: string, ext = 'jpg') => `https://media.adeo.com/media/${id}/media.${ext}?width=640`;
const FOTOS: Record<string, string> = {
  'viga-ipn': ADEO('4440005'),
  'viga-ipe': 'https://comprahierro.com/wp-content/uploads/2021/09/viga-ipe-hierro-producto-comprahierro.jpg',
  'viga-heb': ADEO('4421729'),
  'upn': ADEO('4397039'),
  'angulo': ADEO('4414504'),
  'pletina': ADEO('4402048'),
  'tubo-cuadrado': ADEO('4398705'),
  'tubo-rectangular': ADEO('4409421'),
  'tubo-galv': ADEO('3921809', 'png'),
  'tubo-redondo-galv': ADEO('4417164'),
  'tubo-iso': ADEO('848488'),
  'chapa': ADEO('4428311'),
  'chapa-ondulada': ADEO('4409904'),
  'panel-sandwich': ADEO('4409182'),
  'redondo': ADEO('2101536', 'png'),
  'malla': ADEO('4419427'),
};
// Familias de Zabaleta (van antes: «Canalón y cubierta» no es la chapa de cubierta de Hierros)
const ZABALETA: [RegExp, string][] = [
  // organización propia (oct. 2026)
  [/^saneamiento exterior/, 'zab-saneamiento'], [/^agua y/, 'zab-abastecimiento'], [/^cobre/, 'zab-fontaneria'],
  [/^laton/, 'zab-laton'], [/^multicapa/, 'zab-multicapa'], [/^llaves/, 'zab-llaves'], [/^bano/, 'zab-sanitario'],
  [/^termos/, 'zab-termo'], [/^chimeneas/, 'zab-chimenea'], [/^gas, sellado/, 'zab-quimicos'], [/^fijacion/, 'zab-ferreteria'],
  // como venían en la hoja
  [/^saneamiento/, 'zab-saneamiento'], [/^evacuacion/, 'zab-evacuacion'], [/^abastecimiento/, 'zab-abastecimiento'],
  [/^fontaneria/, 'zab-fontaneria'], [/^calefaccion/, 'zab-calefaccion'], [/^chimenea/, 'zab-chimenea'],
  [/^canalon/, 'zab-canalon'], [/^bombeo/, 'zab-bombeo'], [/^sanitario/, 'zab-sanitario'],
  [/^quimicos/, 'zab-quimicos'], [/^ferreteria/, 'zab-ferreteria'],
];
const FAMILIAS: [RegExp, string][] = [
  [/ipn/, 'viga-ipn'], [/ipe/, 'viga-ipe'], [/heb/, 'viga-heb'], [/upn/, 'upn'], [/angulo/, 'angulo'],
  [/pletina|llanta/, 'pletina'], [/rectangular/, 'tubo-rectangular'], [/cuadrados negros|tubo cuadrado/, 'tubo-cuadrado'],
  [/redondos galv/, 'tubo-redondo-galv'], [/galvaniz/, 'tubo-galv'], [/iso/, 'tubo-iso'],
  [/cubierta|panel/, 'chapa-ondulada'], [/chapa/, 'chapa'], [/redondo/, 'redondo'],
];
// Familias de Isoltubex (oct. 2026): nombres propios que no se cruzan con los de Zabaleta ni Hierros
const ISOLTUBEX: [RegExp, string][] = [
  [/^tuberia multicapa/, 'iso-tubo-multicapa'], [/^tuberia pex/, 'iso-tubo-pex'],
  [/^accesorios multicapa/, 'iso-acc-multicapa'], [/^accesorios pe-rt/, 'iso-acc-pex'],
  [/^accesorios de expansion/, 'iso-acc-expansion'], [/^accesorios de compresion/, 'iso-acc-compresion'],
  [/^colectores y cajas/, 'iso-colector'], [/^accesorios de laton/, 'iso-acc-laton'], [/^herramientas y varios/, 'iso-herramienta'],
];
// Foto de cada familia de Isoltubex sin artículo elegido (del catálogo oficial, en /catalogo/iso)
const ISO_FAMILIA: Record<string, string> = {
  'iso-tubo-multicapa': 'i1038', 'iso-tubo-pex': 'i526', 'iso-acc-multicapa': 'i1065', 'iso-acc-pex': 'i1556',
  'iso-acc-expansion': 'i2041', 'iso-acc-compresion': 'i1294', 'iso-colector': 'i1162', 'iso-acc-laton': 'i2410',
  'iso-herramienta': 'i1231',
};
// Familias de Pladur y Dinak (Construdeco, oct. 2026): van antes porque «Chimenea…» caería en la de Zabaleta
const CONSTRUDECO: [RegExp, string][] = [
  [/^placas$/, 'pla-placas'], [/^perfileria$/, 'pla-perfileria'], [/^accesorios$/, 'pla-accesorios'], [/^pastas y yesos/, 'pla-pastas'],
  [/^chimenea doble pared/, 'dk-doble'], [/^chimenea simple pared/, 'dk-simple'], [/^pellets deko/, 'dk-pellets'],
  [/^reducciones y accesorios/, 'dk-simple'],
];
/** Foto de la familia cuando no hay artículo elegido */
const CONSTRUDECO_FAMILIA: Record<string, string> = {
  'pla-placas': '/catalogo/pladur/placa-n.webp', 'pla-perfileria': '/catalogo/pladur/montante.webp',
  'pla-accesorios': '/catalogo/pladur/tornillo.webp', 'pla-pastas': '/catalogo/pladur/pasta-uso.webp',
  'dk-doble': ADEO('5357911'), 'dk-simple': ADEO('5355509'), 'dk-pellets': ADEO('4413872'),
};
// Familias de ladrillos (Construdeco, oct. 2026)
const LADRILLOS: [RegExp, string][] = [
  [/^ladrillo hueco/, 'lad-hueco'], [/^semimacizo/, 'lad-semimacizo'], [/^rasillon/, 'lad-rasillon'],
  [/^refractario/, 'lad-refractario'], [/^alar\b/, 'lad-alar'], [/^pale de madera/, 'lad-pale'],
];
// Foto de cada familia de ladrillos sin artículo elegido (Cerámica Campo en /catalogo/lad; Alar, de referencia)
const LAD_FAMILIA: Record<string, string> = {
  'lad-hueco': '/catalogo/lad/bloque.webp', 'lad-semimacizo': '/catalogo/lad/semimacizo.webp',
  'lad-rasillon': '/catalogo/lad/rasillon.webp', 'lad-refractario': '/catalogo/lad/refractario.webp', 'lad-alar': ADEO('4415710'),
};
// Familias de Inyectometal: desde el 5/11/2026 una foto de su catálogo (frontend/public/catalogo/iny, tools/inyectometal-fotos.py)
// en vez de las pegatinas de Zabaleta. Nombres exactos de la hoja: «Latón roscado» y «Cobre a soldar» solo están en esta tarifa.
const INYECTOMETAL: [RegExp, string][] = [
  [/^laton roscado$/, 'iny-i1320'], [/^cobre a soldar$/, 'iny-i1538'],
  [/^racores para polietileno/, 'iny-i2049'], [/^valvulas y llaves/, 'iny-i2165'], [/^flotadores y boyas/, 'iny-i1715'],
  [/^riego y manguera/, 'iny-i2253'], [/^conexiones flexibles/, 'iny-i3642'], [/^griferia y bano/, 'iny-i2538'],
  [/^juntas y pequeno material/, 'iny-i3325'],
];
// Tornillería y fijaciones (20/11/2026): la foto de un tipo de pieza de cada familia (frontend/public/catalogo/tor,
// tools/tornilleria-fotos.py). Nombres exactos de la hoja, para no pisar familias de otras tarifas.
const TORNILLERIA: [RegExp, string][] = [
  [/^metrica$/, 'tor-hexagonal'], [/^tuercas y arandelas$/, 'tor-tuerca'], [/^inox a2$/, 'tor-hexagonal-inox'],
  [/^madera y chapa$/, 'tor-barraquero'], [/^cubierta$/, 'tor-autotaladrante-arandela'], [/^anclajes$/, 'tor-anclaje-cuna'],
  [/^tacos$/, 'tor-taco-nylon'], [/^remaches$/, 'tor-remache'], [/^abrazaderas$/, 'tor-abrazadera-sin-fin'],
  [/^varilla y cancamos$/, 'tor-cancamo-tuerca'], [/^clavos y puntas$/, 'tor-punta-hierro'],
];
/** Clave del dibujo de una familia («Tubos cuadrados negros» → «tubo-cuadrado»). */
export function claveFamilia(nombre: string): string {
  const n = normaliza(nombre);
  // Bombonas de gas (oct. 2026): la de casa (butano y propano) y las de camping
  if (/^butano y propano/.test(n)) return 'gas-butano';
  if (/^bombonas camping/.test(n)) return 'gas-camping';
  // Morteros y piensos (17/10/2026): cada artículo trae su foto o dibujo; la familia, la pegatina de la tarifa
  if (/^cementos? y morteros|^cemento cola|^morteros/.test(n)) return 'prov-morteros';
  if (/^piensos?\b|^grano y harinas|^huerta|^forrajes/.test(n)) return 'prov-piensos';
  // Mallas y alambres de El Sabio (13/11/2026): la foto de la extranet de cada familia (frontend/public/catalogo/sab)
  if (/^mallas metalicas/.test(n)) return 'sab-triple-torsion';
  if (/^mallas plasticas/.test(n)) return 'sab-malla-plastica';
  if (/^alambre$/.test(n)) return 'sab-alambre-galvanizado';
  if (/^cable de acero/.test(n)) return 'sab-cable-acero';
  const tor = TORNILLERIA.find(([rx]) => rx.test(n));
  if (tor) return tor[1];
  // Mallas ganaderas de Silva Moreira: foto real por familia (frontend/public/catalogo/silva)
  if (/^malla nudo fijo/.test(n)) return 'silva-nudo-fijo';
  if (/^malla anudada/.test(n)) return /fuerte/.test(n) ? 'silva-fuerte' : 'silva-ligera';
  const cd = CONSTRUDECO.find(([rx]) => rx.test(n));
  if (cd) return cd[1];
  const iso = ISOLTUBEX.find(([rx]) => rx.test(n));
  if (iso) return iso[1];
  const lad = LADRILLOS.find(([rx]) => rx.test(n));
  if (lad) return lad[1];
  const iny = INYECTOMETAL.find(([rx]) => rx.test(n));
  if (iny) return iny[1];
  const z = ZABALETA.find(([rx]) => rx.test(n));
  if (z) return z[1];
  return FAMILIAS.find(([rx]) => rx.test(n))?.[1] ?? 'malla';
}
/** Foto de un artículo: la de su familia, salvo casos claros (paneles, chapas sueltas…).
 *  En «Varios» solo hay foto si se sabe qué es; si no, vacío (se enseña la pegatina). */
export function fotoArticulo(familia: string, descripcion?: string, foto?: string | null): string {
  if (foto && foto.startsWith('/catalogo/')) return foto;  // Isoltubex, Pladur, ladrillos…: foto del fabricante, ya elegida
  const clave = claveFamilia(familia);
  if (clave.startsWith('gas-')) return '';  // bombonas de gas: la pegatina hasta que haya fotos nuestras
  // Pladur y Dinak: la foto viene elegida por tipo de pieza (de Pladur o de referencia de Obramat); si no hay, la pegatina
  if (clave.startsWith('pla-') || clave.startsWith('dk-')) return foto?.startsWith('https://media.adeo.com/') ? foto : descripcion ? '' : CONSTRUDECO_FAMILIA[clave] ?? '';
  if (foto && foto.startsWith('https://media.adeo.com/')) return foto;  // foto de referencia ya elegida (ladrillos)
  if (clave.startsWith('lad-')) return descripcion ? '' : LAD_FAMILIA[clave] ?? '';
  if (clave.startsWith('iso-')) return descripcion ? '' : ISO_FAMILIA[clave] ? `/catalogo/iso/${ISO_FAMILIA[clave]}.webp` : '';
  if (clave.startsWith('iny-')) return descripcion ? '' : pegatina(clave);  // sin foto propia: la de la familia
  if (clave.startsWith('tor-')) return descripcion ? '' : pegatina(clave);  // tipo sin foto todavía (Fischer, grampillones)
  if (foto && FOTOS_ZAB[foto]) return FOTOS_ZAB[foto];  // la foto ya viene elegida en la clasificación
  const d = normaliza(descripcion || '');
  const zab = claveFamilia(familia);
  if (zab.startsWith('zab-')) return foto === null ? (descripcion ? '' : fotoZabaleta(zab, '')) : fotoZabaleta(zab, d);
  const varios = claveFamilia(familia) === 'malla' && !/malla|valla|hercules/.test(normaliza(familia));
  // Malla ganadera de Silva Moreira: fotos oficiales de jsilvamoreira.pt (la foto de «malla» es de simple torsión)
  const fam = normaliza(familia);
  if (/nudo fijo/.test(fam)) return '/catalogo/silva/nudo-fijo.webp';
  if (/anudada/.test(fam)) return `/catalogo/silva/${/fuerte/.test(fam) ? 'fuerte' : 'ligera'}.webp`;
  if (/^panel/.test(d)) return FOTOS['panel-sandwich'];
  if (/^malla|^poste|^base poste|^abrazadera/.test(d)) return FOTOS['malla'];
  if (/^chapa/.test(d) && /onduladas?|trapezoidal|lacada|colaborante/.test(d)) return FOTOS['chapa-ondulada'];
  if (/^chapa/.test(d)) return FOTOS['chapa'];
  if (/^tubo rectangular galv/.test(d)) return FOTOS['tubo-galv'];
  if (varios) return descripcion ? '' : FOTOS['malla'];
  return FOTOS[claveFamilia(familia)] ?? '';
}

// Zabaleta: una foto de referencia por tipo de pieza (Obramat / Leroy Merlin), elegida por la descripción.
// Lo que no se reconoce va sin foto (se enseña la pegatina de la familia).
const FOTOS_ZAB: Record<string, string> = {
  'machon': ADEO('4416394'), 'reduccion-laton': ADEO('4405818'), 'marsella': ADEO('4404028'),
  'sn8': ADEO('4412835'), 'teja': ADEO('1828844'), 'canal-reja': ADEO('4408617'),
  'rejilla': ADEO('4403190'), 'tapa-fundicion': ADEO('4406540'), 'drenaje': ADEO('4399672'),
  'corrugado': ADEO('4439510'), 'geotextil': 'https://media.adeo.com/mkp/5af38bf3155efc5755b1f51d886ae18a/media.jpg?width=640', 'arqueta': ADEO('4395583'),
  'bote-sifonico': ADEO('4405445'), 'tubo-pvc': ADEO('4402708'), 'codo-pvc': ADEO('5766834'),
  'codo45-pvc': ADEO('4409123'), 'manguito-pvc': ADEO('4399771'), 'derivacion-pvc': ADEO('4415043'),
  'tapon-pvc': ADEO('4417073'), 'pvc-presion': ADEO('2009550'), 'hidrotubo': ADEO('4420525'),
  'polietileno': 'https://media.adeo.com/mkp/45a971b728e32a909759dff533b8a7c5/media.jpg?width=640', 'racor-laton-pe': 'https://media.adeo.com/mkp/513b667e3bf01fa91c1c4900bba3e8e9/media.jpg?width=640', 'tubo-cobre': ADEO('4420198'),
  'laton': ADEO('4414001', 'png'), 'latiguillo': ADEO('4418430'), 'llave-paso': ADEO('4418085'),
  'reductora': ADEO('4881252'), 'accesorio-cobre': ADEO('4403114'), 'multicapa': ADEO('4406959'),
  'acumulador': ADEO('4590190'), 'termo': ADEO('5496523'), 'calentador': ADEO('5438390', 'png'),
  'circulador': ADEO('4408818'), 'radiador': ADEO('4410857'), 'vaso-expansion': ADEO('4402341'),
  'estufa-pellet': ADEO('6021048', 'png'), 'estufa-lena': ADEO('4398998'), 'tubo-dp': ADEO('5357911'),
  'tubo-sw': ADEO('5355509'), 'sombrerete': ADEO('5357900'), 'abrazadera-chimenea': ADEO('5766137'),
  'canalon': ADEO('4411185'), 'canalon-accesorio': ADEO('4406284'), 'grupo-presion': ADEO('4400069'),
  'bomba': ADEO('4564446'), 'mecanismo-cisterna': ADEO('4419271'), 'flotador': ADEO('4417933'),
  'sifon': ADEO('4408087'), 'telefono-ducha': ADEO('4403290'), 'teflon': ADEO('4395890'),
  'desincrustante': ADEO('4400694'), 'masilla': ADEO('4407228'), 'gas-mapp': ADEO('4414643'),
  'manguera-gas': ADEO('4420112'), 'espuma': ADEO('4417503'), 'abrazadera': ADEO('4412512'),
  'soporte-perforado': ADEO('4399934'), 'broca-sds': ADEO('4418442'), 'cortatubos': ADEO('4412247'),
  'sierra': ADEO('5514530'),
};
/** Foto de la familia cuando no hay artículo elegido. */
const ZAB_FAMILIA: Record<string, string> = {
  'zab-laton': 'laton', 'zab-multicapa': 'multicapa', 'zab-llaves': 'llave-paso', 'zab-termo': 'termo',
  'zab-saneamiento': 'sn8', 'zab-evacuacion': 'codo-pvc', 'zab-abastecimiento': 'polietileno', 'zab-fontaneria': 'tubo-cobre',
  'zab-calefaccion': 'termo', 'zab-chimenea': 'tubo-dp', 'zab-canalon': 'canalon', 'zab-bombeo': 'grupo-presion',
  'zab-sanitario': 'mecanismo-cisterna', 'zab-quimicos': 'espuma', 'zab-ferreteria': 'abrazadera',
};
type Regla = [RegExp, string];
const REGLAS_ZAB: Record<string, Regla[]> = {
  'zab-saneamiento': [[/sn8/, 'sn8'], [/teja/, 'teja'], [/canal/, 'canal-reja'], [/rejilla|imbornal|sumidero/, 'rejilla'],
    [/tapa|marco|cerco/, 'tapa-fundicion'], [/drenaje/, 'drenaje'], [/co?arrug/, 'corrugado'], [/geotextil/, 'geotextil'],
    [/arqueta/, 'arqueta'], [/sifonico/, 'bote-sifonico'], [/.*/, 'teja']],
  'zab-evacuacion': [[/hidrotubo/, 'hidrotubo'], [/presion/, 'pvc-presion'], [/tuberia|tubo/, 'tubo-pvc'], [/codo.* 45/, 'codo45-pvc'],
    [/codo|curva/, 'codo-pvc'], [/manguito|reduccion/, 'manguito-pvc'], [/derivacion|injerto|^te /, 'derivacion-pvc'], [/tapon/, 'tapon-pvc']],
  'zab-abastecimiento': [[/poliet|p\.?bd|pe-?40|pe100/, 'polietileno'], [/.*/, 'racor-laton-pe']],
  'zab-fontaneria': [[/^metro (barra|rollo)/, 'tubo-cobre'], [/anclaje|taco|tornillo/, ''], [/latiguillo/, 'latiguillo'], [/reductora/, 'reductora'],
    [/multicapa|jucar|s7359/, 'multicapa'], [/filpress|inox/, ''], [/llave|valv|esfera|grifo|filt/, 'llave-paso'],
    [/ cu\b|cobre|tapaporos/, 'accesorio-cobre'], [/.*/, 'laton']],
  'zab-calefaccion': [[/interacum|acumulador|^dep/, 'acumulador'], [/termo/, 'termo'], [/calentador/, 'calentador'],
    [/radiador|aluminio/, 'radiador'], [/vaso|flexcon|airflix|aquasystem/, 'vaso-expansion'], [/bomba|circulador/, 'circulador']],
  'zab-chimenea': [[/pellet/, 'estufa-pellet'], [/estufa/, 'estufa-lena'], [/sombrerete/, 'sombrerete'],
    [/abrazadera/, 'abrazadera-chimenea'], [/ swj? /, 'tubo-sw'], [/\bdp/, 'tubo-dp']],
  'zab-canalon': [[/^mt\.? canalon|tramo/, 'canalon'], [/.*/, 'canalon-accesorio']],
  'zab-bombeo': [[/grupo/, 'grupo-presion'], [/.*/, 'bomba']],
  'zab-sanitario': [[/flotador/, 'flotador'], [/cisterna|descarga/, 'mecanismo-cisterna'], [/sifon/, 'sifon'], [/telefono|ducha/, 'telefono-ducha']],
  'zab-quimicos': [[/teflon|loctite|hilo sellador/, 'teflon'], [/griffon|decaliq|decagel/, 'desincrustante'], [/masilla|silicon/, 'masilla'],
    [/mapp/, 'gas-mapp'], [/manguera|butano|glp/, 'manguera-gas'], [/espuma/, 'espuma']],
  'zab-ferreteria': [[/broca/, 'broca-sds'], [/cortatubo/, 'cortatubos'], [/sierra/, 'sierra'], [/abrazadera|abarcon/, 'abrazadera'],
    [/perforado/, 'soporte-perforado'], [/co?arrug/, 'corrugado'], [/latiguillo/, 'latiguillo'], [/p\/tubo pe/, 'racor-laton-pe'],
    [/laton|mamelon|machon/, 'laton'], [/^(curva|codo|manguito|te) /, 'accesorio-cobre']],
};
function fotoZabaleta(fam: string, d: string): string {
  if (!d) return FOTOS_ZAB[ZAB_FAMILIA[fam]] ?? '';
  const r = (REGLAS_ZAB[fam] ?? []).find(([rx]) => rx.test(d));
  return r && r[1] ? FOTOS_ZAB[r[1]] ?? '' : '';
}

const fmt = (v: number, dec = 2) => numES(v, dec, dec);
/** «7,50 €». Por debajo de 1 € sale el tercer decimal si lo tiene (un ladrillo a 0,242 € con IVA). */
export const eur = (v: number | null | undefined) => {
  if (v == null) return '—';
  const a = Math.abs(v);
  const t = Math.round((a + 1e-9) * 1000) / 1000;  // 0,3025 → 0,303 (sin el fallo de coma flotante)
  return `${a > 0 && t < 1 && Math.round(t * 1000) % 10 !== 0 ? fmt(Math.sign(v) * t, 3) : fmt(v)} €`;
};
/** Un importe (lo que suma una cantidad): siempre a céntimos, «0,91 €». */
export const eurC = (v: number | null | undefined) => v == null ? '—' : `${fmt(Math.sign(v) * Math.round((Math.abs(v) + 1e-9) * 100) / 100)} €`;
/** «+5,6 %» */
export const pct = (v: number | null | undefined) =>
  v == null ? '' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${fmt(Math.abs(v), 1)} %`;

export type ModoPrecio = 'venta' | 'iva' | 'coste';
/** Precio con IVA: el de la hoja; si la hoja no lo trae, el sin IVA + su IVA (21 % si no se dice). */
export const conIva = (m: { pvp?: number | null; pvp_iva?: number | null; iva?: number | null }) =>
  m.pvp_iva ?? (m.pvp != null ? Math.round(m.pvp * (100 + (m.iva ?? 21))) / 100 : null);
export const precioModo = (m: TarifaMedida, modo: ModoPrecio) =>
  modo === 'venta' ? m.pvp : modo === 'iva' ? conIva(m) : m.coste;
/** Familia sin coste (bombonas de gas): no se ofrece «Coste» y, si estaba elegido, se enseña con IVA. */
export const soloPvp = (f?: TarifaFamilia | null) => !!f && f.grupos.length > 0 && f.grupos.every(g => g.medidas.every(m => m.solo_pvp));
/** En todas las tarifas sale primero el precio con IVA (Andrés, 15/10/2026). Lo que se elija se recuerda en la pestaña
 *  (clave nueva: las pestañas que ya tenían guardado «sin IVA» empiezan también con IVA). */
const CLAVE_MODO = 'cfTarifaModoIva';
export const modoGuardado = (): ModoPrecio => {
  try { const v = sessionStorage.getItem(CLAVE_MODO); return v === 'venta' || v === 'coste' ? v : 'iva'; } catch { return 'iva'; }
};
export const guardarModo = (m: ModoPrecio) => { try { sessionStorage.setItem(CLAVE_MODO, m); } catch { /* nada */ } };

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** «sep-26» → «sep 2026»; «2026-09-30» → «30 sep 2026» */
export function mesLargo(m?: string | null): string {
  if (!m) return '';
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(m);
  if (iso) return `${Number(iso[3])} ${MESES[Number(iso[2]) - 1]} ${iso[1]}`;
  const [mm, aa] = m.split('-');
  return `${mm} ${aa ? 2000 + Number(aa) : ''}`.trim();
}

/** Mes de la tarifa reciente (últimos 45 días aprox.): para marcar precios que acaban de cambiar. */
export function esReciente(m?: string | null, hoy = new Date()): boolean {
  if (!m) return false;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(m);
  const i = iso ? Number(iso[2]) - 1 : MESES.indexOf(m.slice(0, 3));
  if (i < 0) return false;
  const f = iso ? new Date(Number(iso[1]), i, Number(iso[3])) : new Date(2000 + Number(m.slice(4)), i, 15);
  return (hoy.getTime() - f.getTime()) / 86400000 < 45;
}

/** Palé que se vende entero (ladrillos): su precio con o sin IVA. */
export const totalEscala = (e: Escala, iva: boolean) => e.total == null ? null : iva ? (e.total_iva ?? Math.round(e.total * 121) / 100) : e.total;

/** Datos de un ladrillo para enseñar: piezas por m² (y lo que sale el m²), peso y piezas del palé. */
export function datosPieza(m: { ud_m2?: number | null; kg_ud?: number | null; ud_pale?: number | null; uso?: string | null;
  pvp?: number | null; pvp_iva?: number | null }, iva = true): { t: string; v: string }[] {
  const out: { t: string; v: string }[] = [];
  const p = iva ? conIva(m) : m.pvp;
  if (m.ud_m2) out.push({ t: 'Por m²', v: `${numES(m.ud_m2, 0, 2)} ud${p != null ? ` · ${eurC(p * m.ud_m2)} el m²` : ''}` });
  if (m.ud_pale) out.push({ t: 'Palé', v: `${numES(m.ud_pale, 0, 0)} ud${m.kg_ud ? ` · ${numES(m.ud_pale * m.kg_ud, 0, 0)} kg` : ''}` });
  if (m.kg_ud) out.push({ t: 'Peso', v: `${numES(m.kg_ud, 0, 3)} kg/ud` });
  if (m.uso) out.push({ t: 'Uso', v: m.uso });
  return out;
}
