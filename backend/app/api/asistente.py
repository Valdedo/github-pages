"""El asistente (Andrés y, desde el 2 de enero de 2027, también la tienda) y los apuntes personales de Andrés.

- `/api/v27/apuntes`: el cuaderno de cada uno. Van por persona y el servidor no se los da a nadie más, ni con el código de la tienda.
- `/api/v27/asistente`: puente con la IA. Cada uno con lo suyo: la tienda no recibe nada de los apuntes (`_quien`). Una llamada por vuelta; las herramientas las ejecuta el aparato y vuelve con el resultado.
- `/api/v27/asistente/voz`: lo grabado, en texto; `/habla`: el texto, dicho; `/voces`: elegir la voz (si hay `VOZ_CLAVE`).
- `/api/v27/asistente/quien`: Andrés se lo quita o se lo pone a cada uno.
- `/api/v27/asistente/agente`: qué agente de voz de ElevenLabs contesta al hablar; `/hablado`: cuánto se le preguntó hablando.
- `arrancar_recordatorios`: los apuntes con hora avisan a su hora; los que solo tienen día, a las 8 de la mañana, todos juntos.
"""
import logging
import re
import threading
import time
from datetime import date, datetime, timedelta
from typing import Literal, Optional
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.version27 import ANDRES, TIENDA, _persona, _rol
from app.config import settings
from app.database import get_db
from app.models.app_settings import get_or_create_settings
from app.models.asistente import Apunte, AsistenteUso
from app.models.version27 import NotaTienda
from app.services import asistente_service as ia
from app.services import push_service
from app.services import voz_service as oido

logger = logging.getLogger(__name__)
TZ = ZoneInfo("Europe/Madrid")
router = APIRouter(prefix="/api/v27", tags=["asistente"], dependencies=[TIENDA])   # lo que es solo de Andrés lo dice cada ruta
MAX_ABIERTOS = 400
POR_LA_MANANA = 8


def _yo(request: Request) -> str:
    return _persona(request) or "andres"


# ── Los apuntes ────────────────────────────────────────────────
class _Campos(BaseModel):
    @field_validator("texto", "pide", "dia", "hora", mode="before", check_fields=False)
    @classmethod
    def _limpia(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("hora", check_fields=False)
    @classmethod
    def _hora(cls, v):
        if not v:
            return None
        m = re.fullmatch(r"(\d{1,2})[:.h](\d{2})", v)
        if not m or int(m[1]) > 23 or int(m[2]) > 59:
            raise ValueError("La hora no se entiende")
        return f"{int(m[1]):02d}:{m[2]}"

    @field_validator("dia", mode="before", check_fields=False)
    @classmethod
    def _dia(cls, v):
        return v or None


class ApunteIn(_Campos):
    texto: str = Field(min_length=1, max_length=2000)
    lista: Literal["traer", "llevar", "hacer"] = "hacer"
    pide: Optional[str] = Field(default=None, max_length=80)
    dia: Optional[date] = None
    hora: Optional[str] = Field(default=None, max_length=5)
    clave: Optional[str] = Field(default=None, max_length=40)


class ApuntesIn(BaseModel):
    apuntes: list[ApunteIn] = Field(min_length=1, max_length=100)


class ApunteCambio(_Campos):
    id: int
    hecho: Optional[bool] = None
    texto: Optional[str] = Field(default=None, max_length=2000)
    lista: Optional[Literal["traer", "llevar", "hacer"]] = None
    pide: Optional[str] = Field(default=None, max_length=80)
    dia: Optional[date] = None
    hora: Optional[str] = Field(default=None, max_length=5)


class CambiosIn(BaseModel):
    cambios: list[ApunteCambio] = Field(min_length=1, max_length=100)


def _a(x: Apunte) -> dict:
    return {"id": x.id, "texto": x.texto, "lista": x.lista, "pide": x.pide, "dia": x.dia.isoformat() if x.dia else None, "hora": x.hora,
            "clave": x.clave, "created_at": x.created_at.isoformat(), "hecho_at": x.hecho_at.isoformat() if x.hecho_at else None}


def _abiertos(db: Session, yo: str) -> list:
    return db.query(Apunte).filter(Apunte.persona == yo, Apunte.hecho_at.is_(None)).order_by(Apunte.id).limit(MAX_ABIERTOS).all()


def _hechos(db: Session, yo: str, dias: int, n: int) -> list:
    return (db.query(Apunte).filter(Apunte.persona == yo, Apunte.hecho_at >= datetime.utcnow() - timedelta(days=dias))
            .order_by(Apunte.hecho_at.desc()).limit(n).all())


@router.get("/apuntes", dependencies=[ANDRES])
def apuntes(request: Request, db: Session = Depends(get_db)):
    yo = _yo(request)
    return {"abiertos": [_a(x) for x in _abiertos(db, yo)], "hechos": [_a(x) for x in _hechos(db, yo, 60, 100)]}


@router.post("/apuntes", dependencies=[ANDRES])
def apuntar(d: ApuntesIn, request: Request, db: Session = Depends(get_db)):
    """Guarda apuntes. Con `clave`, mandarlo dos veces (sin cobertura) no lo repite: devuelve el que había."""
    yo, o = _yo(request), []
    if db.query(Apunte).filter(Apunte.persona == yo, Apunte.hecho_at.is_(None)).count() + len(d.apuntes) > MAX_ABIERTOS:
        raise HTTPException(422, "Hay demasiados apuntes sin hacer. Tacha los que ya estén.")
    for a in d.apuntes:
        x = db.query(Apunte).filter(Apunte.persona == yo, Apunte.clave == a.clave).first() if a.clave else None
        if not x:
            x = Apunte(persona=yo, texto=a.texto, lista=a.lista, pide=a.pide or None, dia=a.dia or (datetime.now(TZ).date() if a.hora else None), hora=a.hora, clave=a.clave)
            db.add(x)
            db.flush()
        o.append(x)
    db.commit()
    return [_a(x) for x in o]


@router.put("/apuntes", dependencies=[ANDRES])
def cambiar(d: CambiosIn, request: Request, db: Session = Depends(get_db)):
    """Cambia varios de una vez; solo lo que venga puesto. Vacío en `pide`, `dia` u `hora` lo quita."""
    yo, o = _yo(request), []
    for c in d.cambios:
        x = db.get(Apunte, c.id)
        if not x or x.persona != yo:
            continue
        puesto = c.model_fields_set
        if c.hecho is not None and bool(x.hecho_at) != c.hecho:
            x.hecho_at = datetime.utcnow() if c.hecho else None
        if c.texto:
            x.texto = c.texto
        if c.lista:
            x.lista = c.lista
        if "pide" in puesto:
            x.pide = c.pide or None
        if {"dia", "hora"} & puesto:
            if "dia" in puesto:
                x.dia = c.dia
                if not c.dia and "hora" not in puesto:
                    x.hora = None
            if "hora" in puesto:
                x.hora = c.hora
                if c.hora and not x.dia:
                    x.dia = datetime.now(TZ).date()
            x.avisado_at = None
        o.append(x)
    if not o:
        raise HTTPException(404, "Ese apunte ya no está")
    db.commit()
    return [_a(x) for x in o]


@router.delete("/apuntes/{aid}", dependencies=[ANDRES])
def quitar(aid: int, request: Request, db: Session = Depends(get_db)):
    x = db.get(Apunte, aid)
    if x and x.persona == _yo(request):
        db.delete(x)
        db.commit()
    return {"ok": True}


# ── La IA ──────────────────────────────────────────────────────
class Dicho(BaseModel):
    de: Literal["yo", "app"]
    t: str = Field(max_length=4000)


class Resultado(BaseModel):
    id: str = Field(max_length=100)
    texto: str = Field(max_length=20000)


class Vuelta(BaseModel):
    contenido: list[dict] = Field(min_length=1, max_length=40)
    resultados: list[Resultado] = Field(min_length=1, max_length=40)


class Pregunta(BaseModel):
    pregunta: str = Field(min_length=1, max_length=8000)
    historial: list[Dicho] = Field(default_factory=list, max_length=24)
    pantalla: str = Field(default="", max_length=400)
    situacion: Optional[str] = Field(default=None, max_length=60000)      # la de la primera llamada, para que no cambie entre vueltas
    vueltas: list[Vuelta] = Field(default_factory=list, max_length=6)
    modelo: Optional[str] = Field(default=None, max_length=60)
    nada: list[str] = Field(default_factory=list, max_length=8)           # precios que buscó y no están
    hablando: bool = False                                                # está hablando con él, no escribiendo


def _gastado(db: Session) -> float:
    h = datetime.now(TZ).replace(day=1, hour=0, minute=0, second=0, microsecond=0).astimezone(ZoneInfo("UTC")).replace(tzinfo=None)
    return db.query(func.coalesce(func.sum(AsistenteUso.coste), 0.0)).filter(AsistenteUso.at >= h).scalar() or 0.0


CON_JAVI = ("patricia", "oscar", "tienda")


def _sin(db: Session) -> list:
    """A quién se lo ha quitado Andrés."""
    return [p for p in (get_or_create_settings(db).asistente_sin or "").split(",") if p]


def _quien(request: Request, db: Session) -> Optional[str]:
    """Quién de la tienda pregunta (None: Andrés). Con el código compartido, «tienda»."""
    if _rol(request) == "admin":
        return None
    p = _persona(request)
    p = p if p in CON_JAVI else "tienda"
    if p in _sin(db):
        raise HTTPException(403, "Javi está quitado en este código")
    return p


def _dejado(db: Session) -> list:
    """Lo que Andrés tiene sin atender de los demás: lo que falta en la tienda y sus recados."""
    return (db.query(NotaTienda).filter(NotaTienda.hecho_at.is_(None), NotaTienda.de.isnot(None), NotaTienda.de != "andres",
                                        (NotaTienda.tipo == "falta") | (NotaTienda.para == "andres")).order_by(NotaTienda.id.desc()).limit(60).all())


@router.get("/asistente")
def estado(request: Request, db: Session = Depends(get_db)):
    """Qué está puesto y, para Andrés, qué se lleva gastado este mes."""
    if _rol(request) != "admin":
        p = _persona(request) or "tienda"
        rama = ia.RAMA_TIENDA                         # sin la suya, nada de hablar: la otra es la de Andrés
        return {"ia": bool(settings.anthropic_api_key), "puesto": p not in _sin(db), "agente": get_or_create_settings(db).voz_agente if rama else None, "rama": rama or None}
    h = datetime.now(TZ).replace(day=1, hour=0, minute=0, second=0, microsecond=0).astimezone(ZoneInfo("UTC")).replace(tzinfo=None)
    n = db.query(func.coalesce(func.sum(AsistenteUso.pregunta), 0)).filter(AsistenteUso.at >= h).scalar() or 0
    nada = [x.nada for x in db.query(AsistenteUso).filter(AsistenteUso.nada.isnot(None)).order_by(AsistenteUso.id.desc()).limit(60).all()]
    s = get_or_create_settings(db)
    return {"ia": bool(settings.anthropic_api_key), "agente": s.voz_agente, "voz": oido.oye(), "habla": oido.habla(), "voz_nombre": s.voz_nombre, "preguntas": int(n), "gasto": round(_gastado(db), 4),
            "tope": settings.asistente_tope, "sin": _sin(db), "nada": list(dict.fromkeys(t for x in nada for t in x.split(" | ")))[:20]}


class Quien(BaseModel):
    persona: Literal["patricia", "oscar", "tienda"]
    puesto: bool


@router.put("/asistente/quien", dependencies=[ANDRES])
def poner_a(d: Quien, db: Session = Depends(get_db)):
    L = [p for p in _sin(db) if p != d.persona] + ([] if d.puesto else [d.persona])
    get_or_create_settings(db).asistente_sin = ",".join(L) or None
    db.commit()
    return {"sin": L}


def _con_saldo(db: Session):
    if _gastado(db) >= settings.asistente_tope:
        raise HTTPException(429, f"El asistente ha llegado a su tope de este mes ({settings.asistente_tope:g} $). Lo demás de la app sigue igual.")


@router.post("/asistente")
async def preguntar(d: Pregunta, request: Request, db: Session = Depends(get_db)):
    q = _quien(request, db)
    yo = q or _yo(request)
    _con_saldo(db)
    ahora, pantalla = datetime.now(TZ), " ".join(d.pantalla.split())
    if d.vueltas and d.situacion:
        situacion = d.situacion
    elif q:
        situacion = ia.contexto(ahora, [], [], pantalla, d.hablando, quien=ia.QUIEN[q])
    else:
        situacion = ia.contexto(ahora, _abiertos(db, yo), _hechos(db, yo, 14, 30), pantalla, d.hablando, dejado=_dejado(db))
    try:
        r = await ia.preguntar([h.model_dump() for h in d.historial], situacion, d.pregunta.strip(), [v.model_dump() for v in d.vueltas], d.modelo, tienda=bool(q))
    except ia.IAError as e:
        raise HTTPException(503, str(e))
    for i, (modelo, uso) in enumerate(r["usos"]):
        db.add(AsistenteUso(persona=yo, modelo=modelo, pregunta=int(not d.vueltas and i == 0), coste=ia.coste(modelo, uso), salida=uso.get("output_tokens") or 0,
                            entrada=sum(uso.get(k) or 0 for k in ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")),
                            nada=" | ".join(t.strip()[:60] for t in d.nada if t.strip())[:300] or None if i == 0 else None))
    db.commit()
    return {"contenido": r["contenido"], "modelo": r["modelo"], "situacion": situacion}


class Agente(BaseModel):
    id: Optional[str] = Field(default=None, pattern=r"^agent_[a-z0-9]{10,60}$")


@router.put("/asistente/agente", dependencies=[ANDRES])
def poner_agente(d: Agente, db: Session = Depends(get_db)):
    """El agente de voz con el que se habla. No es una clave, pero gasta del plan de Andrés: por eso no va en el código (es público)."""
    get_or_create_settings(db).voz_agente = d.id
    db.commit()
    return {"ok": True}


class Hablado(BaseModel):
    preguntas: int = Field(ge=0, le=500)
    nada: list[str] = Field(default_factory=list, max_length=8)


@router.post("/asistente/hablado")
def hablado(d: Hablado, request: Request, db: Session = Depends(get_db)):
    """Al acabar de hablar: cuántas preguntas fueron y lo que buscó y no está. El gasto va en ElevenLabs, no aquí."""
    db.add(AsistenteUso(persona=_quien(request, db) or _yo(request), modelo="agente", pregunta=d.preguntas, coste=0.0, nada=" | ".join(t.strip()[:60] for t in d.nada if t.strip())[:300] or None))
    db.commit()
    return {"ok": True}


@router.post("/asistente/voz", dependencies=[ANDRES])
async def voz(request: Request, audio: UploadFile = File(...), db: Session = Depends(get_db)):
    datos = await audio.read(12 * 1024 * 1024 + 1)
    if len(datos) > 12 * 1024 * 1024:
        raise HTTPException(413, "Es demasiado largo. Dímelo en dos veces.")
    if len(datos) < 600:
        raise HTTPException(422, "No se oyó nada")
    _con_saldo(db)
    try:
        r = await oido.a_texto(datos, re.sub(r"[^\w.-]", "", audio.filename or "") or "voz.m4a", (audio.content_type or "audio/mp4").split(";")[0])
    except ia.IAError as e:
        raise HTTPException(503, str(e))
    db.add(AsistenteUso(persona=_yo(request), modelo="oido", coste=r["segundos"] / 3600 * oido.OIDO_HORA))
    db.commit()
    return {"texto": r["texto"]}


class Dilo(BaseModel):
    texto: str = Field(min_length=1, max_length=oido.MAX_LETRAS)


@router.post("/asistente/habla", dependencies=[ANDRES])
async def habla(d: Dilo, request: Request, db: Session = Depends(get_db)):
    """El texto, dicho con la voz elegida (MP3)."""
    if not oido.habla():
        raise HTTPException(404, "La voz todavía no está puesta")
    _con_saldo(db)
    s = get_or_create_settings(db)
    try:
        v = {"id": s.voz_id, "de": s.voz_de or "", "nombre": s.voz_nombre or ""} if s.voz_id else await oido.voz_de_serie()
        audio = await oido.hablar(d.texto.strip(), v["id"], v["de"], v["nombre"])
    except ia.IAError as e:
        raise HTTPException(503, str(e))
    db.add(AsistenteUso(persona=_yo(request), modelo="voz", coste=len(d.texto) / 1000 * oido.VOZ_MIL))
    db.commit()
    return Response(audio, media_type="audio/mpeg", headers={"Cache-Control": "no-store"})


@router.get("/asistente/voces", dependencies=[ANDRES])
async def voces(db: Session = Depends(get_db)):
    if not oido.habla():
        raise HTTPException(404, "La voz todavía no está puesta")
    s = get_or_create_settings(db)
    try:
        L = await oido.voces()
        de_serie = None if s.voz_id or not L else (await oido.voz_de_serie())["id"]
    except ia.IAError as e:
        raise HTTPException(503, str(e))
    return {"voces": L, "puesta": s.voz_id or de_serie}


class Voz(BaseModel):
    id: str = Field(pattern=r"^[A-Za-z0-9]{8,64}$")
    de: str = Field(default="", pattern=r"^[A-Za-z0-9]{0,128}$")
    nombre: str = Field(default="", max_length=60)


@router.put("/asistente/voces", dependencies=[ANDRES])
async def poner_voz(d: Voz, db: Session = Depends(get_db)):
    s = get_or_create_settings(db)
    s.voz_id, s.voz_de, s.voz_nombre = d.id, d.de, d.nombre
    db.commit()
    return {"ok": True}


# ── Avisos al móvil ────────────────────────────────────────────
_TITULO = {"traer": "Traer de Valdedo", "llevar": "Llevar a Valdedo", "hacer": "Recuerda"}


def recordar(db: Session, ahora: datetime, avisar=None) -> int:
    """Manda los avisos que tocan. Los de una hora, a su hora (y hasta tres horas después, por si el servidor estaba parado)."""
    avisar = avisar or push_service.avisar
    hoy, n = ahora.date(), 0
    L = db.query(Apunte).filter(Apunte.hecho_at.is_(None), Apunte.avisado_at.is_(None), Apunte.dia == hoy).all()
    con, sin = [], {}
    for a in L:
        if a.hora:
            h, m = map(int, a.hora.split(":"))
            hace = (ahora.hour * 60 + ahora.minute) - (h * 60 + m)
            if 0 <= hace <= 180:
                con.append(a)
        elif POR_LA_MANANA <= ahora.hour < 13:
            sin.setdefault(a.persona, []).append(a)
    for a in con:
        a.avisado_at = datetime.utcnow()
        avisar(push_service.a_persona(a.persona), _TITULO[a.lista], a.texto + (f" ({a.pide})" if a.pide else ""), "/#apuntes", f"apunte-{a.id}")
        n += 1
    for quien, A in sin.items():
        for a in A:
            a.avisado_at = datetime.utcnow()
        t = "; ".join(a.texto for a in A[:4]) + (f" y {len(A) - 4} más" if len(A) > 4 else "")
        avisar(push_service.a_persona(quien), "Para hoy" if len(A) == 1 else f"Para hoy, {len(A)} cosas", t, "/#apuntes", f"apuntes-{hoy}")
        n += 1
    if n:
        db.commit()
    return n


def arrancar_recordatorios() -> None:
    def bucle():
        from app.database import SessionLocal
        time.sleep(40)
        while True:
            db = SessionLocal()
            try:
                recordar(db, datetime.now(TZ))
            except Exception as e:
                logger.warning("Error avisando de los apuntes: %s", e)
            finally:
                db.close()
            time.sleep(30)
    threading.Thread(target=bucle, daemon=True, name="apuntes").start()
