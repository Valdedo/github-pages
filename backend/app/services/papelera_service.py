"""Papelera de 30 días: guardar entero lo que se borra y volver a ponerlo igual."""
import json
import logging
from datetime import date, datetime, timedelta
from typing import Optional

from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app.models.patata import PatataEncargo, PatataLinea
from app.models.repair import Repair
from app.models.supplier_order import SupplierOrder, SupplierOrderLine
from app.models.version27 import Borrado

logger = logging.getLogger(__name__)
DIAS = 30
# tipo → (modelo, nombre de la lista de líneas, modelo de la línea)
TIPOS = {"pedido": (SupplierOrder, "lines", SupplierOrderLine), "reparacion": (Repair, None, None),
         "patatas": (PatataEncargo, "lineas", PatataLinea)}


def volcar(o) -> dict:
    """La fila como diccionario (las fechas, en texto)."""
    out = {}
    for c in inspect(type(o)).columns:
        v = getattr(o, inspect(type(o)).get_property_by_column(c).key)
        out[c.key] = v.isoformat() if isinstance(v, (date, datetime)) else v
    return out


def rehacer(modelo, d: dict):
    vals = {}
    for c in inspect(modelo).columns:
        if c.key not in d:
            continue
        v = d[c.key]
        if v is not None and isinstance(v, str):
            t = getattr(c.type, "python_type", str)
            if t is datetime:
                v = datetime.fromisoformat(v)
            elif t is date:
                v = date.fromisoformat(v[:10])
        vals[inspect(modelo).get_property_by_column(c).key] = v
    return modelo(**vals)


def guardar(db: Session, tipo: str, o, titulo: str, cliente: str, quien: Optional[str] = None) -> None:
    """Se llama justo antes de borrar (el commit lo hace quien borra). De paso, tira lo de hace más de 30 días."""
    _, lista, _ = TIPOS[tipo]
    datos = {"fila": volcar(o), "lineas": [volcar(x) for x in getattr(o, lista)] if lista else []}
    db.query(Borrado).filter(Borrado.borrado_at < datetime.utcnow() - timedelta(days=DIAS)).delete()
    db.add(Borrado(tipo=tipo, titulo=(titulo or "").strip()[:300], cliente=(cliente or "").strip()[:200], quien=quien,
                   datos=json.dumps(datos, ensure_ascii=False)))


def recuperar(db: Session, b: Borrado) -> int:
    """Lo vuelve a poner con su número de siempre (o uno nuevo si ya lo tiene otro). Devuelve el id."""
    modelo, lista, linea = TIPOS[b.tipo]
    datos = json.loads(b.datos)
    fila = datos["fila"]
    if db.get(modelo, fila.get("id")):
        fila.pop("id", None)
    o = rehacer(modelo, fila)
    if lista:
        for x in datos["lineas"]:
            for k in ("id", "order_id", "encargo_id"):
                x.pop(k, None)
            getattr(o, lista).append(rehacer(linea, x))
    db.add(o)
    db.delete(b)
    db.commit()
    return o.id
