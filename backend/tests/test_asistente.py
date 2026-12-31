"""El asistente y los apuntes personales de Andrés (enero de 2027; datos inventados, con una IA de mentira que contesta como la de verdad)."""
import asyncio
from datetime import datetime, timedelta

import pytest

from app.api import asistente
from app.config import settings
from app.models.asistente import Apunte, AsistenteUso
from app.services import access_service as acc
from app.services import asistente_service as ia


def pon(client, *A):
    return client.post("/api/v27/apuntes", json={"apuntes": list(A)}).json()


def test_apuntar_tachar_y_cambiar(client):
    a, b = pon(client, {"texto": " Dos sacos de cal ", "lista": "traer"}, {"texto": "Llamar a Roca", "pide": "Manolo", "dia": "2027-01-04", "hora": "9.05"})
    assert a["texto"] == "Dos sacos de cal" and a["lista"] == "traer" and a["dia"] is None
    assert b["lista"] == "hacer" and b["pide"] == "Manolo" and b["hora"] == "09:05"
    assert [x["id"] for x in client.get("/api/v27/apuntes").json()["abiertos"]] == [a["id"], b["id"]]
    client.put("/api/v27/apuntes", json={"cambios": [{"id": a["id"], "hecho": True}, {"id": b["id"], "texto": "Llamar a Roca por el plato", "dia": ""}]})
    d = client.get("/api/v27/apuntes").json()
    assert [x["texto"] for x in d["abiertos"]] == ["Llamar a Roca por el plato"] and d["abiertos"][0]["dia"] is None and d["abiertos"][0]["hora"] is None
    assert d["abiertos"][0]["pide"] == "Manolo" and [x["id"] for x in d["hechos"]] == [a["id"]]
    client.put("/api/v27/apuntes", json={"cambios": [{"id": a["id"], "hecho": False}]})
    assert len(client.get("/api/v27/apuntes").json()["abiertos"]) == 2
    client.delete(f"/api/v27/apuntes/{a['id']}")
    assert len(client.get("/api/v27/apuntes").json()["abiertos"]) == 1
    assert client.put("/api/v27/apuntes", json={"cambios": [{"id": 999, "hecho": True}]}).status_code == 404
    assert client.post("/api/v27/apuntes", json={"apuntes": [{"texto": "  "}]}).status_code == 422
    assert client.post("/api/v27/apuntes", json={"apuntes": [{"texto": "x", "hora": "25:00"}]}).status_code == 422


def test_mandado_dos_veces_no_se_repite(client):
    a = pon(client, {"texto": "La hormigonera", "lista": "traer", "clave": "m1-0"})[0]
    assert pon(client, {"texto": "La hormigonera", "lista": "traer", "clave": "m1-0"})[0]["id"] == a["id"]
    assert len(client.get("/api/v27/apuntes").json()["abiertos"]) == 1


def test_no_salen_en_los_recados_de_la_tienda(client):
    pon(client, {"texto": "Cosa mía"})
    client.post("/api/v27/notas", json={"tipo": "falta", "texto": "Silicona"})
    assert [n["texto"] for n in client.get("/api/v27/notas").json()] == ["Silicona"]
    assert [n["texto"] for n in client.get("/api/v27/apuntes").json()["abiertos"]] == ["Cosa mía"]


@pytest.fixture
def con_codigos(monkeypatch):
    quien = {"v": None}
    monkeypatch.setattr(acc, "config", lambda: {"x": 1})
    monkeypatch.setattr(acc, "sesion", lambda t: quien["v"])
    return lambda p: quien.update(v={"rol": acc.PERSONAS[p][0], "persona": p})


def test_solo_andres(client, con_codigos, monkeypatch):
    monkeypatch.setattr(settings, "anthropic_api_key", "k")
    con_codigos("andres")
    a = pon(client, {"texto": "Solo para mí"})[0]
    for p in ("patricia", "oscar", "tienda", "melchor", "manolo", "pda"):
        con_codigos(p)
        for r in (client.get("/api/v27/apuntes"), client.post("/api/v27/apuntes", json={"apuntes": [{"texto": "x"}]}),
                  client.put("/api/v27/apuntes", json={"cambios": [{"id": a["id"], "hecho": True}]}), client.delete(f"/api/v27/apuntes/{a['id']}"),
                  client.get("/api/v27/asistente"), client.post("/api/v27/asistente", json={"pregunta": "¿Qué tiene Andrés?"}),
                  client.post("/api/v27/asistente/voz", files={"audio": ("a.m4a", b"0" * 900, "audio/mp4")})):
            assert r.status_code == 403, p
    con_codigos("andres")
    assert [x["texto"] for x in client.get("/api/v27/apuntes").json()["abiertos"]] == ["Solo para mí"]


def test_apuntes_de_otra_persona_ni_con_su_numero(client, db):
    db.add(Apunte(persona="oscar", texto="De Oscar"))
    db.commit()
    otro = db.query(Apunte).one()
    assert client.get("/api/v27/apuntes").json()["abiertos"] == []
    assert client.put("/api/v27/apuntes", json={"cambios": [{"id": otro.id, "hecho": True}]}).status_code == 404
    client.delete(f"/api/v27/apuntes/{otro.id}")
    assert db.query(Apunte).count() == 1


def test_recordatorios(client, db):
    hoy = datetime(2027, 1, 4, 7, 50, tzinfo=asistente.TZ)
    pon(client, {"texto": "Traer el Pladur", "lista": "traer", "dia": "2027-01-04"}, {"texto": "Llamar a José", "dia": "2027-01-04"},
        {"texto": "Llamar a Roca", "dia": "2027-01-04", "hora": "12:30", "pide": "Manolo"}, {"texto": "Sin día"}, {"texto": "Otro día", "dia": "2027-01-05"})
    dicho = []
    avisar = lambda f, t, x, url, tag: dicho.append((t, x))  # noqa: E731
    assert asistente.recordar(db, hoy, avisar) == 0
    assert asistente.recordar(db, hoy.replace(hour=8, minute=0), avisar) == 1
    assert dicho == [("Para hoy, 2 cosas", "Traer el Pladur; Llamar a José")]
    assert asistente.recordar(db, hoy.replace(hour=8, minute=1), avisar) == 0
    assert asistente.recordar(db, hoy.replace(hour=12, minute=30), avisar) == 1
    assert dicho[-1] == ("Recuerda", "Llamar a Roca (Manolo)")
    assert asistente.recordar(db, hoy.replace(hour=12, minute=31), avisar) == 0
    # Si se cambia la hora, vuelve a avisar; si ya está hecho, no
    x = next(a for a in client.get("/api/v27/apuntes").json()["abiertos"] if a["hora"])
    client.put("/api/v27/apuntes", json={"cambios": [{"id": x["id"], "hora": "16:00"}]})
    assert asistente.recordar(db, hoy.replace(hour=16, minute=2), avisar) == 1
    client.put("/api/v27/apuntes", json={"cambios": [{"id": x["id"], "hora": "17:00"}, {"id": x["id"], "hecho": True}]})
    assert asistente.recordar(db, hoy.replace(hour=17, minute=2), avisar) == 0


# ── La IA ──
class IA:
    """Contesta como la API: con bloques `thinking` delante y los errores con su forma."""
    def __init__(self, *respuestas):
        self.r, self.pedido = list(respuestas), []

    async def post(self, url, json, headers):
        self.pedido.append(json)
        estado, datos = self.r.pop(0)

        class R:
            status_code = estado
            headers = {"content-type": "application/json"}
        R.json = lambda _: datos
        return R()

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False


PIENSA = {"type": "thinking", "thinking": "", "signature": "firma=="}


def ok(*bloques, parada="tool_use", uso=None):
    return 200, {"content": [PIENSA, *bloques], "stop_reason": parada, "usage": uso or {"input_tokens": 3000, "output_tokens": 200}}


@pytest.fixture
def con_ia(monkeypatch):
    def f(*r):
        x = IA(*r)
        monkeypatch.setattr(settings, "anthropic_api_key", "k")
        monkeypatch.setattr(ia.httpx, "AsyncClient", lambda **k: x)
        async def nada(_): return None
        monkeypatch.setattr(ia.asyncio, "sleep", nada)
        ia._sin_hasta.clear()
        return x
    return f


def test_pregunta_con_vueltas(client, con_ia, db):
    busca = {"type": "tool_use", "id": "t1", "name": "buscar_precio", "input": {"textos": ["cemento"]}}
    x = con_ia(ok(busca), ok({"type": "tool_use", "id": "t2", "name": "ensenar_precio", "input": {"lineas": [{"id": "gas.1"}]}}))
    n = pon(client, {"texto": "Dos sacos de cal", "lista": "traer", "pide": "Manolo"})[0]
    q = {"pregunta": "¿A cómo está el cemento?", "historial": [{"de": "app", "t": "suelto"}, {"de": "yo", "t": "hola"}, {"de": "app", "t": "Dime"}], "pantalla": "Hoy"}
    r = client.post("/api/v27/asistente", json=q).json()
    assert r["contenido"] == [PIENSA, busca] and f"[{n['id']}] traer de Valdedo: Dos sacos de cal (lo pidió Manolo)" in r["situacion"]
    p = x.pedido[0]
    assert p["model"] == settings.claude_model_asistente and p["output_config"] == {"effort": "medium"} and "temperature" not in p and "tool_choice" not in p
    assert [m["role"] for m in p["messages"]] == ["user", "assistant", "user"]           # empieza por quien pregunta y termina en él
    assert "lo pidió Manolo" not in p["system"][0]["text"]                                     # lo que cambia no va en las instrucciones
    # La segunda vuelta lleva lo mismo delante, con lo que pensó sin tocar
    pon(client, {"texto": "Otra cosa"})
    r2 = client.post("/api/v27/asistente", json={**q, "situacion": r["situacion"], "modelo": r["modelo"], "nada": ["codo raro"],
                                                 "vueltas": [{"contenido": r["contenido"], "resultados": [{"id": "t1", "texto": "gas.1 Cemento"}]}]}).json()
    assert r2["contenido"][1]["name"] == "ensenar_precio"
    m = x.pedido[1]["messages"]
    assert m[:3] == p["messages"] and m[3] == {"role": "assistant", "content": [PIENSA, busca]}
    assert m[4]["content"] == [{"type": "tool_result", "tool_use_id": "t1", "content": "gas.1 Cemento"}]
    e = client.get("/api/v27/asistente").json()
    assert e["preguntas"] == 1 and e["ia"] and not e["voz"] and e["nada"] == ["codo raro"] and 0 < e["gasto"] < 0.01


def test_si_el_pequeno_no_puede_contesta_el_otro(client, con_ia, monkeypatch):
    texto = {"type": "text", "text": "Nada pendiente."}
    x = con_ia((404, {"error": {"message": "model"}}), ok(texto, parada="end_turn"), ok(texto, parada="end_turn"))
    r = client.post("/api/v27/asistente", json={"pregunta": "¿Qué tengo?"}).json()
    assert r["modelo"] == settings.claude_model_lectura and "output_config" not in x.pedido[1]
    client.post("/api/v27/asistente", json={"pregunta": "¿Y ahora?"})
    assert x.pedido[2]["model"] == settings.claude_model_lectura                           # no insiste con el que no tiene
    # Se niega, se corta o contesta vacío: también prueba con el otro, y si ninguno puede lo dice en cristiano
    for mala in (ok(parada="refusal"), ok(texto, parada="max_tokens"), ok(parada="end_turn")):
        con_ia(mala, ok(texto, parada="end_turn"))
        assert client.post("/api/v27/asistente", json={"pregunta": "x"}).json()["contenido"][1] == texto
    con_ia(ok(parada="refusal"), ok(parada="refusal"))
    r = client.post("/api/v27/asistente", json={"pregunta": "x"})
    assert r.status_code == 503 and "de otra forma" in r.json()["detail"]
    con_ia(*[(529, {})] * 3)
    r = client.post("/api/v27/asistente", json={"pregunta": "x"})
    assert r.status_code == 503 and "saturada" in r.json()["detail"]


def test_si_cambia_de_modelo_no_manda_lo_que_penso_el_otro():
    v = [{"contenido": [PIENSA, {"type": "tool_use", "id": "a", "name": "mirar", "input": {}}, {"type": "raro"}], "resultados": [{"id": "a", "texto": ""}]}]
    m = ia.mensajes([], "s", "p", v, con_pensado=False)
    assert m[1]["content"] == [{"type": "tool_use", "id": "a", "name": "mirar", "input": {}}] and m[2]["content"][0]["content"] == "(nada)"


def test_tope_de_gasto(client, con_ia, db, monkeypatch):
    con_ia()
    db.add(AsistenteUso(persona="andres", modelo="m", coste=settings.asistente_tope))
    db.commit()
    r = client.post("/api/v27/asistente", json={"pregunta": "x"})
    assert r.status_code == 429 and "tope" in r.json()["detail"]
    assert pon(client, {"texto": "A mano sí"})[0]["id"]
    db.query(AsistenteUso).update({"at": datetime.utcnow() - timedelta(days=40)})          # lo de otros meses no cuenta
    db.commit()
    assert client.get("/api/v27/asistente").json()["gasto"] == 0


def test_voz(client, monkeypatch, con_ia):
    monkeypatch.setattr(settings, "voz_clave", "")
    audio = {"audio": ("voz.m4a", b"0" * 900, "audio/mp4")}
    assert "teclado" in client.post("/api/v27/asistente/voz", files=audio).json()["detail"]
    monkeypatch.setattr(settings, "voz_clave", "v")

    class V(IA):
        async def post(self, url, headers, data, files):
            self.pedido.append((url, data, files["file"][0], files["file"][2]))
            return await IA.post(self, url, data, headers)
    x = V((200, {"text": " Tengo que traer el Pladur ", "usage": {"prompt_audio_seconds": 6}}))
    monkeypatch.setattr(ia.httpx, "AsyncClient", lambda **k: x)
    assert client.post("/api/v27/asistente/voz", files=audio).json() == {"texto": "Tengo que traer el Pladur"}
    assert x.pedido[0][1] == {"model": settings.voz_modelo, "language": "es"} and x.pedido[0][2:] == ("voz.m4a", "audio/mp4")
    assert client.post("/api/v27/asistente/voz", files={"audio": ("v", b"1", "audio/mp4")}).status_code == 422


def test_herramientas_bien_hechas():
    N = [h["name"] for h in ia.HERRAMIENTAS]
    assert len(N) == len(set(N))
    for h in ia.HERRAMIENTAS:
        assert set(h["input_schema"]["required"]) <= set(h["input_schema"]["properties"])
        if h["name"] not in ("buscar_precio", "mirar"):
            assert h["name"] in ia.INSTRUCCIONES, h["name"]
