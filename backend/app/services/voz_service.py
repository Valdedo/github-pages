"""El oído y la voz del asistente (31/12/2026): lo que dice Andrés, en texto; y lo que se le contesta, con voz de persona.

Con una clave de ElevenLabs en `VOZ_CLAVE` van las dos cosas en la misma cuenta. La API de Anthropic no oye ni habla (solo texto e
imágenes), y ni el dictado ni la voz del iPhone le valían: «la mitad de las palabras no las entiende», «es muy robótica».
Con `VOZ_URL` se puede usar para el oído otro servicio con la dirección «/v1/audio/transcriptions»; entonces no hay voz de persona.

Las voces salen de la biblioteca de ElevenLabs (español de España) y se elige en Más → Asistente. Por la API solo dejan usarlas con un
plan de pago (el Starter basta): si no, contestan 402 y se dice.
"""
import logging
import time
from typing import Optional

import httpx

from app.config import settings
from app.services.asistente_service import IAError

logger = logging.getLogger(__name__)
API = "https://api.elevenlabs.io/v1"
# Dólares, mirados el 31/12/2026: el oído, 0,20 la hora (+20 % por las palabras de la casa); la voz, 0,04 las mil letras
OIDO_HORA, VOZ_MIL = 0.24, 0.04
MAX_LETRAS = 1500

# Lo que un oído de fuera no conoce. No pasar de 100 (a partir de ahí cobran 20 segundos por cada frase) ni meter nombres de clientes.
PALABRAS = """Casa Fonso|Valdedo|Villayón|Boal|Llaviada|Navia|Coaña|Illano|Pesoz|Grandas de Salime|Doiras|Serandinas|Trelles|Trasmonte|Ponticiella|Arbón|Oneta|Rozadas|Armal|Prelo
Andrés|Patricia|Oscar|Melchor|Manolo
Zabaleta|Isoltubex|Inyectometal|Cofan|Caminoval|El Sabio|Construdeco|Hierros Santander|Silva Moreira|Cristacer|Roca|Hergóm|Lacunza|Bronpi|Grupo Puma|Tudela Veguín|Almacenes Blanco|Biona|Genebre|Ceys
Pladur|Dinak|Iberplast|Prefasec|Repsol|Cepsa|Campingaz|TreyFACT|Iveco
albarán|albaranes|montante|canal|perlita|rasillón|machihembrado|piedra país|árido|cemento cola|mortero|yeso|cal|teja|uralita|cumbrera|codo|manguito|machón|racor|latiguillo|flotador|sumidero|rejilla|mallazo|ferralla|corrugado|tubo cuadrado|pletina|tirafondo|varilla roscada|abarcón|abrazadera|taco|nudo fijo|sombrerete|doble pared|pellets|pienso|avena|palé|hormigonera|carretilla|plato de ducha|mampara""".replace("\n", "|").split("|")

_cli: Optional[httpx.AsyncClient] = None


def _cliente() -> httpx.AsyncClient:
    """Uno para todas: abrir la conexión cada vez se nota al hablar."""
    global _cli
    if _cli is None or _cli.is_closed:
        _cli = httpx.AsyncClient(timeout=httpx.Timeout(45, connect=10))
    return _cli


def oye() -> bool:
    return bool(settings.voz_clave)


def habla() -> bool:
    return oye() and not settings.voz_url


def _motivo(r: httpx.Response) -> str:
    try:
        d = r.json()
        return str(d.get("detail", d)).lower() if isinstance(d, dict) else str(d).lower()
    except ValueError:
        return (r.text or "").lower()


async def _eleven(metodo: str, ruta: str, **k) -> httpx.Response:
    try:
        return await _cliente().request(metodo, ruta if ruta.startswith("https://") else API + ruta, headers={"xi-api-key": settings.voz_clave}, **k)
    except httpx.HTTPError as e:
        raise IAError("No se pudo conectar con el servicio de voz. Prueba otra vez.") from e


def _fallo(r: httpx.Response, que: str) -> IAError:
    m = _motivo(r)
    logger.warning("%s: %s %s", que, r.status_code, m[:300])
    if "quota" in m or "credit" in m:
        return IAError("Se ha acabado el saldo de este mes en ElevenLabs.")
    if r.status_code == 402 or "paid_plan" in m:
        return IAError("Para usar esa voz hace falta el plan Starter de ElevenLabs.")
    if "missing_permissions" in m:
        return IAError("A la clave de ElevenLabs le faltan permisos: quítale «Restrict Key».")
    if r.status_code in (401, 403):
        return IAError("La clave de la voz no vale. Revísala en Railway.")
    if r.status_code == 429:
        return IAError("El servicio de voz está saturado. Prueba otra vez en un momento.")
    return IAError(que + ". Prueba otra vez.")


# ── El oído ────────────────────────────────────────────────────
async def _otro_oido(audio: bytes, nombre: str, tipo: str) -> dict:
    try:
        r = await _cliente().post(settings.voz_url, headers={"Authorization": f"Bearer {settings.voz_clave}"},
                                  data={"model": settings.voz_modelo, "language": "es"}, files={"file": (nombre, audio, tipo)})
    except httpx.HTTPError as e:
        raise IAError("No se pudo pasar la voz a texto. Prueba otra vez.") from e
    if r.status_code != 200:
        raise _fallo(r, "No se pudo pasar la voz a texto")
    d = r.json()
    return {"texto": (d.get("text") or "").strip(), "segundos": (d.get("usage") or {}).get("prompt_audio_seconds") or 0}


async def a_texto(audio: bytes, nombre: str, tipo: str) -> dict:
    """Lo grabado, en texto: {texto, segundos}."""
    if not oye():
        raise IAError("Hablar todavía no está puesto. Usa el micrófono del teclado.")
    if settings.voz_url:
        return await _otro_oido(audio, nombre, tipo)
    base = {"model_id": settings.oido_modelo, "language_code": "es", "tag_audio_events": "false"}
    # Si algún campo de los finos no le gusta, se pide otra vez con lo justo: entender un poco peor es mejor que no entender
    for datos in ({**base, "no_verbatim": "true", "keyterms": PALABRAS}, {**base, "model_id": "scribe_v2"}):
        r = await _eleven("POST", "/speech-to-text", data=datos, files={"file": (nombre, audio, tipo)})
        if r.status_code not in (400, 404, 422):
            break
        logger.warning("Oído: %s %s", r.status_code, _motivo(r)[:300])
    if r.status_code != 200:
        raise _fallo(r, "No se pudo pasar la voz a texto")
    d = r.json()
    fin = max((w.get("end") or 0 for w in d.get("words") or []), default=0)
    return {"texto": (d.get("text") or "").strip(), "segundos": d.get("audio_duration_secs") or fin}


# ── La voz ─────────────────────────────────────────────────────
_voces: dict = {"at": 0.0, "L": []}


def _voz(v: dict) -> dict:
    """Una voz de la biblioteca, con lo que hace falta para elegirla. La muestra, la que hable en español de España."""
    es = [x for x in v.get("verified_languages") or [] if x.get("language") == "es"]
    es.sort(key=lambda x: x.get("locale") != "es-ES")
    return {"id": v["voice_id"], "de": v.get("public_owner_id") or "", "nombre": (v.get("name") or "Sin nombre").split(" - ")[0].strip()[:60],
            "mujer": {"female": True, "male": False}.get(v.get("gender")), "mia": False, "edad": v.get("age") or "", "uso": v.get("use_case") or "",
            "muestra": next((x["preview_url"] for x in es if x.get("preview_url")), None) or v.get("preview_url") or ""}


async def _mias() -> list:
    """Las que ya tiene guardadas en su cuenta: hizo ahí la locución del vídeo del escaparate. Si la clave no deja verlas, no pasa nada."""
    r = await _eleven("GET", "https://api.elevenlabs.io/v2/voices", params={"voice_type": "non-default", "page_size": 50})
    if r.status_code != 200:
        logger.warning("Voces de la cuenta: %s %s", r.status_code, _motivo(r)[:200])
        return []
    return [{**_voz({**(v.get("labels") or {}), **v}), "de": "", "mia": True} for v in r.json().get("voices") or [] if v.get("voice_id") and v.get("category") != "premade"]


async def voces() -> list:
    """Las de su cuenta y, detrás, las de España de la biblioteca, las más usadas primero."""
    if _voces["L"] and time.time() - _voces["at"] < 600:
        return _voces["L"]
    L = await _mias()
    vistas, suyas = {v["id"] for v in L}, len(L)
    for filtro in ({"locale": "es-ES"}, {"accent": "peninsular"}):
        if len(L) - suyas >= 8:
            break
        r = await _eleven("GET", "/shared-voices", params={"language": "es", "page_size": 60, "sort": "usage_character_count_1y", **filtro})
        if r.status_code != 200:
            if L:
                break
            raise _fallo(r, "No se pudo leer la lista de voces")
        for v in r.json().get("voices") or []:
            if v.get("voice_id") and v["voice_id"] not in vistas and (v.get("rate") or 1) <= 1:      # las hay que cobran más
                vistas.add(v["voice_id"])
                L.append(_voz(v))
    L = L[:suyas + 30]
    _voces.update(at=time.time(), L=L)
    return L


async def voz_de_serie() -> dict:
    """Mientras no elija una: la primera de su cuenta y, si no tiene, la más usada de las hechas para conversar."""
    L = await voces()
    if not L:
        raise IAError("No hay ninguna voz de España en la biblioteca.")
    return L[0] if L[0]["mia"] else next((v for v in L if "convers" in v["uso"]), L[0])


async def anadir(voz: str, de: str, nombre: str) -> bool:
    """La pone en la cuenta. Si ya estaba, da error y no pasa nada."""
    if not de:
        return False
    r = await _eleven("POST", f"/voices/add/{de}/{voz}", json={"new_name": nombre or "Asistente"})
    if r.status_code != 200:
        logger.info("Añadir la voz: %s %s", r.status_code, _motivo(r)[:200])
    return r.status_code == 200


_sin_modelo: set = set()


async def hablar(texto: str, voz: str, de: str = "", nombre: str = "") -> bytes:
    """El texto dicho con esa voz, en MP3."""
    modelos = [m for m in dict.fromkeys((settings.habla_modelo, "eleven_flash_v2_5")) if m not in _sin_modelo] or ["eleven_flash_v2_5"]
    puesta, r = False, None
    for i, m in enumerate(modelos):
        while True:
            r = await _eleven("POST", f"/text-to-speech/{voz}/stream", params={"output_format": "mp3_44100_64"},
                              json={"text": texto[:MAX_LETRAS], "model_id": m, "language_code": "es"})
            if r.status_code == 200 and r.content:
                return r.content
            if not puesta and r.status_code in (400, 404) and "voice" in _motivo(r):      # todavía no estaba en la cuenta
                puesta = True
                if await anadir(voz, de, nombre):
                    continue
            break
        if r.status_code not in (400, 404, 422) or i == len(modelos) - 1:
            break
        logger.warning("La voz %s no va con %s: %s", voz, m, _motivo(r)[:200])
        if "model" in _motivo(r):
            _sin_modelo.add(m)
    raise _fallo(r, "No se pudo leer en alto")
