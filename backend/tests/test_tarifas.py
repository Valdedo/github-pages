"""Tarifas de proveedor: códigos comodín y artículos repetidos de Zabaleta, y la medida por la que se filtra
una familia (oct. 2026). Datos inventados: el repositorio es público, no van precios reales."""
import json
import pytest

from app.services import tarifas_service as ts

CAB = ["CATEGORÍA", "SUBCATEGORÍA", "ARTÍCULO", "DESCRIPCIÓN", "UD", "Nº COMPRAS", "PRECIO COMPRA ANT.", "FECHA ANT.",
       "PRECIO COMPRA ACTUAL", "FECHA ACT.", "EVOL.", "MÍN. 12 MESES", "AVISO", "MARGEN", "P.V.P. S/IVA", "P.V.P. C/IVA"]


def fila(cat, sub, ref, desc, coste, fecha, margen="40%", pvp="1,00 €", iva="1,20 €"):
    return [cat, sub, ref, desc, "ud", "1", "—", "—", coste, fecha, "—", coste, "", margen, pvp, iva]


def linea(fecha, ref, desc, neto, cat="Fontanería interior", sub="Latón roscado"):
    return [fecha, "600000001", "R-1", "01/01/2026", cat, sub, ref, desc, "1,00", neto, "0%", "0%", neto, neto, "Válida"]


def hojas():
    tarifa = [["TARIFA"], ["sub"], CAB,
              fila("Fontanería interior", "Latón roscado", "AAA1", "MANGUITO DE 16 MM", "2,000 €", "2026-05-15"),
              fila("Fontanería interior", "Latón roscado", "INC", "MANGUITO DE 16 MM", "9,000 €", "2026-06-30"),
              fila("Fontanería interior", "Latón roscado", "VIEJO1", "MAMELON 1/2´ M M", "0,500 €", "2025-03-15"),
              fila("Fontanería interior", "Latón roscado", "30999999", 'MACHON DOBLE LATON 1/2"', "0,600 €", "2026-06-30")]
    detalle = [["Fecha fact."] * 15,
               linea("2026-05-15", "AAA1", "MANGUITO DE 16 MM", "2,000 €"),
               linea("2026-06-15", "INC", "MANGUITO DE 16 MM", "3,000 €"),
               linea("2026-06-30", "INC", "BOYA PLASTICO ROSCADA 1/2", "9,000 €", cat="Ferretería y varios", sub="Varios"),
               linea("2025-03-15", "VIEJO1", "MAMELON 1/2´ M M", "0,500 €"),
               linea("2026-06-30", "30999999", 'MACHON DOBLE LATON 1/2"', "0,600 €")]
    return {"Tarifa": tarifa, "Detalle facturas": detalle}


def test_comodin_separa_cada_articulo(monkeypatch):
    monkeypatch.setattr(ts, "AJUSTES_ZAB", {"comodines": r"^(INC|\$.+)$", "antes": {}, "tambien": {}, "articulos": {}})
    d = ts.leer_zabaleta(hojas())
    refs = {a["ref"]: a for a in d["articulos"]}
    assert "INC" not in refs                           # la fila que mezclaba todo ya no sale
    boya = refs["INC~boya-plastico-roscada-1-2"]       # la boya va sola, con su precio
    assert boya["comodin"] and boya["codigo"] == "INC" and boya["coste"] == 9.0
    assert not any("manguito" in r for r in refs if r.startswith("INC~"))  # el manguito ya está con su código


def test_mismo_articulo_con_codigo_nuevo(monkeypatch):
    monkeypatch.setattr(ts, "AJUSTES_ZAB", {"comodines": r"^(INC|\$.+)$", "antes": {"30999999": ["VIEJO1"]},
                                             "tambien": {}, "articulos": {}})
    d = ts.leer_zabaleta(hojas())
    refs = {a["ref"]: a for a in d["articulos"]}
    assert "VIEJO1" not in refs
    a = refs["30999999"]
    assert a["antes"] == ["VIEJO1"] and a["alias"] == ["VIEJO1"]
    assert a["coste"] == 0.6 and a["precio_ant"] == 0.5 and a["evol"] == 20.0
    assert [l.get("codigo") for l in d["lineas"]["30999999"]] == ["VIEJO1", None]


def test_pvp_como_la_hoja():
    assert ts._pvp_zab(4.25, 40) == (6.0, 7.25)        # 5,95 → 6,00 (a 0,10 € desde 5 €)
    assert ts._pvp_zab(2.99, 25) == (3.75, 4.55)       # 3,7375 → 3,75 (a 0,05 €)
    assert ts._pvp_zab(102.5 / 1.25, 25)[1] == 124.05  # con IVA, a 0,05 €


def test_medida_principal():
    mp = ts.medida_principal
    assert mp("20 × ½″") == ("20", 20.0)
    assert mp('1/2"×16') == ("16", 16.0)               # pieza para tubo con rosca: manda el tubo
    assert mp('3/4"×1/2"') == ('3/4"', 1000.75)        # solo pulgadas: la primera, detrás de los milímetros
    assert mp("Cu 15 → 16") == ("16", 16.0)
    assert mp("50×50") == ("50×50", 50.0)
    assert mp("320×300×95") == (None, None)
    assert mp("400 mm") == ("400 mm", 400.0)
    assert mp(None) == (None, None)


def test_medidas_de_una_pieza():
    md = ts.medidas_de
    assert md('3/4"×1/2"') == ['3/4"', '1/2"']        # la reducción sale también en 1/2"
    assert md("125-110") == ["125", "110"]
    assert md("20 × ½″") == ["20"]                     # pieza con rosca para tubo: solo por el tubo
    assert md("50×50") == ["50×50"]


def test_silva_lee_rollos_y_precios_por_cantidad():
    """Tarifa de mallas de Silva Moreira (datos inventados: el repo es público)."""
    from app.services import tarifas_service as ts
    hojas = {
        "INICIO": [["T"], ["Coste", "Pedido 111.22222 del 01/01/2026"]],
        "TARIFA": [["T"], ["Margen tarifa:", "35%"], [], ["Código", "Familia", "Gama"],
                   ["A1", "Malla anudada ligera", "Gama X", "100", "8", "15", "100", "X 8-100-15 100m", "10",
                    "10,00 €", "ene-26", "35%", "13,50 €", "16,35 €", "0,14 €", "12,50 €", "15,15 €", "11,50 €", "13,90 €", "25%", "15%"],
                   ["A2", "Malla anudada ligera", "Gama X", "120", "9", "15", "100", "X 9-120-15 100m", "10",
                    "1.000,00 €", "ene-26", "35%", "1.350,00 €", "1.633,50 €", "", "", "", "", ""]],
    }
    d = ts.leer_silva(hojas)
    a, b = d["articulos"]
    assert a["medida_c"] == "100/8/15" and a["tipo"] == "Rollo de 100 m" and a["metros"] == 100
    assert a["coste"] == 10 and a["pvp"] == 13.5 and a["margen"] == 35
    assert a["escalas"] == [
        {"nombre": "Desde 5 rollos", "pvp": 12.5, "pvp_iva": 15.15, "margen": 25.0},
        {"nombre": "Palé completo (10 rollos)", "pvp": 11.5, "pvp_iva": 13.9, "margen": 15.0}]
    assert b["coste"] == 1000 and b["escalas"] is None
    assert d["lineas"]["A1"][0]["factura"] == "111.22222" and d["lineas"]["A1"][0]["fecha"] == "2026-01-01"
    grupos = ts._grupos_sub(d["articulos"], d["orden_grupos"]["Malla anudada ligera"])
    assert [m["valor"] for m in grupos[0]["medidas"]] == ["100/8/15", "120/9/15"]
    assert grupos[0]["medidas"][0]["escalas"][1]["pvp"] == 11.5 and "escalas" not in grupos[0]["medidas"][1]


# ── Construdeco: Pladur y Dinak (datos inventados) ────────────────────────
from app.services import construdeco as cd


def _pladur(*filas):
    cab = ["CATEGORÍA", "CÓDIGO", "DESCRIPCIÓN", "UNIDAD", "P. COMPRA (€)", "P. VENTA S/IVA (€)", "MARGEN", "ÚLTIMO ALBARÁN", "NOTAS"]
    return {"TARIFA": [["TARIFA DE PRECIOS"] + [""] * 8, cab, *filas]}


def test_pladur_secciones_medidas_y_notas():
    h = _pladur(
        ["▌ PLACAS"] + [""] * 8,
        ["", "111", "PD-PLADUR N 13X1200X2500 BA", "UD", "10,0000 €", "11,50 €", "15%", "02/03/2026", "Anterior: 9,00€ (ene 2026) → +11%"],
        ["", "112", "PD-PLADUR N 13X1200X2000 BA", "UD", "8,0000 €", "9,20 €", "15%", "02/03/2026", "Anterior: 20,00€ (jun 2024) → -6%"],
        ["▌ PERFILERÍA"] + [""] * 8,
        ["", "—", "PD-MONTANTE 70/35 Z1  L=3000", "UD", "3,0000 €", "3,60 €", "20%", "01/02/2026", ""],
        ["▌ ACCESORIOS"] + [""] * 8,
        ["", "113", "PD-CAJA TORN PM 3,9X25 CAJA 1000UDS", "UD", "7,0000 €", "9,10 €", "30%", "01/02/2026", ""],
        ["LEYENDA: fondo amarillo"] + [""] * 8,
    )
    d = cd.leer_pladur(h)
    a = {x["descripcion"]: x for x in d["articulos"]}
    assert len(a) == 4
    placa = a["PD-PLADUR N 13X1200X2500 BA"]
    assert (placa["categoria"], placa["subcategoria"], placa["tipo"], placa["medida_c"]) == ("Placas", "Estándar", "Pladur N 13 mm", "1200×2500")
    assert placa["precio_ant"] == 9.0 and placa["fecha_ant"] == "ene-26" and placa["evol"] == 11.1 and placa["pvp_iva"] == 13.92
    # Una nota que no cuadra con el precio (copiada de otra fila) no se usa
    assert a["PD-PLADUR N 13X1200X2000 BA"]["precio_ant"] is None and d["notas_mal"] == 1
    m = a["PD-MONTANTE 70/35 Z1  L=3000"]
    assert m["codigo"] is None and m["ref"].startswith("PD~") and m["medida_c"] == "70/35" and m["categoria"] == "Perfilería"
    t = a["PD-CAJA TORN PM 3,9X25 CAJA 1000UDS"]
    assert t["subcategoria"] == "Tornillos" and t["medida_c"] == "25 mm · caja 1000"


def _dinak(*filas, meses=("May-24", "Feb-26")):
    cab = ["Referencia\nCONSTRUDECO", "Descripción del Producto", "Diám.\n(mm)", "Código\nDINAK", *meses,
           "Último P.\nCompra (€)", "Var. %", "Tarifa\nOficial (€)", "P.Venta\n(€)"]
    return {"TARIFA DINAK": [["TARIFA DINAK"], ["IDENTIFICACIÓN", "", "", "", "HISTORIAL"], cab, *filas]}


def test_dinak_historial_por_meses_y_codigos_repetidos():
    h = _dinak(
        ["  CHIMENEA DOBLE PARED (DP) — DIÁMETRO 150 mm  |  Sistema inox", "", "", "", "", "", "", "", "", ""],
        ["X1", "Módulo Recto 150×1000 mm DP", "150", "X1", "10,00 €", "12,00 €", "12,00 €", "+20,0%", "30,00 €", "16,00 €"],
        ["X2a", "Tubo 150×1000 mm DP", "150", "X2", "9,00 €", "", "9,00 €", "", "", "12,00 €"],
        ["X2b", "Codo 45° D150 DP", "150", "X2", "", "11,00 €", "11,00 €", "", "", "14,67 €"],
        ["X3", "", "", "", "", "", "", "", "", ""],
        ["  CHIMENEA SIMPLE PARED (SW) — DIÁMETRO 120 mm", "", "", "", "", "", "", "", "", ""],
        ["X4", "Módulo Recto 120×1000 mm SW", "120", "X4", "", "5,00 €", "5,00 €", "", "", "6,67 €"],
    )
    d = cd.leer_dinak(h)
    a = {x["ref"]: x for x in d["articulos"]}
    assert d["incompletas"] == ["X3"]
    t = a["X1"]
    assert (t["categoria"], t["subcategoria"], t["tipo"], t["medida_c"]) == ("Chimenea doble pared", "Tubos", "Tubo recto 1 m", "Ø150")
    assert [x["fecha"] for x in t["hist"]] == ["may-24", "feb-26"] and t["evol"] == 20.0 and t["pvp_fab"] == 30.0
    assert t["margen"] == 33.3 and t["pvp_iva"] == 19.36
    # El mismo código Dinak en dos filas: se queda la del precio más reciente y la otra referencia busca la misma
    assert "X2a" not in a and "X2a" in a["X2b"]["alias"]
    assert a["X4"]["categoria"] == "Chimenea simple pared" and a["X4"]["nombre"] == "Tubo recto 1 m Ø120 simple pared"


def test_dinak_columna_de_mes_nueva():
    h = _dinak(["Y1", "Abrazadera de Unión D200 DP", "200", "Y1", "4,00 €", "4,40 €", "4,60 €", "4,60 €", "+15,0%", "", "6,13 €"],
               meses=("May-24", "Feb-26", "Oct-26"))
    a = cd.leer_dinak(h)["articulos"][0]
    assert a["fecha"] == "oct-26" and a["precio"] == 4.6 and a["precio_ant"] == 4.4 and a["tipo"] == "Abrazadera de unión"


def test_ladrillos_lee_por_nombre_de_columna():
    """Tarifa de ladrillos (datos inventados: el repo es público). Las columnas se buscan por su nombre,
    se vende por unidad y el palé completo va como precio por cantidad."""
    from app.services import tarifas_service as ts
    cab = ["Código", "Familia", "Grupo", "Producto", "Medidas (cm)", "Uso", "Ud/m²", "Kg/ud", "Ud/palé",
           "Se compra por", "Coste (€)", "Fecha", "Pedido", "Coste anterior (€)", "Fecha anterior", "PVP/ud",
           "PVP/ud con IVA", "Margen ud", "PVP palé", "PVP palé con IVA", "Coste palé", "Margen palé", "PVP/m² con IVA", "Notas"]
    hojas = {"TARIFA": [
        ["TARIFA"], ["sub"], [], cab,
        ["B2", "Ladrillo hueco", "Formato 24 cm", "Ladrillo B", "24×11,5×8", "", "32,00", "2,000", "100", "centena",
         "10,00 €", "02/02/2026", "", "8,00 €", "01/01/2025", "0,15 €", "0,182 €", "50,0%", "11,00 €", "", "", "", "", ""],
        ["A1", "Ladrillo hueco", "Formato 24 cm", "Ladrillo A", "24×11,5×4", "Ahorro mortero", "32,00", "1,000", "200", "centena",
         "5,00 €", "02/02/2026", "P-1", "", "", "0,10 €", "", "", "12,00 €", "", "", "", "",
         "Precio a confirmar: coste antiguo."],
        ["PAL", "Palé de madera", "", "Palé", "", "", "", "", "", "ud", "4,00 €", "02/02/2026", "P-1", "", "", "4,00 €"],
        [], ["Leyenda: notas al pie"],
    ]}
    d = ts.leer_ladrillos(hojas)
    b, a, p = d["articulos"]
    assert b["descripcion"] == "Ladrillo B · 24×11,5×8 cm" and b["coste"] == 0.1 and b["ud_compra"] == "centena"
    assert b["pvp"] == 0.15 and b["pvp_iva"] == 0.1815 and b["margen"] == 50.0 and b["evol"] == 25.0
    assert b["escalas"] == [{"nombre": "Palé completo (100 ud)", "cantidad": 100, "pvp": 0.11, "pvp_iva": 0.1331,
                             "total": 11.0, "total_iva": 13.31, "margen": 10.0}]
    assert b["ud_m2"] == 32 and b["kg_ud"] == 2 and b["ud_pale"] == 100
    assert a["nota"] == "Precio a confirmar" and a["uso"] == "Ahorro mortero" and a["escalas"][0]["margen"] == 20.0
    assert p["ud_compra"] == "ud" and p["coste"] == 4 and p["escalas"] is None and p["margen"] == 0
    assert [l["precio"] for l in d["lineas"]["B2"]] == [8.0, 10.0] and d["lineas"]["B2"][1]["factura"] == ""
    assert d["orden_familias"] == ["Ladrillo hueco", "Palé de madera"]
    # En la familia se queda el orden de la hoja (B antes que A), no el alfabético
    grupos = ts._grupos_sub([x for x in d["articulos"] if x["categoria"] == "Ladrillo hueco"], d["orden_grupos"]["Ladrillo hueco"], False)
    assert [m["ref"] for m in grupos[0]["medidas"]] == ["B2", "A1"]
    assert grupos[0]["medidas"][0]["ud_pale"] == 100 and grupos[0]["medidas"][1]["uso"] == "Ahorro mortero"


# ── Bombonas de gas (oct. 2026): solo PVP con IVA, en el orden de la hoja (precios inventados) ──
from app.services import gas


def _hoja_gas():
    return {"TARIFA": [
        ["Bombonas de gas · precio de venta al público con IVA", "", "", "", ""],
        ["", "", "", "", ""],
        ["Familia", "Grupo", "Artículo", "PVP con IVA", "Sin IVA (para TreyFACT)"],
        ["Butano y propano", "Marca A", "Butano A", "12,10 €", "10,0000 €"],
        ["Butano y propano", "Marca A", "Propano A", "24,20 €", "20,0000 €"],
        ["Butano y propano", "Marca A", "Ligera A", "36,30 €", "30,0000 €"],
        ["Butano y propano", "Casco vacío", "Casco vacío bombona", "1.210,00 €", ""],
        ["", "", "", "", ""],
        ["Bombonas camping", "Cargas", "Carga grande azul", "8 €", ""],
    ]}


def test_gas_lee_precios_con_iva_y_orden():
    d = gas.leer(_hoja_gas())
    arts = d["articulos"]
    assert [a["descripcion"] for a in arts] == ["Butano A", "Propano A", "Ligera A", "Casco vacío bombona", "Carga grande azul"]
    assert d["orden_familias"] == ["Butano y propano", "Bombonas camping"]
    assert d["orden_grupos"]["Butano y propano"] == ["Marca A", "Casco vacío"]
    a = arts[0]
    assert a["pvp_iva"] == 12.10 and a["pvp"] == 10.0 and a["coste"] is None and a["solo_pvp"]
    assert arts[3]["pvp_iva"] == 1210.0 and arts[4]["pvp_iva"] == 8.0
    # Sin la fila de títulos no sale nada (la app avisa de que la hoja vino con otro formato)
    assert gas.leer({"Hoja 1": [["a", "b"]]})["articulos"] == []


def test_gas_grupos_en_el_orden_de_la_hoja():
    d = gas.leer(_hoja_gas())
    arts = [a for a in d["articulos"] if a["categoria"] == "Butano y propano"]
    gs = ts._grupos_sub(arts, d["orden_grupos"]["Butano y propano"], not d.get("orden_hoja"))
    assert [g["seccion"] for g in gs] == ["Marca A", "Casco vacío"]
    assert [m["descripcion"] for m in gs[0]["medidas"]] == ["Butano A", "Propano A", "Ligera A"]  # no por orden alfabético
    assert gs[0]["medidas"][0]["solo_pvp"] is True


def _pedidos(*lineas):
    cab = ["Fecha", "Documento", "Tipo", "Tarifa", "Código", "Descripción", "Ud", "Cantidad", "Precio neto (€)",
           "Importe (€)", "ID PDF", "Observaciones"]
    return {cd.PEDIDOS + "Hoja 1": [cab, *[list(l) for l in lineas]]}


def test_pladur_con_pedidos_evolucion_pdf_y_presupuesto():
    h = _pladur(
        ["▌ PLACAS"] + [""] * 8,
        ["", "111", "PD-PLADUR N 13X1200X2500 BA", "UD", "10,0000 €", "11,50 €", "15%", "02/03/2026", ""],
        ["▌ PERFILERÍA"] + [""] * 8,
        ["", "—", "PD-PERFIL PRIMARIO UNIVERSAL 24×38×3600", "UD", "3,0000 €", "3,60 €", "20%", "16/03/2024",
         "Precio del presupuesto R1 (16/03/2024): no se ha comprado"],
    )
    h.update(_pedidos(
        ["10/01/2025", "P-1", "Compra", "Pladur", "111", "PD-PLADUR N 13X1200X2500 BA", "UD", "10", "9,00", "90", "PDF1", ""],
        ["05/05/2025", "P-2", "Compra", "Pladur", "111", "PD-PLADUR N 13X1200X2500 BA", "UD", "5", "9,0010", "45", "PDF2", ""],
        ["02/03/2026", "P-3", "Compra", "Pladur", "111", "PD-PLADUR N 13X1200X2500 BA", "UD", "8", "10,00", "80", "PDF3", ""],
        ["03/03/2026", "D-1", "Devolución", "Pladur", "111", "PD-PLADUR N 13X1200X2500 BA", "UD", "-1", "10,00", "-10", "PDF4", ""],
        ["16/03/2024", "R1", "Presupuesto", "Pladur", "", "PD-PERFIL PRIMARIO UNIVERSAL 24X38X3600", "UD", "24", "3,00", "72", "PDF5", ""],
        ["01/01/2026", "N-1", "Compra", "Dinak", "111", "NAK-OTRA COSA", "UD", "1", "50,00", "50", "PDF6", ""],
    ))
    d = cd.leer_pladur(h)
    a = {x["descripcion"][:20]: x for x in d["articulos"]}
    placa = a["PD-PLADUR N 13X1200X"]
    ls = d["lineas"][placa["ref"]]
    # Solo las compras de Pladur (ni la devolución ni la línea de Dinak con el mismo código)
    assert [l["factura"] for l in ls] == ["P-1", "P-2", "P-3"] and ls[-1]["pdf"] == "PDF3" and ls[-1]["tipo"] == "Pedido"
    # El precio anterior es el último distinto (9,0010 de mayo; 9,00 y 9,001 son el mismo precio)
    assert placa["precio_ant"] == 9.001 and placa["fecha_ant"] == "2025-05-05" and placa["evol"] == 11.1
    perfil = a["PD-PERFIL PRIMARIO U"]  # sin código: por la descripción, y es un presupuesto
    lp = d["lineas"][perfil["ref"]]
    assert [l["tipo"] for l in lp] == ["Presupuesto"] and perfil["apunte"].startswith("Precio del presupuesto")


def test_dinak_con_pedidos_codigo_mal_puesto_y_precio_viejo():
    h = _dinak(
        ["  CHIMENEA DOBLE PARED (DP) — DIÁMETRO 200 mm  |  Sistema inox", "", "", "", "", "", "", "", "", ""],
        ["Z1", "Sombrerete Antilluvia D200 AISI-304/316", "200", "Z1", "60,00 €", "", "60,00 €", "", "", "80,00 €"],
        ["Z2", "Sombrerete Antiviento Inox D150 DP AISI-316", "150", "Z2B", "", "50,00 €", "50,00 €", "", "", "66,67 €"],
    )
    h.update(_pedidos(
        ["14/05/2024", "A", "Compra", "Dinak", "Z1B", "NAK-SOMBRERETE ANTILLUVIA D200 AISI-304/316", "UD", "1", "60,00", "60", "PA", ""],
        ["18/06/2025", "B", "Compra", "Dinak", "Z1B", "NAK-SOMBRERETE ANTILLUVIA D200 AISI-304/316", "UD", "1", "68,00", "68", "PB", ""],
        ["29/01/2026", "C", "Compra", "Dinak", "Z2", "NAK-SOMBRERETE ANTIVIENTO INOX D150 DP AISI-316", "UD", "1", "50,00", "50", "PC", ""],
        ["01/08/2025", "D", "Compra", "Dinak", "Z2B", "NAK-SOMBRERETE ANTILLUVIA DP30 316L/304 150", "UD", "1", "48,00", "48", "PD", ""],
    ))
    d = cd.leer_dinak(h)
    a = {x["ref"]: x for x in d["articulos"]}
    # Z1: en la hoja con un código que no sale en los pedidos → se encuentra por la descripción y se avisa
    assert [l["factura"] for l in d["lineas"]["Z1"]] == ["A", "B"] and d["lineas"]["Z1"][-1]["codigo"] == "Z1B"
    assert a["Z1"]["nota"] == "Revisar precio" and "Z1B" in a["Z1"]["apunte"] and "68,00 €" in a["Z1"]["apunte"]
    # Z2: la referencia de Construdeco manda; el código Dinak de la hoja es el de otra pieza (Z2B)
    assert [l["factura"] for l in d["lineas"]["Z2"]] == ["C"] and a["Z2"]["fecha"] == "2026-01-29"
    assert "Z2" in a["Z2"]["apunte"] and "Z2B" in a["Z2"]["apunte"] and a["Z2"]["nota"] is None


def test_gas_foto_de_cada_bombona():
    assert gas.foto("Repsol", "Butano Repsol") == "/catalogo/gas/repsol-butano.webp"
    assert gas.foto("Cepsa", "Ligera Cepsa") == "/catalogo/gas/cepsa-ligera.webp"
    assert gas.foto("Casco vacío", "Casco vacío bombona de butano") == "/catalogo/gas/repsol-butano.webp"
    assert gas.foto("Cargas", "Carga pequeña azul") == "/catalogo/gas/campingaz-pequena.webp"
    assert gas.foto("Envase + carga", "Envase + carga grande roja") == "/catalogo/gas/roja-grande.webp"
    assert gas.foto("Envases", "Envase 0,5 kg") == "/catalogo/gas/roja-pequena.webp"
    assert gas.foto("Otros", "Regulador") is None


# ── Hojas de la tienda: morteros y piensos (17/10/2026), con el lector común (datos inventados) ──
from app.services import hoja_tienda, morteros, piensos


def _hoja_piensos():
    return {"TARIFA": [
        ["Piensos y agrícola · precio de venta al público con IVA"], [""],
        ["Familia", "Grupo", "Artículo", "Formato", "PVP con IVA", "IVA", "Sin IVA (para TreyFACT)", "Código", "Nota"],
        ["Piensos", "Gallinas", "Pienso ponedoras", "Saco 10 kg", "11,00 €", "10", "10,0000 €", "'.000123", ""],
        ["Piensos", "Gallinas", "Pienso ponedoras", "Saco 25 kg", "22,00 €", "10 %", "", ".000124", "A Juan, 21 €"],
        ["Piensos", "Otros animales", "Mezcla Kovita", "Saco 25 kg", "5,50 €", "", "", "", ""],
        ["Huerta y otros", "Huerta", "Patata de consumo", "Saco 25 kg", "10,40 €", "4", "", "", ""],
    ]}


def test_piensos_iva_de_cada_fila_y_mismo_nombre_en_dos_formatos():
    d = piensos.leer(_hoja_piensos())
    a = {x["ref"]: x for x in d["articulos"]}
    assert len(a) == 4  # mismo nombre, distinto saco: dos artículos
    p10, p25 = a["pi-gallinas-pienso-ponedoras-saco-10-kg"], a["pi-gallinas-pienso-ponedoras-saco-25-kg"]
    assert p10["pvp_iva"] == 11.0 and p10["pvp"] == 10.0 and p10["iva"] == 10
    assert p10["codigo"] == ".000123" and p10["formato"] == "Saco 10 kg" and p10["ud_venta"] == "saco"
    assert p25["apunte"] == "A Juan, 21 €" and p25["solo_pvp"] is True
    assert a["pi-otros-animales-mezcla-kovita-saco-25-kg"]["iva"] == 10  # vacío: el de los piensos
    pat = a["pi-huerta-patata-de-consumo-saco-25-kg"]
    assert pat["iva"] == 4 and pat["pvp"] == 10.0 and pat["foto"] == "/catalogo/pi/patata.webp"
    assert p10["foto"] == "/catalogo/pi/gallina.webp"  # «Pienso ponedoras»: sin foto de marca, el dibujo
    assert "10 %" in p10["origen"]
    assert d["orden_familias"] == ["Piensos", "Huerta y otros"]
    assert d["orden_grupos"]["Piensos"] == ["Gallinas", "Otros animales"]


def test_piensos_foto_por_nombre_y_si_no_por_grupo():
    f = lambda gru, art: piensos.foto("Piensos", gru, art, "")
    assert f("Grano", "Salvado de trigo") == "/catalogo/pi/trigo.webp"
    assert f("Otros", "Sal") == "/catalogo/pi/sal.webp"
    assert f("Grano", "Salvado") == "/catalogo/pi/trigo.webp"  # «sal» no es «salvado»
    assert f("Perros y gatos", "Kilate gatos mix") == "/catalogo/pi/gato.webp"
    assert f("Perros y gatos", "Pienso perros (saco azul)") == "/catalogo/pi/perro.webp"
    assert f("Perros y gatos", "Kilate mantenimiento") == "/catalogo/pi/fotos/kilate-mantenimiento.webp"
    assert f("Vacas y terneros", "Kovital engorde") == "/catalogo/pi/fotos/kovital.webp"
    assert f("Ovejas y cabras", "Lactación ovejas") == "/catalogo/pi/oveja.webp"
    assert f("Pollos", "Arranque Tradición") == "/catalogo/pi/fotos/arranque-tradicion.webp"
    assert f("Gallinas", "Mezcla gallinas") == "/catalogo/pi/mezcla.webp"


def test_morteros_iva_21_y_coste_si_la_hoja_lo_trae():
    hojas = {"TARIFA": [
        ["Familia", "Grupo", "Artículo", "Formato", "PVP con IVA", "Sin IVA", "Coste", "Fecha coste", "Factura", "PDF"],
        ["Cementos y morteros", "Cemento y hormigón", "Cemento gris", "Saco 35 kg", "12,10 €", "", "5,00 €", "02/09/2026", "F-1", "abc123"],
        ["Cemento cola y juntas", "Juntas", "Junta blanca", "Bolsa 3 kg", "6,05 €", "", "", "", "", ""],
    ]}
    d = morteros.leer(hojas)
    cem, jun = d["articulos"]
    assert cem["pvp"] == 10.0 and cem["coste"] == 5.0 and cem["margen"] == 100.0 and cem["solo_pvp"] is False
    assert cem["fecha"] == "2026-09-02" and d["lineas"][cem["ref"]][0]["pdf"] == "abc123"
    assert cem["foto"] is None or cem["foto"].startswith("/catalogo/mor/")
    assert jun["pvp"] == 5.0 and jun["solo_pvp"] is True and jun["ud_venta"] == "bolsa"
    assert jun["foto"] == "/catalogo/mor/junta-blanca.webp"
    assert morteros.foto("", "Cemento y hormigón", "Árido a granel", "6 paladas") == "/catalogo/pi/arido.webp"


def test_hoja_tienda_numeros():
    assert hoja_tienda.num("1.234,56 €") == 1234.56 and hoja_tienda.num("10 %") == 10 and hoja_tienda.num("") is None


def test_morteros_iva_aparte():
    hojas = {"TARIFA": [
        ["Familia", "Grupo", "Artículo", "Formato", "PVP", "IVA aparte", "Sin IVA", "Coste sin IVA"],
        ["Cementos y morteros", "Morteros", "Enlucido gris", "Saco 25 kg", "5,50 €", "Sí", "", "4,40 €"],
        ["Cementos y morteros", "Morteros", "Revoque", "Saco 25 kg", "6,05 €", "", "", ""],
    ]}
    enl, rev = morteros.leer(hojas)["articulos"]
    assert enl["pvp"] == 5.5 and enl["pvp_iva"] == 6.66 and enl["iva"] == 21 and enl["iva_aparte"] is True
    assert enl["margen"] == 25.0 and "+ IVA" in enl["origen"]
    assert rev["pvp"] == 5.0 and rev["pvp_iva"] == 6.05 and "iva_aparte" not in rev


def test_para_que_sirve_por_palabras_y_columna_de_la_hoja(tmp_path, monkeypatch):
    from app.services import fichas_producto
    (tmp_path / "fichas_morteros.json").write_text(json.dumps({"productos": [
        {"clave": "cola-blanca", "palabras": [["cola", "blanc"]], "uso": "Pegar azulejo.", "datos": [["Tipo", "C1"]],
         "consejo": "No por debajo de 5 °C.", "fuente": "https://ejemplo.es/ficha.pdf"},
        {"clave": "cola", "palabras": [["cola"]], "uso": "Pegar.", "datos": []},
        {"clave": "sal", "palabras": [["sal"]], "uso": "Sal.", "datos": []},
    ]}), encoding="utf-8")
    monkeypatch.setattr(fichas_producto, "DATOS", tmp_path)
    fichas_producto._productos.cache_clear()
    try:
        hojas = {"TARIFA": [
            ["Familia", "Grupo", "Artículo", "Formato", "PVP con IVA", "Para qué sirve"],
            ["Cemento cola", "Cola", "Cola Blanca", "Saco 25 kg", "12,10 €", ""],
            ["Cemento cola", "Cola", "Cola gris", "Saco 25 kg", "10,10 €", "Lo de la hoja manda."],
            ["Cemento cola", "Cola", "Salvado", "Saco 25 kg", "10,10 €", ""],
            ["Cemento cola", "Cola", "Junta", "Bolsa 3 kg", "6,05 €", ""],
        ]}
        bla, gri, salv, jun = hoja_tienda.leer(hojas, "mor", fichas="morteros")["articulos"]
        assert bla["producto"] == {"uso": "Pegar azulejo.", "datos": [["Tipo", "C1"]], "consejo": "No por debajo de 5 °C.",
                                   "fuente": "https://ejemplo.es/ficha.pdf"}  # «blanc» casa con «blanca», gana el primero
        assert gri["producto"]["uso"] == "Lo de la hoja manda."  # la columna de la hoja manda sobre el archivo
        assert "producto" not in salv  # «sal» (menos de 4 letras) tiene que ser la palabra entera
        assert "producto" not in jun
        assert fichas_producto.buscar("no-existe", "Cola blanca") is None
    finally:
        fichas_producto._productos.cache_clear()


def test_piensos_ocultos_a_manolo(monkeypatch):
    """Manolo (rol consulta) no ve la tarifa de piensos: ni en la lista ni abriéndola (Andrés, 20/10/2026)."""
    from fastapi import HTTPException
    from types import SimpleNamespace
    from app.api import tarifas as api
    monkeypatch.setattr(api.acc, "config", lambda: True)
    pide = lambda rol: SimpleNamespace(state=SimpleNamespace(rol=rol))
    assert ts.oculta("piensos", "consulta") and not ts.oculta("piensos", "tienda") and not ts.oculta("gas", "consulta")
    with pytest.raises(HTTPException) as e:
        api._prov("piensos", pide("consulta"))
    assert e.value.status_code == 404
    assert api._prov("piensos", pide("tienda")) == "piensos"
    assert api._prov("gas", pide("consulta")) == "gas"
    monkeypatch.setattr(ts, "copia", lambda db, prov, forzar=False: (_ for _ in ()).throw(RuntimeError("sin Drive")))
    sin = SimpleNamespace(get=lambda *a: None)
    assert "piensos" not in [t["id"] for t in ts.resumen(sin, en_pruebas=False, rol="consulta")]
    assert "piensos" in [t["id"] for t in ts.resumen(sin, en_pruebas=False, rol="tienda")]


# ── Inyectometal (21/10/2026): la hoja hace las cuentas; el lector saca el tipo de pieza y la medida ──
def test_inyectometal_tipo_medida_y_compra():
    from app.services import inyectometal as iy
    cab = ["Grupo (cód.)", "Familia", "Grupo", "Código", "EAN", "Descripción", "Precio tarifa M26", "Dto. %", "Coste neto",
           "Margen %", "PVP con IVA", "PVP sin IVA", "Última compra", "Pagado entonces (ud.)", "Evol. coste %", "Aviso", "",
           "Grupo (cód.)", "Familia", "Grupo"]
    filas = [["TARIFA INYECTOMETAL"], ["Familia", "Margen %"], ["Latón roscado", "40"], ["Dto. 2 % (todas)", "5"], cab,
             ["LR6", "Latón roscado", "Codos y curvas", "1001", "8400000000001", "CODO LATON H-H 1 1/4", "10", "60",
              "4,462", "40", "7,6", "6,281", "", "", "", "", "", "LR6", "Latón roscado", "Codos y curvas"],
             ["LR6", "Latón roscado", "Codos y curvas", "1002", "", "CODO LATON M-H 1/2 CROMO", "2", "60",
              "0,8924", "40", "1,55", "1,281", "02/10/2025 · fra. 2025/A/1", "0,7", "27,5", "", ""],
             ["LR3", "Latón roscado", "Racores marsella", "1003", "", "RACOR MARSELLA M1/2-H3/4", "1", "10",
              "0,8924", "40", "1,55", "1,281", "", "", "", "", ""],
             ["CF4", "Conexiones flexibles", "Acero inoxidable", "1004", "", "CONEXION ACERO INOXIDABLE M3/8-H 3/8 75 CM",
              "3", "10", "2,6772", "40", "4,55", "3,7603", "", "", "", "", ""]]
    d = iy.leer({"Hoja 1": filas})
    a = {x["ref"]: x for x in d["articulos"]}
    assert a["1001"]["tipo"] == "Codo latón H-H" and a["1001"]["medida_c"] == "1¼″"
    assert a["1001"]["pvp_iva"] == 7.6 and a["1001"]["pvp_fab"] == 10          # catálogo: su PVP de tarifa
    assert "60 % + 5 %" in a["1001"]["origen"] and "− 5 %" in a["1001"]["apunte"]
    assert a["1002"]["tipo"] == "Codo latón M-H cromado" and a["1002"]["medida_c"] == "½″"
    assert a["1002"]["precio_ant"] == 0.7 and a["1002"]["fecha_ant"] == "2025-10-02"
    assert d["lineas"]["1002"][0]["factura"] == "2025/A/1"
    assert a["1003"]["tipo"] == "Racor marsella M-H" and a["1003"]["medida_c"] == "½″ × ¾″"
    assert a["1003"]["pvp_fab"] is None                                            # netos: no es un PVP
    assert a["1004"]["tipo"] == "Conexión acero inoxidable M-H" and a["1004"]["medida_c"] == "⅜″ × ⅜″ · 75 cm"
    assert d["orden_familias"] == ["Latón roscado", "Conexiones flexibles"]


# ── Mallas y alambres de El Sabio y forrajes (13/11/2026; datos inventados) ──
from app.services import sabio


def _hoja_sabio():
    return {"Hoja 1": [
        ["Mallas y alambres · El Sabio"], [""],
        ["Familia", "Grupo", "Artículo", "Medida", "Formato", "PVP con IVA", "Rollo entero (con IVA)", "Rollo de", "IVA", "Código",
         "Coste sin IVA", "Coste del rollo", "Fecha coste", "Factura", "Proveedor", "Nota"],
        ["Mallas metálicas", "Gallinero (triple torsión)", "Gallinero 51 mm", "50 cm alto", "Por metro", "1,21", "60,50", "50 m", "21",
         "100001", "0,5", "25", "13/11/2026", "Tarifa El Sabio (extranet)", "El Sabio", ""],
        ["Mallas metálicas", "Gallinero (triple torsión)", "Gallinero 51 mm", "100 cm alto", "Por metro", "2,42", "121", "50 m", "21",
         "100002", "1", "50", "13/11/2026", "Tarifa El Sabio (extranet)", "El Sabio", ""],
        ["Alambre", "Alambre galvanizado", "Rollo de 40 kg", "N.º 12 · 1,8 mm", "Por kilo", "3,63", "", "", "21", "100003",
         "2", "80", "13/11/2026", "Tarifa El Sabio (extranet)", "El Sabio", ""],
        ["Alambre", "Alambre galvanizado", "Rollo de 5 kg", "N.º 12 · 1,8 mm", "Rollo 5 kg", "12,10", "", "", "21", "100004",
         "5", "5", "13/11/2026", "Tarifa El Sabio (extranet)", "El Sabio", ""],
    ]}


def test_sabio_por_metro_y_rollo_entero():
    a = sabio.leer(_hoja_sabio())["articulos"]
    g50, g100, kilo, rollo5 = a
    assert g50["ud_venta"] == "m" and g50["pvp"] == 1.0 and g50["coste"] == 0.5 and g50["margen"] == 100.0
    assert g50["tipo"] == "Gallinero 51 mm" and g50["medida_c"] == "50 cm alto" and g50["ref"] != g100["ref"]
    r = g50["escalas"][0]
    assert r["nombre"] == "Rollo 50 m" and r["cantidad"] == 50 and r["total_iva"] == 60.5 and r["total"] == 50.0 and r["margen"] == 100.0
    assert g50["escalas_suelto"] == "Por metro" and "al corte" in g50["escalas_nota"]
    assert g50["foto"] == "/catalogo/sab/triple-torsion.webp"
    assert kilo["ud_venta"] == "kg" and not kilo.get("escalas")
    assert rollo5["ud_venta"] == "rollo" and rollo5["pvp"] == 10.0


def test_sabio_misma_pieza_en_varias_medidas_va_en_una_linea():
    d = sabio.leer(_hoja_sabio())
    from app.services import tarifas_service as ts
    gr = ts._grupos_sub([x for x in d["articulos"] if x["categoria"] == "Mallas metálicas"], None, False)
    assert gr[0]["titulo"] == "Gallinero 51 mm" and len(gr[0]["medidas"]) == 2


def test_sabio_equivalencia_del_alambre():
    kilo = sabio.leer(_hoja_sabio())["articulos"][2]
    datos = dict(kilo["producto"]["datos"])
    assert datos["N.º de París"] == "12" and datos["Diámetro"] == "1,8 mm" and datos["Metros por kilo"] == "50,4 m"
    assert datos["Metros del rollo de 40 kg"] == "unos 2.016 m"
    assert kilo["foto"] == "/catalogo/sab/alambre-galvanizado.webp"
    assert sabio.equivalencia("Malla plástica 12×12", "Rollo 30 m") is None


def test_forrajes_en_piensos():
    f = lambda gru, art, fmt: piensos.foto("Forrajes", gru, art, fmt)
    assert f("Paca pequeña", "Paca pequeña de paja", "Paca pequeña") == "/catalogo/pi/fotos/paca-pequena-paja.webp"
    assert f("Paca pequeña", "Paca pequeña de forraje", "Paca pequeña") == "/catalogo/pi/fotos/paca-pequena-forraje.webp"
    assert f("Paca grande · 4 cuerdas", "Paca grande de paja", "Paca grande (4 cuerdas)") == "/catalogo/pi/fotos/paca-grande-paja.webp"
    assert f("Paca grande · 4 cuerdas", "Paca de veza en rama", "") == "/catalogo/pi/fotos/paca-grande-forraje.webp"
    assert f("Paca grande · 6 cuerdas", "Paca grande de forraje / veza", "") == "/catalogo/pi/fotos/paca-grande-6.webp"
    assert f("Paca grande · 6 cuerdas", "Paca de avena", "") == "/catalogo/pi/fotos/paca-avena.webp"


# ── Tornillería y fijaciones (20/11/2026): hoja de la tienda con una fila por medida ──────────────────────────────
from app.services import tornilleria


def _hoja_tornilleria():
    return {"TARIFA": [
        ["Familia", "Grupo", "Artículo", "Medida", "Formato", "PVP con IVA", "Sugerido con IVA", "Código", "Coste", "Fecha coste",
         "Factura", "Proveedor", "Nota", "Diámetro", "Largo (mm)", "Acabado / variante", "Se compra a", "EAN", "Origen del PVP"],
        ["Métrica", "Hexagonal DIN 933/931", "Hexagonal M8", "M8x50", "", "0,25", "0,15", "'00010850", "0,08", "20/11/2026",
         "Tarifa web de Cofan", "Cofan", "", "8", "50", "DIN 933 cincado 8.8", "Cofan", "8400000000017", "Foto de la balda 20/11/2026"],
        ["Métrica", "Hexagonal DIN 933/931", "Hexagonal M8", "M8x100", "", "", "0,30", "'00010899", "0,16", "05/10/2026",
         "123456", "Caminoval", "", "8", "100", "DIN 931 8.8", "Cofan", ""],
        ["Métrica", "Hexagonal DIN 933/931", "Hexagonal M8", "M8x60", "", "0,30", "0,20", "'00010860", "0,10", "27/05/2026",
         "Albarán 06/000001", "Cofan", "", "8", "60", "DIN 933 cincado 8.8", "Cofan", "no", "Calculado: coste + margen + IVA"],
        ["Tuercas y arandelas", "Tuerca hexagonal DIN 934", "Tuerca hexagonal", "M10", "", "0,10", "0,05", "'00320010", "0,03",
         "27/05/2026", "Albarán 06/000001", "Cofan", "", "10", "", "cincada", "Cofan", ""],
        ["Tuercas y arandelas", "Tuerca hexagonal DIN 934", "Tuerca hexagonal", "M8", "", "0,10", "0,05", "'00320008", "0,02",
         "27/05/2026", "Albarán 06/000001", "Cofan", "", "8", "", "cincada", "Cofan", ""],
        ["Clavos y puntas", "Punta de hierro", "Punta de hierro", "17x70", "Por kilo", "4,00", "4,05", "1202.000062", "2,3",
         "03/09/2026", "123457", "Caminoval", "", "17", "70", "hierro pulido", "Caminoval", ""],
    ]}


def test_tornilleria_una_fila_por_medida():
    a = tornilleria.leer(_hoja_tornilleria())["articulos"]
    m50, m100, m60, t10, t8, punta = a
    assert m50["codigo"] == "00010850" and m50["tipo"] == "Hexagonal M8" and m50["medida_c"] == "M8x50"
    assert m50["pvp_iva"] == 0.25 and m50["coste"] == 0.08 and not m50["solo_pvp"] and m50["ean"] == "8400000000017"
    assert "tarifa web de Cofan del 20/11/2026" in m50["origen"]
    assert m100["pvp_iva"] is None and m100["pvp"] is None and m100["margen"] is None  # sin etiqueta leída: «Sin precio»
    assert "la factura 123456 del 05/10/2026" in m100["origen"] and m100["proveedor"] == "Caminoval" and "ean" not in m100
    assert "ean" not in m60 and "albarán 06/000001" in m60["origen"]
    # precio leído de la etiqueta frente a precio calculado en la hoja: la ficha lo dice
    assert "etiqueta de la balda, con IVA" in m50["origen"] and not m50.get("pvp_calculado")
    assert m60["pvp_calculado"] and m60["origen"].startswith("Precio calculado") and "pvp_calculado" not in m100
    assert punta["ud_venta"] == "kg" and len({x["ref"] for x in a}) == 6
    # la medida del filtro: la métrica sin el largo; en clavos y puntas, sin filtro
    assert (m50["mp"], m50["op"], t10["mp"], punta["mp"]) == ("M8", 8.0, "M10", "")
    from app.services import tarifas_service as ts
    assert ts._item(punta)["mp"] is None and "ms" not in ts._item(punta) and ts._item(m50, "M8x50")["mp"] == "M8"


def test_tornilleria_lineas_que_se_abren_en_medidas_en_el_orden_de_la_hoja():
    d = tornilleria.leer(_hoja_tornilleria())
    from app.services import tarifas_service as ts
    assert d["orden_familias"] == ["Métrica", "Tuercas y arandelas", "Clavos y puntas"]
    gr = ts._grupos_sub([x for x in d["articulos"] if x["categoria"] == "Métrica"], None, False)
    assert gr[0]["titulo"] == "Hexagonal M8" and [m["valor"] for m in gr[0]["medidas"]] == ["M8×50", "M8×100", "M8×60"]
    tu = ts._grupos_sub([x for x in d["articulos"] if x["categoria"] == "Tuercas y arandelas"], None, False)
    assert [m["valor"] for m in tu[0]["medidas"]] == ["M10", "M8"]  # el orden lo pone la hoja


def test_tornilleria_en_pruebas():
    from app.services import tarifas_service as ts
    assert ts.TARIFAS["tornilleria"]["en_pruebas"] and ts.LECTORES["tornilleria"] is tornilleria.leer


def test_tornilleria_fotos_por_tipo():
    f = lambda gru, art: tornilleria.foto("", gru, art, "")
    assert f("Hexagonal DIN 933/931", "Hexagonal M8") == "/catalogo/tor/hexagonal.webp"
    assert f("Hexagonal DIN 933 inox A2", "Hexagonal inox M8") == "/catalogo/tor/hexagonal-inox.webp"
    assert f("Tuerca hexagonal DIN 934", "Tuerca hexagonal") == "/catalogo/tor/tuerca.webp"
    assert f("Cáncamo con tuerca", "Cáncamo con tuerca") == "/catalogo/tor/cancamo-tuerca.webp"
    assert f("Autotaladrante panel sándwich con arandela", "Autotaladrante panel sándwich") == "/catalogo/tor/autotaladrante-sandwich.webp"
    assert f("Rosca chapa hexagonal con arandela", "Rosca chapa hexagonal con arandela") == "/catalogo/tor/rosca-chapa-hexagonal.webp"
    assert f("Abrazadera de tubo isofónica (con goma)", "Abrazadera isofónica") == "/catalogo/tor/abrazadera-isofonica.webp"
    assert f("Taco Fischer", "Taco Fischer SX Plus 8x40") == "/catalogo/tor/fischer-sx.webp"
    assert f("Taco Fischer", "Taco Fischer DuoBlade 8") == "/catalogo/tor/fischer-duoblade.webp"
    assert f("Grampillón dentado galvanizado", "Grampillón dentado") == "/catalogo/tor/grampillon-dentado.webp"
    import os
    carpeta = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "public", "catalogo", "tor")
    assert all(os.path.exists(os.path.join(carpeta, n + ".webp")) for _, n in tornilleria.FOTOS if n)
    # cada tipo, su foto (no la de otra pieza)
    assert f("Abrazadera de plástico abierta (a presión)", "Abrazadera de plástico abierta") == "/catalogo/tor/abrazadera-plastico-abierta.webp"
    assert f("Abrazadera de plástico cerrada (tipo guía)", "Abrazadera de plástico cerrada") == "/catalogo/tor/abrazadera-plastico-cerrada.webp"
    assert f("Autotaladrante cabeza alomada DIN 7504-N", "Autotaladrante alomado") == "/catalogo/tor/autotaladrante-alomado.webp"
    assert f("Clip de vigueta (clip de suspensión)", "Clip de vigueta") == "/catalogo/tor/clip-vigueta.webp"
    assert f("Un tipo que no existe", "Nada") is None
    assert f("Tirafondo para abrazadera", "Tirafondo para abrazadera") == "/catalogo/tor/tirafondo-abrazadera.webp"
    assert f("Abrazadera metálica de un pie", "Abrazadera de un pie") == "/catalogo/tor/abrazadera-un-pie.webp"


def _db_tornilleria():
    """Base en memoria con la copia de la hoja de prueba ya leída."""
    import json
    from datetime import datetime
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy.pool import StaticPool
    from app.database import Base
    from app.models.tarifa import TarifaCopia
    eng = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(eng)
    db = sessionmaker(bind=eng)()
    db.add(TarifaCopia(proveedor="tornilleria", hojas=json.dumps(_hoja_tornilleria()), leido_at=datetime.utcnow()))
    db.commit()
    return db


def test_tornilleria_precio_puesto_en_la_app_manda_sobre_la_hoja():
    from app.services import tarifas_service as ts
    db = _db_tornilleria()
    ref = next(a["ref"] for a in tornilleria.leer(_hoja_tornilleria())["articulos"] if a["medida_c"] == "M8x60")
    antes = ts.ficha(db, "tornilleria", ref)
    assert antes["pvp_iva"] == 0.30 and antes["pvp_calculado"] and not antes["pvp_app"] and antes["pvp_editable"]
    ts.poner_pvp(db, "tornilleria", ref, 0.35, "andres")
    f = ts.ficha(db, "tornilleria", ref)
    assert f["pvp_iva"] == 0.35 and f["pvp"] == round(0.35 / 1.21, 4) and f["pvp_app"] and not f["pvp_calculado"]
    assert f["pvp_hoja"] == 0.30 and f["pvp_hoja_calculado"] and f["margen"] == round((f["pvp"] / 0.10 - 1) * 100, 1)
    assert f["origen"].startswith("Precio de venta puesto en la app el ") and "albarán 06/000001" in f["origen"]
    t = ts.tarifa(db, "tornilleria")
    assert t["pvp_editable"] and t["tipos"]
    m = {x["ref"]: x for fam in t["familias"] for g in fam["grupos"] for x in g["medidas"]}
    assert m[ref]["pvp_iva"] == 0.35 and m[ref]["pvp_app"] and "calc" not in m[ref]
    otra = next(x for x in m.values() if x["valor"] == "M8×50")
    assert "calc" not in otra and "pvp_app" not in otra and otra["ean"] == "8400000000017"
    ts.poner_pvp(db, "tornilleria", ref, None)  # volver al de la hoja
    f = ts.ficha(db, "tornilleria", ref)
    assert f["pvp_iva"] == 0.30 and f["pvp_calculado"] and not f["pvp_app"]
    for malo in (0, -1):
        try:
            ts.poner_pvp(db, "tornilleria", ref, malo)
            assert False
        except ValueError:
            pass
    try:
        ts.poner_pvp(db, "tornilleria", "tor-no-existe", 1)
        assert False
    except ValueError:
        pass


def test_tornilleria_etiquetas_desde_la_tarifa():
    from app.services import tarifas_service as ts
    from app.services.label_service import generate_shelf_labels_pdf
    db = _db_tornilleria()
    arts = tornilleria.leer(_hoja_tornilleria())["articulos"]
    m50, m100, m60 = arts[0]["ref"], arts[1]["ref"], arts[2]["ref"]
    ts.poner_pvp(db, "tornilleria", m60, 0.35)
    items = ts.etiquetas(db, [("tornilleria", m60), ("tornilleria", m100), ("tornilleria", m50), ("tornilleria", "tor-no-existe"), ("nada", "x")])
    assert [i["descripcion"] for i in items] == ["Hexagonal M8x60", "Hexagonal M8x50"]  # sin precio (M8x100) no sale
    resto = ts.etiquetas(db, [("tornilleria", arts[3]["ref"]), ("tornilleria", arts[5]["ref"])])
    assert [i["descripcion"] for i in resto] == ["Tuerca hexagonal M10", "Punta de hierro 17x70"]
    assert [i["venta"] for i in resto] == ["ud", "kg"]   # la etiqueta lo dice en la pastilla: «POR UNIDAD», «POR KILO»
    assert items[0]["pvp_con_iva"] == 0.35 and items[0]["codigo"] == "00010860" and items[0]["ean"] is None and items[0]["fecha"] == "05/26"
    assert items[1]["ean"] == "8400000000017" and items[1]["coste"] == 0.08
    assert generate_shelf_labels_pdf(items, inicio=3)[:4] == b"%PDF"


# ── Los precios se ponen al día solos (29/12/2026) ─────────────────────────
def _gas(precio):
    return {"TARIFA": [["Familia", "Grupo", "Artículo", "PVP con IVA"], ["Butano y propano", "Repsol", "Butano", precio]]}


def _drive(monkeypatch, estado):
    def hoja(file_id, pestanas=None):
        estado["veces"] = estado.get("veces", 0) + 1
        if estado.get("falla"):
            raise RuntimeError("sin conexión")
        return {"nombre": "TARIFA_GAS", "modificado": "2026-12-29T10:00:00Z", "hojas": _gas(estado["precio"])}
    monkeypatch.setattr(ts.mail_service, "drive_hoja", hoja)
    monkeypatch.setattr(ts, "TARIFAS", {"gas": ts.TARIFAS["gas"]})


def _envejece(db, horas):
    c = db.get(ts.TarifaCopia, "gas")
    c.leido_at = c.leido_at - ts.timedelta(hours=horas)
    db.commit()


def test_repaso_relee_solo_lo_que_ya_tiene_su_tiempo(db, monkeypatch):
    estado = {"precio": "10,00 €"}
    _drive(monkeypatch, estado)
    assert ts.repasar(db) == ["gas"]               # la primera vez
    v1 = ts.resumen(db)[0]["version"]
    assert ts.repasar(db) == []                    # recién leída: no se vuelve a pedir
    _envejece(db, 2)
    assert ts.repasar(db) == ["gas"]
    assert ts.resumen(db)[0]["version"] == v1      # leída otra vez pero igual: los aparatos no la vuelven a bajar
    _envejece(db, 2)
    estado["precio"] = "12,00 €"
    ts.repasar(db)
    r, t = ts.resumen(db)[0], ts.tarifa(db, "gas")
    assert r["version"] != v1 and t["version"] == r["version"]
    assert t["familias"][0]["grupos"][0]["medidas"][0]["pvp_iva"] == 12.0


def test_si_drive_falla_siempre_se_dice_que_la_copia_es_vieja(db, monkeypatch):
    estado = {"precio": "10,00 €"}
    _drive(monkeypatch, estado)
    ts.repasar(db)
    _envejece(db, 5)
    estado["falla"] = True
    assert "copia del" in ts.tarifa(db, "gas")["aviso"]   # la primera visita, la que lo intenta
    veces = estado["veces"]
    assert "copia del" in ts.tarifa(db, "gas")["aviso"]   # y las siguientes, que ya no insisten
    assert estado["veces"] == veces
    assert ts.repasar(db) == []                           # el repaso tampoco insiste hasta pasados 10 minutos


def test_el_precio_puesto_en_la_app_cambia_la_version(db, monkeypatch):
    _drive(monkeypatch, {"precio": "10,00 €"})
    monkeypatch.setitem(ts.TARIFAS, "gas", {**ts.TARIFAS["gas"], "pvp_editable": True})
    ts.repasar(db)
    v1 = ts.resumen(db)[0]["version"]
    ref = ts.tarifa(db, "gas")["familias"][0]["grupos"][0]["medidas"][0]["ref"]
    ts.poner_pvp(db, "gas", ref, 11.5)
    assert ts.resumen(db)[0]["version"] != v1


def test_horario_del_repaso():
    lunes = ts.datetime(2026, 12, 28, 10, 0)
    assert ts.en_horario(lunes) and not ts.en_horario(lunes.replace(hour=22))
    assert not ts.en_horario(ts.datetime(2026, 12, 27, 10, 0))   # domingo


def test_inyectometal_tarifa_nueva_y_lo_que_sigue_con_la_anterior():
    """29/12/2026 (precios inventados): la hoja dice desde cuándo vale la tarifa; «Coste anterior» es el de la M26."""
    from app.services import inyectometal as iy
    cab = ["Grupo (cód.)", "Familia", "Grupo", "Código", "EAN", "Descripción", "Precio tarifa", "Dto. %", "Coste neto",
           "Margen %", "PVP con IVA", "PVP sin IVA", "Última compra", "Pagado entonces (ud.)", "Evol. coste %", "Aviso", "Coste anterior"]
    fila = lambda cod, coste, aviso="", ant="", compra="", pagado="": [
        "LR6", "Latón roscado", "Codos y curvas", cod, "", "CODO LATON H-H 1/2", "10", "60", coste, "40", "7,6", "6,281", compra, pagado, "", aviso, ant]
    d = iy.leer({"Hoja 1": [["TARIFA"], ["Tarifa de enero (en vigor desde el 01/01/2027). Coste…"], ["Dto. 2 % (todas)", "5"], cab,
                            fila("1", "4,4", ant="4"), fila("2", "4", "No viene en la tarifa de 2027: sigue el precio de la M26"),
                            fila("3", "4,4", "Revisar: sube mucho", ant="2", compra="02/10/2025 · fra. A/1", pagado="1,5")]})
    a = {x["ref"]: x for x in d["articulos"]}
    assert a["1"]["fecha"] == "2027-01-01" and a["1"]["precio_ant"] == 4 and a["1"]["evol"] == 10.0
    assert [h["precio"] for h in a["1"]["hist"]] == [4, 4.4] and "Tarifa de 2027" in a["1"]["apunte"]
    assert a["2"]["fecha"] == "2026-08-03" and a["2"]["nota"] is None and "Ya no viene en la tarifa de 2027" in a["2"]["apunte"]
    assert a["3"]["nota"] == "Revisar precio" and "sube mucho" in a["3"]["apunte"]
    assert [h["fecha"] for h in a["3"]["hist_extra"]] == ["2026-08-03", "2027-01-01"]
