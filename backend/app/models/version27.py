"""Lo que guarda la versión 2027 y no existía: faltas y recados de la tienda, papelera de 30 días y las
correcciones de Andrés a las facturas de «Vencimientos». Ver `api/version27.py`."""
from datetime import date, datetime
from typing import Optional

from sqlalchemy import Boolean, Date, DateTime, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class NotaTienda(Base):
    """«Se está acabando la silicona» (falta) o «Llamar a Luis» (recado)."""
    __tablename__ = "notas_tienda"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    tipo: Mapped[str] = mapped_column(String(12), index=True)             # falta | recado
    texto: Mapped[str] = mapped_column(String(300))
    proveedor: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    para: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # recado: persona
    de: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    hecho_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)


class Borrado(Base):
    """Papelera: lo que se borra (pedidos, reparaciones, patatas) se guarda entero 30 días."""
    __tablename__ = "papelera"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    tipo: Mapped[str] = mapped_column(String(20))                         # pedido | reparacion | patatas
    titulo: Mapped[str] = mapped_column(String(300), default="")
    cliente: Mapped[str] = mapped_column(String(200), default="")
    quien: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    datos: Mapped[str] = mapped_column(Text)                              # la fila entera en JSON, con sus líneas
    borrado_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)


class PegatinaAlbum(Base):
    """El álbum de pegatinas de cada persona: cuándo le salió cada una, cuántas veces y si ya abrió el sobre."""
    __tablename__ = "album_pegatinas"
    __table_args__ = (UniqueConstraint("persona", "clave"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    persona: Mapped[str] = mapped_column(String(20), index=True)
    clave: Mapped[str] = mapped_column(String(30))
    veces: Mapped[int] = mapped_column(Integer, default=1)
    abierta: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Version27(Base):
    """Quién se sale de la fecha del lanzamiento: «ya» (la tiene antes) o «no» (sigue con la de siempre). Lo pone Andrés."""
    __tablename__ = "version27_personas"

    persona: Mapped[str] = mapped_column(String(20), primary_key=True)
    modo: Mapped[str] = mapped_column(String(5))                          # ya | no
    at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class VencNota(Base):
    """Lo que Andrés dice de una factura de proveedor: revisada, repetida (no cuenta) o con otra fecha de cargo.
    Va por el PDF (`file_id`), así que aguanta aunque el script vuelva a mandar la factura."""
    __tablename__ = "venc_notas"

    file_id: Mapped[str] = mapped_column(String(120), primary_key=True)
    estado: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)   # ok | quita
    fecha: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    original: Mapped[Optional[str]] = mapped_column(Text, nullable=True)       # las filas como vinieron, para deshacer
    at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
