"""Lo que necesita la versión 2027 de la app y no estaba (dic. 2026; para todos desde el 02/01/2027).

Cada ruta dice quién puede (`_solo`): Andrés, todo; la tienda, todo menos los vencimientos y el lanzamiento; Melchor, sus recados;
Manolo, ver los vencimientos. (Lo que pueden pedir Melchor y Manolo se filtra antes en `main.py`.)

- `lanzamiento`: desde qué día la ve cada uno (`DESDE`) y a quién se la adelanta o se la quita Andrés.
- `notas`: lo que se acaba en la tienda («faltas») y los recados, cada uno los suyos. Lo que falta le suena a Andrés.
- `album`: las pegatinas que le han salido a cada uno.
- `papelera`: pedidos, reparaciones y patatas borrados en los últimos 30 días.
- `contactos`: móvil y correo de cada cliente de los albaranes, de una vez.
- `vencimientos`: todas las facturas de proveedor de los últimos 14 meses, para hacer las cuentas en la pantalla, y las
  correcciones de Andrés (revisada, repetida, otra fecha). Las correcciones cambian los datos de verdad, así que
  también valen para Manolo, para Inicio y para el aviso de las 9.
"""
import json
from collections import Counter
from datetime import date, datetime, timedelta
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.vencimientos import ajustes, hoy, _unicas
from app.database import get_db
from app.models.client_delivery_note import ClientContact
from app.models.vencimiento import Vencimiento
from app.models.version27 import Borrado, NotaTienda, PegatinaAlbum, VencNota, Version27
from app.services import access_service as acc
from app.services import papelera_service as pap
from app.services import push_service


def _rol(request: Request) -> str:
    """El rol de la sesión; con la app todavía sin códigos, todo abierto (como en el resto)."""
    return (getattr(request.state, "rol", None) or "") if acc.config() else "admin"


def _solo(*roles: str):
    def mira(request: Request):
        if _rol(request) not in roles:
            raise HTTPException(403, "Esto no se puede hacer con este código")
    return Depends(mira)


ANDRES, TIENDA = _solo("admin"), _solo("admin", "tienda")
router = APIRouter(prefix="/api/v27", tags=["version27"])


def _persona(request: Request) -> Optional[str]:
    return getattr(request.state, "persona", None)


# ── El lanzamiento ─────────────────────────────────────────────
DESDE = date(2027, 1, 2)                       # Andrés, 30/12/2026: para todos el 2 de enero
CON_LA_NUEVA = ("patricia", "oscar", "tienda", "melchor", "manolo")


def lanzamiento_de(db: Session, persona: Optional[str]) -> dict:
    """Lo que necesita el aparato para saber qué versión abre (también sin cobertura): el día y, si Andrés lo ha tocado, su modo."""
    x = db.get(Version27, persona) if persona else None
    return {"desde": DESDE.isoformat(), "modo": x.modo if x else None}


class Modo(BaseModel):
    persona: Literal["patricia", "oscar", "tienda", "melchor", "manolo"]
    modo: Optional[Literal["ya", "no"]] = None  # None: el día del lanzamiento


@router.get("/lanzamiento", dependencies=[ANDRES])
def lanzamiento(db: Session = Depends(get_db)):
    return {"desde": DESDE.isoformat(), "personas": [{"id": p, "nombre": acc.PERSONAS[p][1], "modo": lanzamiento_de(db, p)["modo"]} for p in CON_LA_NUEVA]}


@router.put("/lanzamiento", dependencies=[ANDRES])
def cambiar_lanzamiento(d: Modo, db: Session = Depends(get_db)):
    x = db.get(Version27, d.persona)
    if d.modo is None:
        if x:
            db.delete(x)
    elif x:
        x.modo = d.modo
    else:
        db.add(Version27(persona=d.persona, modo=d.modo))
    db.commit()
    return lanzamiento(db)


# ── Faltas y recados ───────────────────────────────────────────
class NotaIn(BaseModel):
    tipo: Literal["falta", "recado"]
    texto: str = Field(min_length=1, max_length=300)
    proveedor: Optional[str] = Field(default=None, max_length=200)
    para: Optional[str] = Field(default=None, max_length=20)


class NotaCambio(BaseModel):
    """Marcarla como hecha (o deshacerlo), o corregir qué es y a quién se le pide."""
    hecho: Optional[bool] = None
    texto: Optional[str] = Field(default=None, min_length=1, max_length=300)
    proveedor: Optional[str] = Field(default=None, max_length=200)


def _nota(n: NotaTienda) -> dict:
    return {"id": n.id, "tipo": n.tipo, "texto": n.texto, "proveedor": n.proveedor, "para": n.para, "de": n.de,
            "created_at": n.created_at.isoformat()}


def _la_ve(n: NotaTienda, rol: str, persona: Optional[str]) -> bool:
    """Las faltas, toda la tienda. Un recado, quien lo recibe y quien lo mandó; los de «tienda», todos menos Melchor. En el ordenador
    y el teléfono compartidos salen también los de Patricia y Oscar, que es donde están."""
    if n.tipo == "falta":
        return rol in ("admin", "tienda")
    if not persona:
        return True                                                      # sin códigos puestos
    para = n.para or n.de
    return persona in (para, n.de) or (rol in ("admin", "tienda") and para == "tienda") or (persona == "tienda" and para in ("patricia", "oscar"))


@router.get("/notas", dependencies=[_solo("admin", "tienda", "reparto")])
def notas(request: Request, db: Session = Depends(get_db)):
    rol, yo = _rol(request), _persona(request)
    return [_nota(n) for n in db.query(NotaTienda).filter(NotaTienda.hecho_at.is_(None)).order_by(NotaTienda.id.desc()).all() if _la_ve(n, rol, yo)]


@router.post("/notas", dependencies=[TIENDA])
def nueva_nota(d: NotaIn, request: Request, db: Session = Depends(get_db)):
    if not d.texto.strip():
        raise HTTPException(422, "Falta escribir qué es")
    de = _persona(request)
    para = (d.para or de) if d.tipo == "recado" else None
    if para and para not in acc.PERSONAS:
        raise HTTPException(422, "Falta decir para quién es")
    n = NotaTienda(tipo=d.tipo, texto=d.texto.strip(), proveedor=(d.proveedor or "").strip() or None, para=para, de=de)
    db.add(n)
    db.commit()
    if para and para != de:                                              # le suena en el móvil a quien sea, menos a quien lo manda
        quien = "la tienda" if de in (None, "tienda") else acc.PERSONAS[de][1]
        push_service.avisar((lambda s: s.rol in ("tienda", "admin") and (s.persona or "tienda") != de) if para == "tienda" else push_service.a_persona(para),
                            f"Recado de {quien}", n.texto, "/", f"recado-{n.id}")
    if n.tipo == "falta" and de not in (None, "andres"):
        _falta_a_andres(db)
    return _nota(n)


def _falta_a_andres(db: Session) -> None:
    """Lo que falta le sale a Andrés (31/12/2026: «que eso me salga a mí»). Un solo aviso con todo lo de hoy: si apuntan varias seguidas, se
    cambia el que hay sin volver a sonar."""
    desde = datetime.utcnow() - timedelta(hours=12)
    L = (db.query(NotaTienda).filter(NotaTienda.tipo == "falta", NotaTienda.hecho_at.is_(None), NotaTienda.created_at >= desde, NotaTienda.de.isnot(None), NotaTienda.de != "andres")
         .order_by(NotaTienda.id.desc()).all())
    if not L:
        return
    quien = {n.de for n in L}
    nombre = lambda p: "La tienda" if p == "tienda" else acc.PERSONAS[p][1] if p in acc.PERSONAS else "Alguien"  # noqa: E731
    t = "; ".join(n.texto if len(quien) == 1 else f"{n.texto} ({nombre(n.de)})" for n in L[:4]) + (f" y {len(L) - 4} más" if len(L) > 4 else "")
    push_service.avisar(push_service.a_persona("andres"), f"{nombre(L[0].de)}: falta en la tienda" if len(quien) == 1 else f"Faltan {len(L)} cosas en la tienda", t, "/#faltas", "faltas", callado=True)


@router.put("/notas/{nid}", dependencies=[_solo("admin", "tienda", "reparto")])
def cambiar_nota(nid: int, d: NotaCambio, request: Request, db: Session = Depends(get_db)):
    n = db.get(NotaTienda, nid)
    if not n or not _la_ve(n, _rol(request), _persona(request)):
        raise HTTPException(404, "Eso ya no está apuntado")
    if _rol(request) == "reparto" and (d.texto is not None or d.proveedor is not None):
        raise HTTPException(403, "Desde el camión solo se marca como hecho")
    if d.hecho is not None:
        n.hecho_at = datetime.utcnow() if d.hecho else None
    if d.texto and d.texto.strip():
        n.texto = d.texto.strip()
    if d.proveedor is not None:
        n.proveedor = d.proveedor.strip() or None
    db.commit()
    return _nota(n)


# ── Álbum de pegatinas ─────────────────────────────────────────
class PegaIn(BaseModel):
    clave: str = Field(pattern=r"^[a-z0-9-]{1,30}$")
    suma: int = Field(default=0, ge=0, le=1)                              # 1: acaba de salir otra vez
    veces: Optional[int] = Field(default=None, ge=1, le=100000)           # las que ya llevaba en el aparato (como mínimo)
    abierta: bool = False


def _pega(x: PegatinaAlbum) -> dict:
    return {"clave": x.clave, "veces": x.veces, "abierta": bool(x.abierta), "created_at": x.created_at.isoformat()}


@router.get("/album", dependencies=[TIENDA])
def album(request: Request, db: Session = Depends(get_db)):
    return [_pega(x) for x in db.query(PegatinaAlbum).filter(PegatinaAlbum.persona == (_persona(request) or "")).order_by(PegatinaAlbum.id).all()]


@router.post("/album", dependencies=[TIENDA])
def pegar(d: PegaIn, request: Request, db: Session = Depends(get_db)):
    """Apunta una pegatina de quien pregunta. Nunca quita: ni veces ni el sobre abierto."""
    quien = _persona(request) or ""
    q = db.query(PegatinaAlbum).filter(PegatinaAlbum.persona == quien)
    x = q.filter(PegatinaAlbum.clave == d.clave).first()
    if not x:
        if q.count() >= 200:
            raise HTTPException(422, "El álbum está lleno")
        x = PegatinaAlbum(persona=quien, clave=d.clave, veces=0, abierta=False)
        db.add(x)
    x.veces = max((x.veces or 0) + d.suma, d.veces or 1)
    x.abierta = bool(x.abierta or d.abierta)
    try:
        db.commit()
    except IntegrityError:                                                # dos aparatos a la vez: ya está apuntada
        db.rollback()
        x = q.filter(PegatinaAlbum.clave == d.clave).first()
    return _pega(x)


# ── Papelera ───────────────────────────────────────────────────
@router.get("/papelera", dependencies=[TIENDA])
def papelera(db: Session = Depends(get_db)):
    desde = datetime.utcnow() - timedelta(days=pap.DIAS)
    return [{"id": b.id, "tipo": b.tipo, "titulo": b.titulo, "cliente": b.cliente, "quien": b.quien, "borrado_at": b.borrado_at.isoformat()}
            for b in db.query(Borrado).filter(Borrado.borrado_at >= desde).order_by(Borrado.id.desc()).all()]


@router.post("/papelera/{bid}/recuperar", dependencies=[TIENDA])
def recuperar(bid: int, db: Session = Depends(get_db)):
    b = db.get(Borrado, bid)
    if not b:
        raise HTTPException(404, "Ya no está en la papelera")
    tipo = b.tipo
    return {"tipo": tipo, "id": pap.recuperar(db, b)}


# ── Contactos de los clientes de los albaranes ─────────────────
@router.get("/contactos", dependencies=[TIENDA])
def contactos(db: Session = Depends(get_db)):
    return [{"codigo": c.codigo_cliente, "email": c.email, "telefono": c.telefono, "auto_email": bool(c.auto_email)}
            for c in db.query(ClientContact).all()]


# ── Vencimientos ───────────────────────────────────────────────
def _nombres(filas) -> dict:
    """El mismo proveedor escrito de varias formas sale con el nombre que más se repite."""
    from app.services.drive_proveedor import clave
    g: dict = {}
    for f in filas:
        g.setdefault(clave(f.proveedor) or f.proveedor.upper(), Counter())[f.proveedor] += 1
    return {k: c.most_common(1)[0][0] for k, c in g.items()}


@router.get("/vencimientos", dependencies=[_solo("admin", "consulta")])
def vencimientos(db: Session = Depends(get_db)):
    from app.config import settings
    from app.services.drive_proveedor import clave
    h = hoy()
    desde = h - timedelta(days=430)
    filas = _unicas(db.query(Vencimiento).filter((Vencimiento.fecha >= desde) | (Vencimiento.fecha_factura >= desde) | Vencimiento.fecha_factura.is_(None))
                    .order_by(Vencimiento.fecha_factura.desc(), Vencimiento.file_id, Vencimiento.plazo).all())
    nombres = _nombres(filas)
    notas_ = {n.file_id: n for n in db.query(VencNota).all()}
    out: dict = {}
    for f in filas:
        o = out.get(f.file_id)
        if o is None:
            n = notas_.get(f.file_id)
            o = out[f.file_id] = {
                "id": f.file_id, "p": nombres.get(clave(f.proveedor) or f.proveedor.upper(), f.proveedor) or "Sin proveedor",
                "num": f.numero, "fd": f.fecha_factura.isoformat() if f.fecha_factura else None, "t": f.importe_factura,
                "url": f.url, "forma": f.forma_pago, "estado": n.estado if n else None, "cambiada": bool(n and n.fecha), "pz": []}
        if f.fecha:
            o["pz"].append({"d": f.fecha.isoformat(), "t": f.importe})
    for o in out.values():
        if o["t"] is None:
            o["t"] = round(sum(p["t"] or 0 for p in o["pz"]), 2)
    ultima = db.query(func.max(Vencimiento.recibido_at)).scalar()
    aj = ajustes(db)
    return {"facturas": list(out.values()), "ajustes": {"umbral": aj.umbral, "dias": aj.dias_antes},
            "configurado": bool(settings.vencimientos_clave), "ultima": ultima.isoformat() + "Z" if ultima else None,
            "atrasado": (datetime.utcnow() - ultima).days if ultima and datetime.utcnow() - ultima > timedelta(hours=50) else 0}


class Correccion(BaseModel):
    file_id: str
    estado: Optional[Literal["ok", "quita"]] = None
    fecha: Optional[date] = None
    deshacer: bool = False


def _filas(db: Session, file_id: str) -> list:
    return db.query(Vencimiento).filter(Vencimiento.file_id == file_id).order_by(Vencimiento.plazo).all()


@router.post("/vencimientos/corregir", dependencies=[ANDRES])
def corregir(d: Correccion, db: Session = Depends(get_db)):
    filas = _filas(db, d.file_id)
    n = db.get(VencNota, d.file_id)
    if not filas and not n:
        raise HTTPException(404, "Esa factura ya no está")
    if d.deshacer:
        if n:
            if n.original:
                for f in filas:
                    db.delete(f)
                for x in json.loads(n.original):
                    x.pop("id", None)
                    db.add(pap.rehacer(Vencimiento, x))
            db.delete(n)
        db.commit()
        return {"ok": True}
    if not n:
        n = VencNota(file_id=d.file_id)
        db.add(n)
    if (d.fecha or d.estado == "quita") and not n.original:
        n.original = json.dumps([pap.volcar(f) for f in filas], ensure_ascii=False)
    n.at = datetime.utcnow()
    if d.estado:
        n.estado = d.estado
    if d.estado == "quita":
        for f in filas:
            db.delete(f)
    elif d.fecha:
        n.fecha = d.fecha
        if filas:
            una, resto = filas[0], filas[1:]
            una.fecha, una.plazo, una.plazos = d.fecha, 1, 1
            una.importe = una.importe_factura if una.importe_factura is not None else sum(f.importe or 0 for f in filas)
            for f in resto:
                db.delete(f)
    db.commit()
    return {"ok": True}
