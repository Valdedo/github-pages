"""Versión 2027 (dic. 2026; datos inventados): faltas y recados, papelera y correcciones de vencimientos."""
from datetime import date, timedelta

import pytest

from app.api import version27
from app.config import settings
from app.models.vencimiento import Vencimiento
from app.services import access_service as acc


def test_faltas_y_recados(client):
    n = client.post("/api/v27/notas", json={"tipo": "falta", "texto": " Silicona neutra ", "proveedor": "Caminoval"}).json()
    assert n["texto"] == "Silicona neutra" and n["proveedor"] == "Caminoval"
    assert client.post("/api/v27/notas", json={"tipo": "falta", "texto": "  "}).status_code == 422
    assert client.post("/api/v27/notas", json={"tipo": "otro", "texto": "x"}).status_code == 422
    assert len(client.get("/api/v27/notas").json()) == 1
    client.put(f"/api/v27/notas/{n['id']}", json={"hecho": True})
    assert client.get("/api/v27/notas").json() == []
    client.put(f"/api/v27/notas/{n['id']}", json={"hecho": False})
    assert len(client.get("/api/v27/notas").json()) == 1
    # Corregirla no la da por hecha, y se le puede quitar el proveedor
    d = client.put(f"/api/v27/notas/{n['id']}", json={"texto": " Silicona blanca ", "proveedor": ""}).json()
    assert d["texto"] == "Silicona blanca" and d["proveedor"] is None
    assert len(client.get("/api/v27/notas").json()) == 1


def test_album_de_pegatinas(client):
    assert client.get("/api/v27/album").json() == []
    a = client.post("/api/v27/album", json={"clave": "m-firmado", "suma": 1}).json()
    assert a["veces"] == 1 and a["abierta"] is False
    assert client.post("/api/v27/album", json={"clave": "m-firmado", "suma": 1}).json()["veces"] == 2
    assert client.post("/api/v27/album", json={"clave": "m-firmado", "abierta": True}).json() == {**a, "veces": 2, "abierta": True}
    # Lo que ya llevaba el aparato no resta, y abrir no se deshace
    assert client.post("/api/v27/album", json={"clave": "m-firmado", "veces": 1}).json()["veces"] == 2
    assert client.post("/api/v27/album", json={"clave": "gato", "veces": 3, "abierta": True}).json()["veces"] == 3
    assert [x["clave"] for x in client.get("/api/v27/album").json()] == ["m-firmado", "gato"]
    assert client.post("/api/v27/album", json={"clave": "../x"}).status_code == 422


def test_papelera_pedido_vuelve_igual(client):
    o = client.post("/api/orders", json={"client_name": "Pepe", "client_phone": "600000001", "supplier_name": "Cofan", "order_date": "2026-12-20",
                                         "expected_date": "2026-12-30", "status": "pedido",
                                         "lines": [{"descripcion": "Grifo", "cantidad": 2}, {"descripcion": "Codo", "cantidad": 1}]}).json()
    assert client.delete(f"/api/orders/{o['id']}").status_code == 200
    assert client.get(f"/api/orders/{o['id']}").status_code == 404
    b = client.get("/api/v27/papelera").json()
    assert len(b) == 1 and b[0]["tipo"] == "pedido" and b[0]["cliente"] == "Pepe" and "2 × Grifo" in b[0]["titulo"]
    r = client.post(f"/api/v27/papelera/{b[0]['id']}/recuperar").json()
    assert r == {"tipo": "pedido", "id": o["id"]}
    d = client.get(f"/api/orders/{o['id']}").json()
    assert d["status"] == "pedido" and d["expected_date"] == "2026-12-30" and [(x["descripcion"], x["cantidad"]) for x in d["lines"]] == [("Grifo", 2), ("Codo", 1)]
    assert client.get("/api/v27/papelera").json() == []


def test_papelera_reparacion_y_patatas(client):
    r = client.post("/api/repairs", json={"client_name": "Ana", "tool_description": "Taladro", "problem_description": "No va", "status": "recibida"}).json()
    p = client.post("/api/patatas", json={"client_name": "Luis", "lineas": [{"variedad": "Baraka", "sacos": 3}]}).json()
    client.put(f"/api/patatas/{p['id']}/estado", json=[{"id": p["lineas"][0]["id"], "llevado": True, "cobrado": True}])
    client.delete(f"/api/repairs/{r['id']}")
    client.delete(f"/api/patatas/{p['id']}")
    # Si mientras tanto otro ocupa su número, se recupera con uno nuevo
    r2 = client.post("/api/repairs", json={"client_name": "Eva", "tool_description": "Radial", "problem_description": "Humo", "status": "recibida"}).json()
    for b in client.get("/api/v27/papelera").json():
        client.post(f"/api/v27/papelera/{b['id']}/recuperar")
    quedan = {x["client_name"]: x["id"] for x in client.get("/api/repairs").json()}
    assert set(quedan) == {"Ana", "Eva"} and quedan["Eva"] == r2["id"]
    ln = client.get("/api/patatas").json()["encargos"][0]["lineas"][0]
    assert ln["sacos"] == 3 and ln["llevado_at"] and ln["cobrado"]


def _importar(client, *facturas):
    r = client.post("/api/vencimientos/importar", json={"facturas": list(facturas)}, headers={"X-Clave": "clave-de-prueba"})
    assert r.status_code == 200, r.text


@pytest.fixture
def venc(client, monkeypatch):
    monkeypatch.setattr(settings, "vencimientos_clave", "clave-de-prueba")
    h = version27.hoy()
    dia = lambda n: (h + timedelta(days=n)).isoformat()
    a = {"file_id": "a", "proveedor": "COFAN S.L.", "numero": "1", "fecha_factura": dia(-10), "importe": 100, "vencimientos": [{"fecha": dia(20), "importe": 60}, {"fecha": dia(50), "importe": 40}]}
    b = {"file_id": "b", "proveedor": "Cofan", "numero": "2", "fecha_factura": dia(-5), "importe": 50, "vencimientos": []}
    _importar(client, a, b)
    return client, a, b, dia


def test_vencimientos_todas(venc):
    client, *_ = venc
    d = client.get("/api/v27/vencimientos").json()
    f = {x["id"]: x for x in d["facturas"]}
    assert len(f["a"]["pz"]) == 2 and f["b"]["pz"] == [] and f["b"]["t"] == 50
    assert f["a"]["p"] == f["b"]["p"]   # el mismo proveedor escrito de dos formas


def test_corregir_fecha_aguanta_otra_importacion_y_se_deshace(venc):
    client, a, b, dia = venc
    client.post("/api/v27/vencimientos/corregir", json={"file_id": "b", "fecha": dia(30)})
    _importar(client, a, b)
    f = {x["id"]: x for x in client.get("/api/v27/vencimientos").json()["facturas"]}
    assert f["b"]["pz"] == [{"d": dia(30), "t": 50}] and f["b"]["cambiada"]
    client.post("/api/v27/vencimientos/corregir", json={"file_id": "a", "fecha": dia(25)})
    f = {x["id"]: x for x in client.get("/api/v27/vencimientos").json()["facturas"]}
    assert f["a"]["pz"] == [{"d": dia(25), "t": 100}]
    client.post("/api/v27/vencimientos/corregir", json={"file_id": "a", "deshacer": True})
    f = {x["id"]: x for x in client.get("/api/v27/vencimientos").json()["facturas"]}
    assert [p["t"] for p in f["a"]["pz"]] == [60, 40]


def test_quitar_repetida_y_volver(venc, db):
    client, a, b, dia = venc
    client.post("/api/v27/vencimientos/corregir", json={"file_id": "a", "estado": "quita"})
    _importar(client, a, b)
    assert db.query(Vencimiento).filter(Vencimiento.file_id == "a").count() == 0
    client.post("/api/v27/vencimientos/corregir", json={"file_id": "a", "deshacer": True})
    assert db.query(Vencimiento).filter(Vencimiento.file_id == "a").count() == 2
    assert client.post("/api/v27/vencimientos/corregir", json={"file_id": "zz", "estado": "ok"}).status_code == 404


GENTE = {"andres": "admin", "patricia": "tienda", "oscar": "tienda", "tienda": "tienda", "melchor": "reparto", "manolo": "consulta", "pda": "pda"}


@pytest.fixture
def como(client, monkeypatch):
    """`como("melchor")`: las peticiones van con su código. Apunta los avisos al móvil en vez de mandarlos."""
    monkeypatch.setattr(acc, "config", lambda fresh=False: {"x": 1})
    client.avisos = []
    monkeypatch.setattr(version27.push_service, "avisar", lambda filtro, titulo, texto, *a, **k: client.avisos.append((filtro, titulo, texto)))

    def soy(p):
        monkeypatch.setattr(acc, "sesion", lambda t: {"rol": GENTE[p], "persona": p})
        return client
    return soy


def test_cada_uno_lo_suyo(como):
    puede = {"notas": "andres patricia oscar tienda melchor", "papelera": "andres patricia oscar tienda", "contactos": "andres patricia oscar tienda",
             "album": "andres patricia oscar tienda", "vencimientos": "andres manolo", "lanzamiento": "andres"}
    for p in GENTE:
        for r, quienes in puede.items():
            assert como(p).get(f"/api/v27/{r}").status_code == (200 if p in quienes.split() else 403), (p, r)
    for p in ("patricia", "melchor", "manolo"):
        c = como(p)
        assert c.post("/api/v27/vencimientos/corregir", json={"file_id": "a", "estado": "ok"}).status_code == 403
        assert c.put("/api/v27/lanzamiento", json={"persona": "melchor", "modo": "no"}).status_code == 403
    for p in ("melchor", "manolo"):
        assert como(p).post("/api/v27/notas", json={"tipo": "falta", "texto": "x"}).status_code == 403
        assert como(p).post("/api/v27/papelera/1/recuperar").status_code == 403


def test_recados_a_quien_van(como):
    manda = lambda de, para, txt: como(de).post("/api/v27/notas", json={"tipo": "recado", "texto": txt, "para": para}).json()
    ve = lambda p: {n["texto"] for n in como(p).get("/api/v27/notas").json()}
    manda("andres", None, "mío")
    r = manda("andres", "melchor", "gasoil")
    manda("patricia", "oscar", "llaves")
    manda("oscar", "tienda", "todos")
    como("andres").post("/api/v27/notas", json={"tipo": "falta", "texto": "espuma"})
    assert ve("andres") == {"mío", "gasoil", "todos", "espuma"}
    assert ve("patricia") == {"llaves", "todos", "espuma"}
    assert ve("tienda") == {"llaves", "todos", "espuma"}        # el ordenador compartido
    assert ve("melchor") == {"gasoil"}
    # Al móvil le suena a quien va, no a quien lo manda; lo propio no avisa
    c = como("andres")
    assert [(t, x) for _, t, x in c.avisos] == [("Recado de Andrés", "gasoil"), ("Recado de Patricia", "llaves"), ("Recado de Oscar", "todos")]
    sub = lambda p: type("S", (), {"persona": None if p == "tienda" else p, "rol": GENTE[p]})()
    assert [p for p in GENTE if c.avisos[0][0](sub(p))] == ["melchor"]
    assert [p for p in GENTE if c.avisos[2][0](sub(p))] == ["andres", "patricia", "tienda"]
    # Melchor lo marca hecho, pero no lo cambia ni toca los de otros
    m = como("melchor")
    assert m.put(f"/api/v27/notas/{r['id']}", json={"texto": "otra cosa"}).status_code == 403
    assert m.put(f"/api/v27/notas/{r['id']}", json={"hecho": True}).status_code == 200
    assert ve("melchor") == set()
    ajeno = next(n for n in como("oscar").get("/api/v27/notas").json() if n["texto"] == "todos")
    assert como("melchor").put(f"/api/v27/notas/{ajeno['id']}", json={"hecho": True}).status_code == 404
    assert como("andres").post("/api/v27/notas", json={"tipo": "recado", "texto": "x", "para": "nadie"}).status_code == 422


def test_lanzamiento(como, db):
    assert version27.lanzamiento_de(db, "patricia") == {"desde": "2027-01-02", "modo": None}
    c = como("andres")
    assert [p["id"] for p in c.get("/api/v27/lanzamiento").json()["personas"]] == ["patricia", "oscar", "tienda", "melchor", "manolo"]
    for modo in ("ya", "no", "no", None, None):
        d = c.put("/api/v27/lanzamiento", json={"persona": "melchor", "modo": modo}).json()
        assert {p["id"]: p["modo"] for p in d["personas"]} == {"patricia": None, "oscar": None, "tienda": None, "melchor": modo, "manolo": None}
        assert version27.lanzamiento_de(db, "melchor")["modo"] == modo
    assert c.put("/api/v27/lanzamiento", json={"persona": "andres", "modo": "no"}).status_code == 422
