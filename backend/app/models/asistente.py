"""El asistente de Andrés (enero de 2027): sus apuntes personales y lo que se gasta en IA. Ver `api/asistente.py`.

Los apuntes NO son los recados ni las faltas de la tienda (`notas_tienda`): son de una sola persona y nadie más los ve."""
from datetime import date, datetime
from typing import Optional

from sqlalchemy import Date, DateTime, Float, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Apunte(Base):
    """Lo que Andrés se apuntaba en su grupo de WhatsApp: traer de Valdedo, llevar allí o lo que tenga que hacer."""
    __tablename__ = "apuntes"
    __table_args__ = (UniqueConstraint("persona", "clave"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    persona: Mapped[str] = mapped_column(String(20), index=True)
    texto: Mapped[str] = mapped_column(Text)
    lista: Mapped[str] = mapped_column(String(10), default="hacer")          # traer | llevar | hacer
    pide: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)   # quién se lo pidió: un cliente, Manolo…
    dia: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    hora: Mapped[Optional[str]] = mapped_column(String(5), nullable=True)    # «16:30», hora de Madrid
    clave: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)  # la pone el aparato: si lo manda dos veces, no se repite
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    hecho_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True, index=True)
    avisado_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)


class AsistenteUso(Base):
    """Cada llamada a la IA: cuánto cuesta y, si buscó un precio que no está, qué era. Sin guardar lo que se pregunta."""
    __tablename__ = "asistente_uso"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    persona: Mapped[str] = mapped_column(String(20))
    at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)
    modelo: Mapped[str] = mapped_column(String(60))
    pregunta: Mapped[int] = mapped_column(Integer, default=0)                # 1: empieza una pregunta (las vueltas, 0)
    entrada: Mapped[int] = mapped_column(Integer, default=0)
    salida: Mapped[int] = mapped_column(Integer, default=0)
    coste: Mapped[float] = mapped_column(Float, default=0.0)                 # dólares
    nada: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
