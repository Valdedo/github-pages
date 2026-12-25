export interface Document {
  id: number;
  filename: string;
  original_filename: string;
  doc_type: 'pdf' | 'image';
  status: 'uploaded' | 'processing' | 'completed' | 'error';
  error_message?: string;
  supplier_name?: string;
  supplier_id?: number;
  doc_number?: string;
  doc_date?: string;
  pronto_pago_pct?: number;
  // Document stated totals
  base_imponible_doc?: number;
  total_iva_doc?: number;
  total_recargo_doc?: number;
  total_doc?: number;
  // Validation
  total_calculado?: number;
  validacion_ok?: boolean | null;
  validacion_notas?: string; // JSON string with {notas, discrepancias[], diferencia}
  terminado_at?: string | null;
  drive_file_id?: string | null;
  repetido?: boolean; // al subir: ya estaba subido y se devuelve el que había
  drive_url?: string | null;
  drive_carpeta?: string | null;
  drive_pendiente?: boolean | null;
  drive_error?: string | null;
  drive_at?: string | null;
  /** Modelo de IA con el que se leyó la última vez */
  leido_con?: string | null;
  /** Por qué no lo leyó el modelo nuevo (si lo leyó el de siempre) */
  leido_nota?: string | null;
  /** Lo que tardó la última lectura, en segundos */
  leido_segundos?: number | null;
  /** Mientras se lee: por qué paso va */
  lectura_paso?: 'preparando' | 'leyendo' | 'comprobando' | null;
  /** Lo que suelen tardar las lecturas, en segundos (para estimar lo que falta) */
  lectura_media_s?: number | null;
  /** Lo que lleva leyéndose, contado en el servidor (vale aunque se entre a mitad) */
  lectura_lleva_s?: number | null;
  created_at: string;
  updated_at: string;
  articles?: Article[];
}

export interface DocumentListItem {
  id: number;
  original_filename: string;
  status: string;
  supplier_name?: string;
  doc_number?: string;
  doc_date?: string;
  article_count: number;
  terminado_at?: string | null;
  drive_pendiente?: boolean | null;
  /** Cómo va su copia en Drive (null = no aplica: albaranes de antes de que existiera la copia) */
  drive_estado?: 'ok' | 'sin_carpeta' | 'sin_leer' | 'guardando' | 'falta' | null;
  drive_carpeta?: string | null;
  /** Otro albarán del mismo proveedor con el mismo número y fecha (otra hoja o repetido) */
  gemelo_id?: number | null;
  created_at: string;
}

export interface Article {
  id: number;
  document_id: number;
  line_number: number;
  descripcion: string;
  cantidad: number;
  precio_unitario_bruto: number;
  descuento_1?: number;
  descuento_2?: number;
  descuento_3?: number;
  descuento_4?: number;
  coste_neto_unitario: number;
  coste_neto_total: number;
  iva_pct: number;
  recargo_pct?: number;
  margen_pct: number;
  margen_override: boolean;
  pvp_sin_iva: number;
  pvp_con_iva: number;
  /** Precio de venta con IVA puesto a mano («el que ya hay en la tienda»); null = el calculado */
  pvp_fijo?: number | null;
  codigo_proveedor?: string;
  codigo_fabricante?: string;
  ean?: string;
  codigo_principal?: string;
  otros_codigos?: Record<string, string>;
  familia?: string;
  product_info_id?: number;
  created_at: string;
  updated_at: string;
}

export interface CatalogArticle {
  id: number;
  descripcion: string;
  coste_neto_unitario: number;
  pvp_sin_iva: number;
  pvp_con_iva: number;
  margen_pct: number;
  iva_pct: number;
  codigo_principal?: string;
  codigo_proveedor?: string;
  codigo_fabricante?: string;
  ean?: string;
  familia?: string;
  document_id: number;
  supplier_name?: string;
  doc_date?: string;
  doc_number?: string;
}

export interface PriceAlert {
  article_id: number;
  codigo_principal: string;
  descripcion: string;
  coste_anterior: number;
  coste_actual: number;
  pvp_anterior: number;
  pvp_actual: number;
  pct_cambio: number;
  prev_doc_id: number;
  prev_doc_date?: string;
}

export interface MarginTier {
  min_cost: number;
  max_cost: number | null;
  margin_pct: number;
}

export interface AppSettings {
  id: number;
  margin_tiers: MarginTier[];
  rounding_mode: 'standard' | 'psychological' | 'ceil_5cents' | 'ceil_10cents';
  rounding_decimals: number;
  label_columns: number;
  label_rows_per_page: number;
  base_url: string;
  company_name: string;
  updated_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  detection_keywords: string[];
  template_config: Record<string, unknown>;
  created_at: string;
}

export interface ProductInfo {
  id: number;
  codigo_principal: string;
  descripcion: string;
  specs?: Record<string, string>;
  source_url?: string;
  manual_url?: string;
  search_attempted: boolean;
  cached_at?: string;
}

export interface PriceHistoryEntry {
  article_id: number;
  descripcion: string;
  codigo_principal: string;
  precio_unitario_bruto: number;
  coste_neto_unitario: number;
  pvp_con_iva: number;
  pvp_sin_iva: number;
  margen_pct: number;
  cantidad: number;
  document_id: number;
  supplier_name: string;
  doc_date: string | null;
  doc_number: string | null;
  created_at: string;
}

export interface SupplierComparisonEntry {
  supplier_name: string;
  num_compras: number;
  coste_min: number;
  coste_max: number;
  coste_avg: number;
  pvp_min: number;
  pvp_max: number;
  pvp_avg: number;
  ultima_compra: string | null;
  descripcion: string;
}

export interface TopProduct {
  codigo_principal: string;
  descripcion: string;
  num_documentos: number;
  num_lineas: number;
  coste_avg: number;
  pvp_avg: number;
  num_proveedores: number;
}

export type RepairStatus = 'recibida' | 'en_taller' | 'reparada' | 'entregada';

export interface Repair {
  id: number;
  client_name: string;
  client_phone?: string;
  tool_brand?: string;
  tool_model?: string;
  tool_description: string;
  problem_description: string;
  status: RepairStatus;
  estimated_price?: number;
  final_price?: number;
  date_received: string;
  date_sent_to_repair?: string;
  date_repaired?: string;
  date_estimated_return?: string;
  date_returned?: string;
  aviso_at?: string | null;
  notes?: string;
  /** A qué servicio técnico se mandó */
  taller?: string | null;
  created_at: string;
  updated_at: string;
}

export type OrderStatus = 'pendiente' | 'pedido' | 'parcial' | 'recibido' | 'entregado' | 'cancelado';

export interface SupplierOrderLine {
  id: number;
  order_id: number;
  descripcion: string;
  cantidad: number;
  cantidad_recibida: number;
  precio_unitario?: number;
  supplier_name?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface SupplierOrder {
  id: number;
  client_name: string;
  client_phone?: string;
  supplier_id?: number;
  supplier_name?: string;
  order_date: string;
  expected_date?: string;
  received_date?: string;
  aviso_at?: string | null;
  status: OrderStatus;
  notes?: string;
  reference?: string;
  document_id?: number;
  lines: SupplierOrderLine[];
  created_at: string;
  updated_at: string;
}

export interface SupplierOrderListItem {
  id: number;
  client_name: string;
  client_phone?: string;
  supplier_name?: string;
  order_date: string;
  expected_date?: string;
  received_date?: string | null;
  status: OrderStatus;
  reference?: string;
  /** «2 × Llave bola 1" · Racor 32» */
  resumen?: string;
  notes?: string | null;
  aviso_at?: string | null;
  line_count: number;
  lines_received: number;
  created_at: string;
}

export interface DashboardStats {
  /** Los números del menú: lo que le toca hacer a la tienda en cada apartado. */
  menu?: { ventas: number; cargas: number; pedidos: number; reparaciones: number };
  documents: { total: number; processing: number };
  repairs: { recibida: number; en_taller: number; reparada: number; entregada: number; por_avisar?: number; pending: number };
  orders: { pendiente: number; pedido?: number; parcial: number; recibido: number; por_avisar?: number; pending: number };
  recent_documents: Array<{ id: number; original_filename: string; status: string; supplier_name?: string; created_at: string }>;
}

// Firma de albaranes de venta (treyFACT)
export type FirmaStatus = 'pendiente' | 'firmado';

export interface ClientDeliveryNote {
  id: number;
  numero: string;
  fecha?: string | null;          // YYYY-MM-DD
  codigo_cliente?: string | null;
  cliente?: string | null;
  obra?: string | null;
  status: FirmaStatus;
  page_count: number;
  signed_at?: string | null;
  signed_by?: string | null;
  /** Entregado sin firma desde la orden de carga: dónde se dejó. */
  sin_firma?: string | null;
  signer_dni?: string | null;
  nota?: string | null;
  emailed_to?: string | null;
  emailed_at?: string | null;
  importe?: number | null;
  copia_at?: string | null;
  whatsapp_at?: string | null;
  facturado_at?: string | null;
  factura_ref?: string | null;
  backup_at?: string | null;
  reparto_at?: string | null;
  reparto_orden?: number | null;
  carga_id?: number | null;      // orden de carga en la que va
  carga_estado?: 'pendiente' | 'entregada' | null;
  /** La hoja de entrega está firmada pero el albarán cambió después de cargar: la firma no se le pasó sola. */
  firma_entrega?: string | null;
  /** Quién firmó otras veces por este cliente (solo en la ficha del albarán). */
  firmantes?: string[];
  created_at: string;
}

/* ── Recibir mercancía (albaranes de compra, nov. 2026) ── */
export type EstadoCompra = 'nuevo' | 'igual' | 'sube' | 'baja' | 'sin_coste';
export interface CompraAnterior {
  fecha: string; coste: number; pvp: number; cantidad: number;
  doc_id: number; doc_number?: string | null; proveedor?: string | null;
  /** La compró a otro proveedor, no al de este albarán */
  otro_proveedor?: boolean;
}
export interface LineaRecepcion {
  id: number;
  estado: EstadoCompra;
  pct: number | null;
  coste_anterior: number | null;
  pvp_anterior: number | null;
  pvp_cambia: boolean;
  fecha_anterior: string | null;
  proveedor_anterior: string | null;
  compras: number;
  historial: CompraAnterior[];
}
export interface Recepcion {
  resumen: { total: number; nuevo: number; igual: number; sube: number; baja: number; sin_codigo_barras: number; para_etiquetar: number };
  etiquetar: number[];
  lineas: LineaRecepcion[];
}

// Patatas de siembra
export interface PatataLinea { id: number; variedad: string; sacos: number; llevado_at: string | null; cobrado: boolean }
export interface PatataEncargo {
  id: number; campana: number; client_name: string; client_phone: string | null; notes: string | null;
  created_at: string; lineas: PatataLinea[];
}
export interface PatataVariedad { nombre: string; pedidos: number; precio: number | null }
export interface PatatasCampana {
  campana: number; actual: number; campanas: number[]; variedades: PatataVariedad[]; encargos: PatataEncargo[];
}
export interface PatataEncargoIn {
  client_name: string; client_phone?: string; notes?: string; lineas: { variedad: string; sacos: number }[];
}
