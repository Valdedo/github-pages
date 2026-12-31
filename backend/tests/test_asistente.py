"""El asistente y los apuntes personales de Andrés (enero de 2027; datos inventados, con una IA de mentira que contesta como la de verdad)."""
import asyncio
from datetime import datetime, timedelta

import httpx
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


def test_los_apuntes_solo_andres(client, con_codigos, monkeypatch):
    monkeypatch.setattr(settings, "anthropic_api_key", "k")
    con_codigos("andres")
    a = pon(client, {"texto": "Solo para mí"})[0]
    for p in ("patricia", "oscar", "tienda", "melchor", "manolo", "pda"):
        con_codigos(p)
        for r in (client.get("/api/v27/apuntes"), client.post("/api/v27/apuntes", json={"apuntes": [{"texto": "x"}]}),
                  client.put("/api/v27/apuntes", json={"cambios": [{"id": a["id"], "hecho": True}]}), client.delete(f"/api/v27/apuntes/{a['id']}"),
                  client.post("/api/v27/asistente/voz", files={"audio": ("a.m4a", b"0" * 900, "audio/mp4")}), client.get("/api/v27/asistente/voces"),
                  client.put("/api/v27/asistente/agente", json={"id": None}), client.put("/api/v27/asistente/quien", json={"persona": "oscar", "puesto": True})):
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


VOCES = {"voices": [
    {"voice_id": "vozcara0001", "public_owner_id": "du0", "name": "Cara", "gender": "male", "rate": 2, "preview_url": "https://x/0.mp3"},
    {"voice_id": "vozuno00001", "public_owner_id": "du1", "name": "Martín - Cercano", "gender": "male", "age": "young", "use_case": "narrative_story", "rate": 1,
     "preview_url": "https://x/en.mp3", "verified_languages": [{"language": "es", "locale": "es-MX", "preview_url": "https://x/mx.mp3"}, {"language": "es", "locale": "es-ES", "preview_url": "https://x/es.mp3"}]},
    {"voice_id": "vozdos00001", "public_owner_id": "du2", "name": "Lucía", "gender": "female", "use_case": "conversational", "preview_url": "https://x/2.mp3"}]}


@pytest.fixture
def eleven(monkeypatch):
    """ElevenLabs de mentira: contesta lo que diga `como` (por ruta) y guarda lo que se le pide."""
    from app.services import voz_service as v
    pedido, como = [], {"/v1/shared-voices": (200, VOCES)}

    def contesta(q):
        pedido.append(q)
        for k, r in como.items():
            if q.url.path.startswith(k):
                r = r(q) if callable(r) else r
                return httpx.Response(r[0], **({"content": r[1]} if isinstance(r[1], bytes) else {"json": r[1]}))
        return httpx.Response(404, json={"detail": {"status": "not_found"}})
    monkeypatch.setattr(settings, "voz_clave", "sk_x")
    monkeypatch.setattr(v, "_cliente", lambda: httpx.AsyncClient(transport=httpx.MockTransport(contesta)))
    v._voces.update(at=0.0, L=[])
    v._sin_modelo.clear()
    return pedido, como


AUDIO = {"audio": ("voz.m4a", b"0" * 900, "audio/mp4")}


def test_oido(client, monkeypatch, eleven, db):
    pedido, como = eleven
    como["/v1/speech-to-text"] = (200, {"text": " Tengo que traer el Pladur ", "words": [{"text": "Tengo", "end": 0.4}, {"text": "Pladur", "end": 36.0}]})
    assert client.post("/api/v27/asistente/voz", files=AUDIO).json() == {"texto": "Tengo que traer el Pladur"}
    q, cuerpo = pedido[0], pedido[0].content.decode("latin1")
    assert q.headers["xi-api-key"] == "sk_x" and "scribe_v3" in cuerpo and cuerpo.count('name="keyterms"') <= 100 and "Valdedo" in cuerpo
    assert db.query(AsistenteUso).one().coste == pytest.approx(0.0024)
    assert client.post("/api/v27/asistente/voz", files={"audio": ("v", b"1", "audio/mp4")}).status_code == 422
    # si no admite algún campo, se pide con lo justo
    como["/v1/speech-to-text"] = lambda q: (422, {"detail": [{"msg": "keyterms"}]}) if b"keyterms" in q.content else (200, {"text": "Vale"})
    assert client.post("/api/v27/asistente/voz", files=AUDIO).json() == {"texto": "Vale"}
    como["/v1/speech-to-text"] = (401, {"detail": {"status": "invalid_api_key"}})
    assert "Railway" in client.post("/api/v27/asistente/voz", files=AUDIO).json()["detail"]
    monkeypatch.setattr(settings, "voz_clave", "")
    assert "teclado" in client.post("/api/v27/asistente/voz", files=AUDIO).json()["detail"]


def test_habla_con_la_voz_elegida(client, eleven, db):
    pedido, como = eleven
    como["/v1/text-to-speech/"] = (200, b"ID3mp3")
    r = client.post("/api/v27/asistente/habla", json={"texto": "Apuntado."})
    assert r.content == b"ID3mp3" and r.headers["content-type"] == "audio/mpeg"
    assert "vozdos00001" in pedido[-1].url.path          # sin elegir: la primera hecha para conversar
    d = client.get("/api/v27/asistente/voces").json()
    assert [(v["nombre"], v["mujer"], v["muestra"]) for v in d["voces"]] == [("Martín", False, "https://x/es.mp3"), ("Lucía", True, "https://x/2.mp3")]
    assert d["puesta"] == "vozdos00001"
    client.put("/api/v27/asistente/voces", json={"id": "vozuno00001", "de": "du1", "nombre": "Martín"})
    assert client.get("/api/v27/asistente").json()["voz_nombre"] == "Martín"
    # todavía no está en la cuenta: se añade y se repite
    puestas = set()
    como["/v1/voices/add/"] = lambda q: (puestas.add(q.url.path.split("/")[-1]) or 200, {"voice_id": "vozuno00001"})
    como["/v1/text-to-speech/"] = lambda q: (200, b"ID3b") if "vozuno00001" in puestas else (404, {"detail": {"status": "voice_not_found"}})
    assert client.post("/api/v27/asistente/habla", json={"texto": "Hola"}).content == b"ID3b"
    assert client.put("/api/v27/asistente/voces", json={"id": "../x"}).status_code == 422


def test_las_voces_de_su_cuenta_van_delante(client, eleven):
    pedido, como = eleven
    como["/v2/voices"] = (200, {"voices": [{"voice_id": "suya00000001", "name": "Andres", "category": "professional", "labels": {"gender": "male"}, "preview_url": "https://x/a.mp3"},
                                           {"voice_id": "vozdos00001", "name": "Lucía", "category": "professional", "labels": {}}, {"voice_id": "vieja0000001", "name": "Sarah", "category": "premade"}]})
    d = client.get("/api/v27/asistente/voces").json()
    assert [(v["nombre"], v["mia"], v["mujer"]) for v in d["voces"]] == [("Andres", True, False), ("Lucía", True, None), ("Martín", False, False)]
    assert d["puesta"] == "suya00000001"


def test_habla_cambia_de_modelo_y_dice_lo_que_falla(client, eleven):
    _, como = eleven
    como["/v1/text-to-speech/"] = lambda q: (200, b"ID3") if b"flash" in q.content else (400, {"detail": {"status": "model_not_found"}})
    assert client.post("/api/v27/asistente/habla", json={"texto": "Hola"}).status_code == 200
    for r, dice in (((402, {"detail": {"code": "paid_plan_required"}}), "Starter"), ((401, {"detail": {"status": "quota_exceeded"}}), "saldo"),
                    ((401, {"detail": {"status": "missing_permissions"}}), "permisos"), ((500, {}), "Prueba otra vez")):
        como["/v1/text-to-speech/"] = r
        assert dice in client.post("/api/v27/asistente/habla", json={"texto": "Hola"}).json()["detail"]


def test_hablando_se_lo_dice_a_la_ia(client, con_ia):
    x = con_ia(ok({"type": "text", "text": "Dime."}, parada="end_turn"))
    client.post("/api/v27/asistente", json={"pregunta": "hola", "hablando": True})
    assert ia.HABLANDO in str(x.pedido[0])


def test_herramientas_bien_hechas():
    N = [h["name"] for h in ia.HERRAMIENTAS]
    assert len(N) == len(set(N))
    for h in ia.HERRAMIENTAS:
        assert set(h["input_schema"]["required"]) <= set(h["input_schema"]["properties"])
        if h["name"] not in ("buscar_precio", "mirar"):
            assert h["name"] in ia.INSTRUCCIONES, h["name"]


def test_agente_de_voz(client, db):
    assert client.get("/api/v27/asistente").json()["agente"] is None
    for malo in ("agent_", "otro_2801mb5wbs6x", "agent_x' or 1"):
        assert client.put("/api/v27/asistente/agente", json={"id": malo}).status_code == 422
    assert client.put("/api/v27/asistente/agente", json={"id": "agent_prueba1234567890"}).status_code == 200
    client.post("/api/v27/asistente/hablado", json={"preguntas": 3, "nada": ["alfombra persa"]})
    d = client.get("/api/v27/asistente").json()
    assert d["agente"] == "agent_prueba1234567890" and d["preguntas"] == 3 and d["gasto"] == 0 and d["nada"] == ["alfombra persa"]
    client.put("/api/v27/asistente/agente", json={"id": None})
    assert client.get("/api/v27/asistente").json()["agente"] is None


# ── Javi para la tienda ──
def test_la_tienda_tiene_a_javi_sin_nada_de_andres(client, con_codigos, con_ia, db, monkeypatch):
    con_codigos("andres")
    pon(client, {"texto": "Regalo de Patricia", "lista": "traer"})
    client.put("/api/v27/asistente/agente", json={"id": "agent_0123456789abc"})
    x = con_ia(ok({"type": "text", "text": "Dime."}, parada="end_turn"), ok({"type": "text", "text": "Dime."}, parada="end_turn"), ok({"type": "text", "text": "Dime."}, parada="end_turn"))
    for p, dice in (("patricia", "Patricia, que está en caja"), ("oscar", "Oscar, de la tienda"), ("tienda", "no sabes quién es")):
        con_codigos(p)
        monkeypatch.setattr(ia, "RAMA_TIENDA", "")
        e = client.get("/api/v27/asistente").json()
        assert e == {"ia": True, "puesto": True, "agente": None, "rama": None}          # sin su versión, no se le da la de Andrés
        monkeypatch.setattr(ia, "RAMA_TIENDA", "agtbrch_1")
        assert client.get("/api/v27/asistente").json() == {"ia": True, "puesto": True, "agente": "agent_0123456789abc", "rama": "agtbrch_1"}
        r = client.post("/api/v27/asistente", json={"pregunta": "¿Qué tiene que traer Andrés?"})
        assert r.status_code == 200
        todo = str(x.pedido[-1])
        assert dice in todo and "Regalo" not in todo and "puntes pendientes" not in todo
        assert x.pedido[-1]["system"][0]["text"] == ia.INSTRUCCIONES_TIENDA
        assert {h["name"] for h in x.pedido[-1]["tools"]} == {"apuntar", "buscar_precio", "ensenar_precio", "ultima_compra", "mirar", "ensenar", "abrir", "preparar", "guardar"}
        assert "vencimientos" not in str([h["input_schema"] for h in x.pedido[-1]["tools"]])
        assert db.query(AsistenteUso).order_by(AsistenteUso.id.desc()).first().persona == p
    for p in ("melchor", "manolo", "pda"):
        con_codigos(p)
        assert client.get("/api/v27/asistente").status_code == 403 and client.post("/api/v27/asistente", json={"pregunta": "hola"}).status_code == 403


def test_andres_se_lo_quita_a_uno(client, con_codigos, con_ia):
    con_ia(ok({"type": "text", "text": "Dime."}, parada="end_turn"))
    con_codigos("andres")
    assert client.put("/api/v27/asistente/quien", json={"persona": "oscar", "puesto": False}).json() == {"sin": ["oscar"]}
    assert client.get("/api/v27/asistente").json()["sin"] == ["oscar"]
    con_codigos("oscar")
    assert client.get("/api/v27/asistente").json()["puesto"] is False
    assert client.post("/api/v27/asistente", json={"pregunta": "hola"}).status_code == 403
    con_codigos("patricia")
    assert client.post("/api/v27/asistente", json={"pregunta": "hola"}).status_code == 200
    con_codigos("andres")
    assert client.put("/api/v27/asistente/quien", json={"persona": "oscar", "puesto": True}).json() == {"sin": []}
    assert client.put("/api/v27/asistente/quien", json={"persona": "melchor", "puesto": True}).status_code == 422


def test_lo_que_dicen_los_demas_le_llega_a_andres(client, con_codigos, con_ia, monkeypatch):
    from app.services import push_service
    dicho = []
    monkeypatch.setattr(push_service, "avisar", lambda f, t, x, url="/", etiqueta=None, **k: dicho.append((t, x, url, etiqueta, k)))
    nota = lambda **k: client.post("/api/v27/notas", json=k)  # noqa: E731
    con_codigos("oscar")
    nota(tipo="falta", texto="Racores macho de 20")
    assert dicho == [("Oscar: falta en la tienda", "Racores macho de 20", "/#faltas", "faltas", {"callado": True})]
    con_codigos("patricia")
    nota(tipo="falta", texto="Silicona neutra")
    assert dicho[-1][:2] == ("Faltan 2 cosas en la tienda", "Silicona neutra (Patricia); Racores macho de 20 (Oscar)")
    nota(tipo="recado", texto="Ha llamado el de Roca", para="andres")
    nota(tipo="recado", texto="Cosa de Oscar", para="oscar")
    con_codigos("andres")
    n = len(dicho)
    nota(tipo="falta", texto="La mía")
    assert len(dicho) == n                                                     # lo que apunta él no le suena
    x = con_ia(ok({"type": "text", "text": "Dos cosas."}, parada="end_turn"))
    client.post("/api/v27/asistente", json={"pregunta": "¿Qué me han dicho?"})
    t = x.pedido[0]["messages"][-1]["content"][0]["text"]
    assert "Racores macho de 20 | falta en la tienda, de Oscar, hoy" in t and "Ha llamado el de Roca | recado, de Patricia, hoy" in t
    assert "Cosa de Oscar" not in t and "La mía" not in t
