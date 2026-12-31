"""
Albarán Processor API - FastAPI application.
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path

from app.database import create_tables
from app.api import documents, articles, export, settings, product_info, analytics, repairs, supplier_orders, dashboard, catalog, firmas, acceso, correo, turnos, push, drive, cargas, vencimientos, tarifas, compras, pda, patatas, version27, asistente

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Version tag — bump this to confirm new build is running
APP_VERSION = "3.2.0"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database on startup."""
    logger.info("Starting Albarán Processor API...")

    # Ensure data directories exist (important when volume is freshly mounted)
    from app.config import settings as app_settings
    Path(app_settings.upload_dir).mkdir(parents=True, exist_ok=True)
    Path(app_settings.export_dir).mkdir(parents=True, exist_ok=True)
    logger.info(f"Upload dir: {app_settings.upload_dir}")
    logger.info(f"Export dir: {app_settings.export_dir}")
    logger.info(f"Database URL: {app_settings.database_url}")

    create_tables()
    logger.info("Database tables created/verified.")
    try:
        from app.services.drive_proveedor import preparar as _preparar_drive
        _preparar_drive()
        from app.services.drive_proveedor import recolocar_al_arrancar
        recolocar_al_arrancar()   # pendientes cuyo proveedor ya tiene carpeta: a su sitio, sin esperar al repaso
    except Exception as e:
        logger.warning(f"No se pudo preparar la copia en Drive: {e}")
    try:
        from app.services.access_service import preparar as _preparar_acceso
        _preparar_acceso()
    except Exception as e:
        logger.error(f"No se pudieron preparar los códigos de acceso: {e}")
    try:
        from app.api.firmas import rellenar_importes, liberar_firmas_a_medias
        rellenar_importes()
        liberar_firmas_a_medias()
    except Exception as e:  # nunca debe impedir arrancar
        logger.warning(f"No se pudieron rellenar importes de albaranes: {e}")
    try:
        from app.api.documents import marcar_interrumpidos, reanudar
        reanudar(marcar_interrumpidos())   # los que se cortaron al reiniciar se siguen leyendo solos
    except Exception as e:
        logger.warning(f"No se pudieron revisar los documentos a medias: {e}")
    try:
        from app.database import SessionLocal
        from app.services.turnos_service import ajustes as _ajustes_turnos
        _db = SessionLocal()
        try:
            _ajustes_turnos(_db)  # crea los ajustes de turnos y los festivos antes de la primera visita
        finally:
            _db.close()
    except Exception as e:
        logger.warning(f"No se pudieron preparar los turnos: {e}")
    from app.api.correo import arrancar_vigilancia
    arrancar_vigilancia()
    vencimientos.arrancar_aviso()
    from app.services.backup_service import arrancar_repaso
    arrancar_repaso()
    from app.services.tarifas_service import arrancar_repaso as _repaso_tarifas
    asistente.arrancar_recordatorios()
    _repaso_tarifas()   # las hojas de precios se vuelven a leer de Drive cada hora, en horario de tienda
    logger.info(f"App version: {APP_VERSION} — routers: dashboard, documents, articles, export, settings, products, analytics, repairs, orders")
    yield
    logger.info("Shutting down...")


app = FastAPI(
    title="Albarán Processor API",
    description="API para procesar albaranes con OCR/IA y gestionar artículos",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS - allow frontend origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # in production, restrict to frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Acceso por código ────────────────────────────────────────────
# Mientras no se hayan creado los códigos, la app está abierta (como antes).
# Con códigos: /api/* pide sesión; «reparto» solo puede usar /api/firmas y ver los turnos.
import re
from typing import Optional

from fastapi import Request
from fastapi.responses import JSONResponse
from app.services import access_service as _acc

_LIBRES = ("/api/acceso", "/api/vencimientos/importar", "/api/firmas/compartir/", "/api/products/ficha/")

# Lo que puede usar el móvil de reparto (Melchor) en /api/firmas: ver la lista y cada albarán,
# firmarlo y, ya firmado, imprimir/enviar la copia al cliente. Lo demás (subir, borrar, editar,
# meter en el camión, facturar, ZIP…) no.
_REPARTO_FIRMAS = (
    ("GET", re.compile(r"^/api/firmas/?$")),
    ("GET", re.compile(r"^/api/firmas/(stats|avisos)$")),
    ("GET", re.compile(r"^/api/firmas/\d+$")),
    ("GET", re.compile(r"^/api/firmas/\d+/(pdf|contacto)$")),
    ("GET", re.compile(r"^/api/firmas/\d+/page/\d+\.png$")),
    ("POST", re.compile(r"^/api/firmas/\d+/(sign|email|enlace)$")),
    ("PUT", re.compile(r"^/api/firmas/\d+/(contacto|marcas)$")),  # marcas: solo copia/WhatsApp (se comprueba allí)
)


def _reparto_puede(method: str, path: str) -> bool:
    if path.startswith("/api/push"):
        return True
    if path.startswith("/api/turnos"):
        return method == "GET"
    if path.startswith("/api/cargas"):
        return True  # solo las órdenes que se le han enviado; lo comprueba app/api/cargas.py
    if path == "/api/v27/notas" or path.startswith("/api/v27/notas/"):
        return method in ("GET", "PUT")  # sus recados: verlos y marcarlos hechos (se comprueba en version27.py)
    return any(m == method and rx.match(path) for m, rx in _REPARTO_FIRMAS)


# Manolo (rol «consulta»): solo mira tarifas y vencimientos. No cambia nada.
_CONSULTA = (
    ("GET", re.compile(r"^/api/tarifas(/.*)?$")),
    ("POST", re.compile(r"^/api/tarifas/[^/]+/actualizar$")),  # volver a leer la hoja; no cambia datos
    ("GET", re.compile(r"^/api/vencimientos(/detalle)?/?$")),
    ("GET", re.compile(r"^/api/v27/vencimientos$")),
)


def _consulta_puede(method: str, path: str) -> bool:
    if path.startswith("/api/push"):
        return True
    return any(m == method and rx.match(path) for m, rx in _CONSULTA)


def _token(request: Request) -> Optional[str]:
    """Sesión por cabecera; por ?t= solo en GET (imágenes, PDF y descargas que abre el navegador)."""
    tok = request.headers.get("authorization", "").removeprefix("Bearer ").strip()
    if not tok and request.method in ("GET", "HEAD"):
        tok = request.query_params.get("t")
    return tok or None


@app.middleware("http")
async def control_de_acceso(request: Request, call_next):
    path = request.url.path
    if request.method == "OPTIONS" or not path.startswith("/api/") or path.startswith(_LIBRES):
        return await call_next(request)
    if not _acc.config():
        return await call_next(request)
    ses = _acc.sesion(_token(request))
    rol = ses["rol"] if ses else None
    if not rol:
        return JSONResponse({"detail": "Hace falta el código de acceso"}, status_code=401)
    request.state.rol = rol
    request.state.persona = ses["persona"]
    if rol == "reparto" and not _reparto_puede(request.method, path):
        return JSONResponse({"detail": "El código de reparto no da acceso a esto"}, status_code=403)
    if rol == "pda" and not (path == "/api/pda" or path.startswith("/api/pda/")):
        return JSONResponse({"detail": "El código de la PDA solo sirve para la PDA"}, status_code=403)
    if rol == "consulta" and not _consulta_puede(request.method, path):
        return JSONResponse({"detail": "Con este código solo se pueden ver las tarifas y los vencimientos"}, status_code=403)
    return await call_next(request)


# Register API routers
app.include_router(dashboard.router)
app.include_router(documents.router)
app.include_router(articles.router)
app.include_router(export.router)
app.include_router(settings.router)
app.include_router(product_info.router)
app.include_router(analytics.router)
app.include_router(repairs.router)
app.include_router(supplier_orders.router)
app.include_router(catalog.router)
app.include_router(firmas.router)
app.include_router(acceso.router)
app.include_router(correo.router)
app.include_router(turnos.router)
app.include_router(push.router)
app.include_router(drive.router)
app.include_router(cargas.router)
app.include_router(vencimientos.router)
app.include_router(tarifas.router)
app.include_router(compras.router)
app.include_router(pda.router)
app.include_router(patatas.router)
app.include_router(version27.router)
app.include_router(asistente.router)


@app.get("/health")
def health():
    return {"status": "ok", "version": APP_VERSION}
