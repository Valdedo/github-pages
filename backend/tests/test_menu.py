"""Los números del menú y la lista de «Hoy» (dic. 2026): cuentan lo que hay que hacer, lo mismo que se ve en cada pantalla."""
from datetime import date, datetime, timedelta

import pytest

from app.api import dashboard
from app.models.carga import EntregaCarga, OrdenCarga
from app.models.client_delivery_note import ClientDeliveryNote
from app.models.document import Document
from app.models.repair import Repair
from app.models.supplier_order import SupplierOrder, SupplierOrderLine
from tests.conftest import TestingSessionLocal


@pytest.fixture
def api(client, db, monkeypatch):
    monkeypatch.setattr(dashboard, "SessionLocal", TestingSessionLocal)
    monkeypatch.setattr(TestingSessionLocal.class_, "close", lambda self: None, raising=False)
    return db


def _pedido(db, status, **kw):
    o = SupplierOrder(client_name=kw.pop("cliente", "Cliente"), order_date=date.today(), status=status, **kw)
    o.lines = [SupplierOrderLine(descripcion="Grifo", cantidad=1)]
    db.add(o)


def _reparacion(db, status, **kw):
    db.add(Repair(client_name="Cliente", tool_description="Taladro", problem_description="No va", status=status, **kw))


def test_vacio(api):
    s = dashboard.dashboard_stats()
    assert s["menu"] == {"ventas": 0, "cargas": 0, "pedidos": 0, "reparaciones": 0}
    h = dashboard.hoy()
    assert all((v["n"] if isinstance(v, dict) else v) == 0 for v in h.values())


def test_numeros_del_menu(api):
    db = api
    for st in ("preparando", "cargado", "entregado"):
        db.add(OrdenCarga(estado=st, entregas=[EntregaCarga(cliente=f"C {st}")]))
    for st in ("pendiente", "pendiente", "pedido", "parcial", "recibido", "entregado", "cancelado"):
        _pedido(db, st)
    _pedido(db, "recibido", aviso_at=datetime.utcnow())      # ya avisado: solo falta que lo recoja
    for st in ("recibida", "en_taller", "reparada", "entregada"):
        _reparacion(db, st)
    _reparacion(db, "reparada", aviso_at=datetime.utcnow())
    for st in ("pendiente", "firmado"):
        db.add(ClientDeliveryNote(numero=f"S-{st}", status=st, original_path="x"))
    db.commit()

    s = dashboard.dashboard_stats()
    assert s["menu"] == {"ventas": 1, "cargas": 2, "pedidos": 3, "reparaciones": 2}
    assert s["orders"]["pending"] == 4  # por pedir + pedidos + llegando a medias
    h = dashboard.hoy()
    assert (h["cargas"]["n"], h["cargas"]["por_cargar"]) == (2, 1)
    assert h["avisar_pedidos"]["n"] == 1 and h["avisar_pedidos"]["que"] == "Grifo" and h["avisar_pedidos"]["id"]
    assert h["por_pedir"]["n"] == 2 and h["por_pedir"]["id"] is None


def test_pedidos_con_retraso(api):
    db = api
    hoy = date.today()
    _pedido(db, "pedido", expected_date=hoy - timedelta(days=5), supplier_name="Proveedor A")
    _pedido(db, "parcial", expected_date=hoy - timedelta(days=1), supplier_name="Proveedor A")
    _pedido(db, "pedido", expected_date=hoy, supplier_name="Proveedor B")            # llega hoy: aún no va tarde
    _pedido(db, "entregado", expected_date=hoy - timedelta(days=9))
    db.commit()
    r = dashboard.hoy()["retrasados"]
    assert (r["n"], r["dias"], r["quien"]) == (2, 5, ["Proveedor A"])


def test_compras_por_colocar(api):
    db = api
    def doc(st, **kw):
        db.add(Document(filename="a", original_filename="a.pdf", file_path="a", doc_type="pdf", status=st, **kw))
    doc("completed", supplier_name="Prov", drive_pendiente=True)
    doc("error")
    doc("processing")
    doc("completed", terminado_at=datetime.utcnow())
    db.commit()
    h = dashboard.hoy()
    assert (h["compras"]["n"], h["compras"]["con_error"], h["sin_carpeta"]["n"]) == (2, 1, 1)
