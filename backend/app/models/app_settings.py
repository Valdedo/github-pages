import json
from datetime import datetime
from typing import Optional
from sqlalchemy import Integer, String, Text, Float, DateTime, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import mapped_column, Mapped

from app.database import Base

DEFAULT_MARGIN_TIERS = json.dumps([
    {"min_cost": 0,      "max_cost": 1.00,   "margin_pct": 200},
    {"min_cost": 1.01,   "max_cost": 5.00,   "margin_pct": 120},
    {"min_cost": 5.01,   "max_cost": 20.00,  "margin_pct": 70},
    {"min_cost": 20.01,  "max_cost": 80.00,  "margin_pct": 45},
    {"min_cost": 80.01,  "max_cost": 200.00, "margin_pct": 30},
    {"min_cost": 200.01, "max_cost": None,   "margin_pct": 20},
])


class AppSettings(Base):
    __tablename__ = "app_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    margin_tiers: Mapped[str] = mapped_column(Text, default=DEFAULT_MARGIN_TIERS)
    rounding_mode: Mapped[str] = mapped_column(String(30), default="ceil_5cents")
    rounding_decimals: Mapped[int] = mapped_column(Integer, default=2)
    label_columns: Mapped[int] = mapped_column(Integer, default=2)
    label_rows_per_page: Mapped[int] = mapped_column(Integer, default=5)
    base_url: Mapped[str] = mapped_column(String(512), default="http://localhost:3000")
    company_name: Mapped[str] = mapped_column(String(256), default="")
    # Etiquetas de balda: lo que hay que mover la impresión (mm) para que caiga centrada en la pegatina
    etq_dx: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    etq_dy: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    # La voz del asistente (biblioteca de ElevenLabs): cuál, de quién es y cómo se llama
    voz_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    voz_de: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    voz_nombre: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    voz_agente: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)    # el agente de voz de su cuenta de ElevenLabs
    asistente_sin: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)  # a quién se lo ha quitado Andrés: «oscar,tienda»
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )


def get_or_create_settings(db) -> "AppSettings":
    """Ajustes únicos de la app (fila id=1); se crean la primera vez."""
    s = db.query(AppSettings).filter(AppSettings.id == 1).first()
    if not s:
        s = AppSettings(id=1)
        db.add(s)
        try:
            db.commit()
        except IntegrityError:      # dos a la vez la primera vez: vale la que entró antes
            db.rollback()
            return db.query(AppSettings).filter(AppSettings.id == 1).one()
        db.refresh(s)
    return s


def decimales(s: "AppSettings") -> int:
    """Decimales de redondeo (respeta el 0)."""
    return s.rounding_decimals if s.rounding_decimals is not None else 2
