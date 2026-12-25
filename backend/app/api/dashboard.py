"""Dashboard stats endpoint."""
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter
from sqlalchemy import func
from sqlalchemy.orm import selectinload

from app.database import SessionLocal
from app.models.carga import OrdenCarga
from app.models.client_delivery_note import ClientDeliveryNote
from app.models.document import Document
from app.models.repair import Repair
from app.models.supplier_order import SupplierOrder

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats")
def dashboard_stats():
    """Aggregate stats for the home dashboard."""
    db = SessionLocal()
    try:
        doc_total = db.query(func.count(Document.id)).scalar() or 0
        doc_processing = db.query(func.count(Document.id)).filter(Document.status == "processing").scalar() or 0

        repair_rows = db.query(Repair.status, func.count(Repair.id)).group_by(Repair.status).all()
        repair_stats = {r[0]: r[1] for r in repair_rows}

        order_rows = db.query(SupplierOrder.status, func.count(SupplierOrder.id)).group_by(SupplierOrder.status).all()
        order_stats = {r[0]: r[1] for r in order_rows}

        # Los números del menú: lo que le toca hacer a la tienda, no todo lo que hay abierto (dic. 2026).
        # Lo que está en el taller o esperando al proveedor no cuenta: ahí no hay nada que hacer.
        por_avisar_pedidos = (db.query(func.count(SupplierOrder.id))
                              .filter(SupplierOrder.status == "recibido", SupplierOrder.aviso_at.is_(None)).scalar() or 0)
        por_avisar_reps = (db.query(func.count(Repair.id))
                           .filter(Repair.status == "reparada", Repair.aviso_at.is_(None)).scalar() or 0)
        menu = {
            # Los mismos que salen en cada pantalla: «Por firmar», «En curso» y los apartados naranja y azul
            "ventas": db.query(func.count(ClientDeliveryNote.id))
                        .filter(ClientDeliveryNote.status.in_(("pendiente", "firmando"))).scalar() or 0,
            "cargas": db.query(func.count(OrdenCarga.id)).filter(OrdenCarga.estado != "entregado").scalar() or 0,
            "pedidos": por_avisar_pedidos + order_stats.get("pendiente", 0),
            "reparaciones": por_avisar_reps + repair_stats.get("recibida", 0),
        }

        recent_docs = (
            db.query(Document)
            .order_by(Document.created_at.desc())
            .limit(5)
            .all()
        )

        return {
            "menu": menu,
            "documents": {
                "total": doc_total,
                "processing": doc_processing,
            },
            "repairs": {
                "recibida": repair_stats.get("recibida", 0),
                "en_taller": repair_stats.get("en_taller", 0),
                "reparada": repair_stats.get("reparada", 0),
                "entregada": repair_stats.get("entregada", 0),
                "por_avisar": por_avisar_reps,
                "pending": (
                    repair_stats.get("recibida", 0)
                    + repair_stats.get("en_taller", 0)
                    + repair_stats.get("reparada", 0)
                ),
            },
            "orders": {
                "pendiente": order_stats.get("pendiente", 0),
                "pedido": order_stats.get("pedido", 0),
                "parcial": order_stats.get("parcial", 0),
                "recibido": order_stats.get("recibido", 0),
                "por_avisar": por_avisar_pedidos,
                # Sin completar: por pedir + ya pedidos + los que han llegado a medias (antes faltaban los «pedido»)
                "pending": sum(order_stats.get(k, 0) for k in ("pendiente", "pedido", "parcial")),
            },
            "recent_documents": [
                {
                    "id": d.id,
                    "original_filename": d.original_filename,
                    "status": d.status,
                    "supplier_name": d.supplier_name,
                    "created_at": d.created_at.isoformat(),
                }
                for d in recent_docs
            ],
        }
    finally:
        db.close()


def _unicos(xs, limite: int = 3) -> list:
    """Sin repetir ni vacíos, en su orden."""
    return list(dict.fromkeys(x.strip() for x in xs if x and x.strip() and x != "__manual__"))[:limite]


@router.get("/hoy")
def hoy():
    """Lo que hay que hacer hoy, para el Inicio nuevo («En pruebas», dic. 2026): cuántos y de quién."""
    db = SessionLocal()
    try:
        dia = datetime.now(ZoneInfo("Europe/Madrid")).date()
        pedidos = (db.query(SupplierOrder).options(selectinload(SupplierOrder.lines))
                   .filter(SupplierOrder.status.in_(("pendiente", "pedido", "parcial", "recibido")))
                   .order_by(SupplierOrder.order_date).all())
        reps = db.query(Repair).filter(Repair.status.in_(("recibida", "en_taller", "reparada"))).order_by(Repair.date_received).all()
        cargas = (db.query(OrdenCarga).options(selectinload(OrdenCarga.entregas))
                  .filter(OrdenCarga.estado != "entregado").order_by(OrdenCarga.created_at).all())
        docs = (db.query(Document.id, Document.status, Document.supplier_name, Document.drive_pendiente, Document.terminado_at)
                .filter(Document.status.in_(("completed", "error"))).all())

        avisar_p = [o for o in pedidos if o.status == "recibido" and not o.aviso_at]
        por_pedir = [o for o in pedidos if o.status == "pendiente"]
        tarde = sorted((o for o in pedidos if o.status in ("pedido", "parcial") and o.expected_date and o.expected_date < dia),
                       key=lambda o: o.expected_date)
        avisar_r = [r for r in reps if r.status == "reparada" and not r.aviso_at]
        por_llevar = [r for r in reps if r.status == "recibida"]
        por_colocar = [d for d in docs if not d.terminado_at]
        sin_carpeta = [d for d in docs if d.status == "completed" and d.drive_pendiente]

        def ficha(xs):  # con uno solo se abre directamente
            return xs[0].id if len(xs) == 1 else None

        return {
            "avisar_pedidos": {"n": len(avisar_p), "id": ficha(avisar_p), "quien": _unicos(o.client_name for o in avisar_p),
                               "que": avisar_p[0].lines[0].descripcion if len(avisar_p) == 1 and avisar_p[0].lines else None},
            "avisar_reparaciones": {"n": len(avisar_r), "id": ficha(avisar_r), "quien": _unicos(r.client_name for r in avisar_r),
                                    "que": avisar_r[0].tool_description if len(avisar_r) == 1 else None},
            "retrasados": {"n": len(tarde), "id": ficha(tarde), "quien": _unicos(o.supplier_name for o in tarde),
                           "dias": (dia - tarde[0].expected_date).days if tarde else 0},
            "por_pedir": {"n": len(por_pedir), "id": ficha(por_pedir), "quien": _unicos(o.supplier_name for o in por_pedir)},
            "por_llevar": {"n": len(por_llevar), "id": ficha(por_llevar), "quien": _unicos(r.tool_description for r in por_llevar)},
            "cargas": {"n": len(cargas), "id": ficha(cargas), "por_cargar": sum(o.estado == "preparando" for o in cargas),
                       "quien": _unicos(e.cliente for o in cargas for e in o.entregas)},
            "compras": {"n": len(por_colocar), "id": ficha(por_colocar), "con_error": sum(d.status == "error" for d in por_colocar),
                        "quien": _unicos(d.supplier_name for d in por_colocar)},
            "sin_carpeta": {"n": len(sin_carpeta), "id": ficha(sin_carpeta), "quien": _unicos(d.supplier_name for d in sin_carpeta)},
            "por_firmar": db.query(func.count(ClientDeliveryNote.id)).filter(ClientDeliveryNote.status == "pendiente").scalar() or 0,
        }
    finally:
        db.close()
