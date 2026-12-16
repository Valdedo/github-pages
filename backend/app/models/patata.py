"""Patatas de siembra: los encargos de los clientes de cada campaña (dic. 2026). Ver `api/patatas.py`."""
from datetime import datetime
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class PatataVariedad(Base):
    """Lo que es de toda la campaña: cuántos sacos se han pedido ya al proveedor y a cuánto se vende."""
    __tablename__ = "patata_variedades"
    __table_args__ = (UniqueConstraint("campana", "nombre"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    campana: Mapped[int] = mapped_column(Integer, index=True)
    nombre: Mapped[str] = mapped_column(String(80))
    pedidos: Mapped[float] = mapped_column(Float, default=0.0)          # sacos ya pedidos al proveedor
    precio: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # por saco, con IVA


class PatataEncargo(Base):
    __tablename__ = "patata_encargos"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    campana: Mapped[int] = mapped_column(Integer, index=True)           # año en que se siembran
    client_name: Mapped[str] = mapped_column(String(200))
    client_phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    lineas: Mapped[List["PatataLinea"]] = relationship(
        "PatataLinea", back_populates="encargo", cascade="all, delete-orphan", order_by="PatataLinea.id")


class PatataLinea(Base):
    __tablename__ = "patata_lineas"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    encargo_id: Mapped[int] = mapped_column(Integer, ForeignKey("patata_encargos.id", ondelete="CASCADE"), index=True)
    variedad: Mapped[str] = mapped_column(String(80))
    sacos: Mapped[float] = mapped_column(Float)
    llevado_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    cobrado: Mapped[bool] = mapped_column(Boolean, default=False)

    encargo: Mapped["PatataEncargo"] = relationship("PatataEncargo", back_populates="lineas")
