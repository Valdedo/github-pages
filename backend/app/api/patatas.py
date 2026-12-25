"""
Patatas de siembra: qué variedad y cuántos sacos encarga cada cliente, cuánto hay que pedir al
proveedor y quién se las ha llevado (y pagado). Una campaña por año: la de 2027 se apunta desde
septiembre de 2026. Va aparte de «Pedidos» porque aquí se pide todo junto, no cliente a cliente.
"""
from datetime import datetime
from typing import List, Optional
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models.patata import PatataEncargo, PatataLinea, PatataVariedad

router = APIRouter(prefix="/api/patatas", tags=["patatas"])


def campana_de(d: Optional[datetime] = None) -> int:
    """Se encargan en invierno y se siembran en primavera: desde septiembre ya cuenta para el año siguiente."""
    d = d or datetime.now(ZoneInfo("Europe/Madrid"))
    return d.year + 1 if d.month >= 9 else d.year


class LineaIn(BaseModel):
    variedad: str = Field(min_length=1, max_length=80)
    sacos: int = Field(gt=0, le=1000)  # siempre sacos enteros de 25 kg (Andrés, 16/12/2026)


class EncargoIn(BaseModel):
    client_name: str = Field(max_length=200)
    client_phone: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = None
    lineas: List[LineaIn]


class EstadoLinea(BaseModel):
    id: int
    llevado: bool
    cobrado: bool


class VariedadIn(BaseModel):
    nombre: str = Field(min_length=1, max_length=80)
    pedidos: Optional[int] = Field(default=None, ge=0, le=10000)
    precio: Optional[float] = Field(default=None, ge=0, le=10000)


def _linea(ln: PatataLinea) -> dict:
    return {"id": ln.id, "variedad": ln.variedad, "sacos": ln.sacos,
            "llevado_at": ln.llevado_at.isoformat() if ln.llevado_at else None, "cobrado": bool(ln.cobrado)}


def _encargo(e: PatataEncargo) -> dict:
    return {"id": e.id, "campana": e.campana, "client_name": e.client_name, "client_phone": e.client_phone,
            "notes": e.notes, "created_at": e.created_at.isoformat(), "lineas": [_linea(ln) for ln in e.lineas]}


def _datos(e: EncargoIn) -> dict:
    nombre = " ".join(e.client_name.split())
    if not nombre:
        raise HTTPException(422, "Falta el cliente")
    return {"client_name": nombre, "client_phone": (e.client_phone or "").strip() or None, "notes": (e.notes or "").strip() or None}


def _juntar(lineas: List[LineaIn]) -> dict:
    """Una línea por variedad, aunque llegue repetida."""
    out: dict = {}
    for ln in lineas:
        v = " ".join(ln.variedad.split())
        if not v:
            raise HTTPException(422, "Falta la variedad")
        clave = next((k for k in out if k.lower() == v.lower()), v)
        out[clave] = out.get(clave, 0) + ln.sacos
    return out


def _buscar(db: Session, eid: int) -> PatataEncargo:
    e = db.get(PatataEncargo, eid)
    if not e:
        raise HTTPException(404, "Ese encargo ya no está. Puede que lo hayan borrado.")
    return e


@router.get("")
def ver(campana: Optional[int] = None, db: Session = Depends(get_db)):
    actual = campana_de()
    c = campana or actual
    encargos = (db.query(PatataEncargo).options(selectinload(PatataEncargo.lineas))
                .filter(PatataEncargo.campana == c).order_by(PatataEncargo.client_name).all())
    campanas = {x for (x,) in db.query(PatataEncargo.campana).distinct()} | {actual}
    variedades = db.query(PatataVariedad).filter(PatataVariedad.campana == c).all()
    return {
        "campana": c, "actual": actual, "campanas": sorted(campanas, reverse=True),
        "variedades": [{"nombre": v.nombre, "pedidos": v.pedidos or 0, "precio": v.precio} for v in variedades],
        "encargos": [_encargo(e) for e in encargos],
    }


@router.post("")
def crear(datos: EncargoIn, db: Session = Depends(get_db)):
    d, lineas = _datos(datos), _juntar(datos.lineas)
    if not lineas:
        raise HTTPException(422, "Falta decir qué patatas quiere")
    e = PatataEncargo(campana=campana_de(), **d, lineas=[PatataLinea(variedad=v, sacos=n) for v, n in lineas.items()])
    db.add(e)
    db.commit()
    return _encargo(e)


@router.put("/variedades/{campana}")
def poner_variedades(campana: int, items: List[VariedadIn], db: Session = Depends(get_db)):
    """Sacos pedidos al proveedor y precio de venta. Solo cambia lo que venga."""
    for it in items:
        nombre = " ".join(it.nombre.split())
        v = db.query(PatataVariedad).filter_by(campana=campana, nombre=nombre).first()
        if not v:
            v = PatataVariedad(campana=campana, nombre=nombre, pedidos=0)
            db.add(v)
        if "pedidos" in it.model_fields_set:
            v.pedidos = it.pedidos or 0
        if "precio" in it.model_fields_set:
            v.precio = it.precio
        db.flush()
    db.commit()
    return {"ok": True}


@router.put("/{eid}")
def cambiar(eid: int, datos: EncargoIn, db: Session = Depends(get_db)):
    """`lineas` es lo que le queda por llevar; lo que ya se llevó no se toca."""
    e = _buscar(db, eid)
    d, quiere = _datos(datos), _juntar(datos.lineas)
    for k, val in d.items():
        setattr(e, k, val)
    for ln in [x for x in e.lineas if not x.llevado_at]:
        clave = next((k for k in quiere if k.lower() == ln.variedad.lower()), None)
        if clave is None:
            e.lineas.remove(ln)
        else:
            ln.sacos = quiere.pop(clave)
    e.lineas.extend(PatataLinea(variedad=v, sacos=n) for v, n in quiere.items())
    if not e.lineas:
        raise HTTPException(422, "Falta decir qué patatas quiere")
    db.commit()
    return _encargo(e)


@router.put("/{eid}/estado")
def estado(eid: int, lineas: List[EstadoLinea], db: Session = Depends(get_db)):
    """Se las lleva / las paga (y también deshacerlo)."""
    e = _buscar(db, eid)
    por_id = {ln.id: ln for ln in e.lineas}
    for x in lineas:
        ln = por_id.get(x.id)
        if not ln:
            raise HTTPException(409, "El encargo ha cambiado mientras tanto. Vuelve a abrirlo.")
        ln.llevado_at = (ln.llevado_at or datetime.utcnow()) if x.llevado else None
        ln.cobrado = x.cobrado
    db.commit()
    return _encargo(e)


@router.delete("/{eid}")
def borrar(eid: int, request: Request, db: Session = Depends(get_db)):
    e = _buscar(db, eid)
    from app.services import papelera_service
    papelera_service.guardar(db, "patatas", e, ", ".join(f"{ln.sacos:g} de {ln.variedad}" for ln in e.lineas), e.client_name,
                             getattr(request.state, "persona", None))
    db.delete(e)
    db.commit()
    return {"ok": True}
