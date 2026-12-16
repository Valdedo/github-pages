"""Patatas de siembra (clientes inventados)."""
import datetime as dt

from app.api.patatas import campana_de


def _alta(client, **k):
    r = client.post("/api/patatas", json={"client_name": "Pepe", "lineas": [{"variedad": "Baraka", "sacos": 3}, {"variedad": "Spunta", "sacos": 1}], **k})
    assert r.status_code == 200, r.text
    return r.json()


def test_campana():
    assert campana_de(dt.datetime(2026, 12, 16)) == 2027
    assert campana_de(dt.datetime(2027, 3, 1)) == 2027
    assert campana_de(dt.datetime(2027, 9, 1)) == 2028


def test_apuntar_y_repetidas(client):
    e = _alta(client, lineas=[{"variedad": "Baraka", "sacos": 3}, {"variedad": " baraka ", "sacos": 2}])
    assert [(x["variedad"], x["sacos"]) for x in e["lineas"]] == [("Baraka", 5)]
    d = client.get("/api/patatas").json()
    assert len(d["encargos"]) == 1 and d["campana"] == d["actual"]
    assert client.get("/api/patatas?campana=2001").json()["encargos"] == []


def test_no_deja_vacios(client):
    for malo in ({"client_name": " "}, {"lineas": []}, {"lineas": [{"variedad": "Baraka", "sacos": 0}]}, {"lineas": [{"variedad": "Baraka", "sacos": 1.5}]}, {"lineas": [{"variedad": "Baraka", "sacos": -1}]}):
        r = client.post("/api/patatas", json={"client_name": "Pepe", "lineas": [{"variedad": "Baraka", "sacos": 1}], **malo})
        assert r.status_code == 422, malo


def test_llevar_una_parte_y_cambiar_el_resto(client):
    e = _alta(client)
    bar, spu = e["lineas"]
    e = client.put(f"/api/patatas/{e['id']}/estado", json=[{"id": bar["id"], "llevado": True, "cobrado": False}]).json()
    assert e["lineas"][0]["llevado_at"] and not e["lineas"][1]["llevado_at"]
    # Quiere 2 Baraka más y ya no quiere Spunta: lo que se llevó se queda como estaba
    e = client.put(f"/api/patatas/{e['id']}", json={"client_name": "Pepe", "lineas": [{"variedad": "Baraka", "sacos": 2}]}).json()
    assert [(x["variedad"], x["sacos"], bool(x["llevado_at"])) for x in e["lineas"]] == [("Baraka", 3, True), ("Baraka", 2, False)]
    # Deshacer
    e = client.put(f"/api/patatas/{e['id']}/estado", json=[{"id": bar["id"], "llevado": False, "cobrado": False}]).json()
    assert not any(x["llevado_at"] for x in e["lineas"])


def test_variedades_solo_cambia_lo_que_viene(client):
    client.put("/api/patatas/variedades/2027", json=[{"nombre": "Baraka", "precio": 20}])
    client.put("/api/patatas/variedades/2027", json=[{"nombre": "Baraka", "pedidos": 50}])
    assert client.get("/api/patatas?campana=2027").json()["variedades"] == [{"nombre": "Baraka", "pedidos": 50, "precio": 20}]


def test_borrar(client):
    e = _alta(client)
    assert client.delete(f"/api/patatas/{e['id']}").status_code == 200
    assert client.get("/api/patatas").json()["encargos"] == []
    assert client.delete(f"/api/patatas/{e['id']}").status_code == 404
