from pydantic_settings import BaseSettings
from pydantic import Field
from pathlib import Path


class Settings(BaseSettings):
    # Anthropic
    anthropic_api_key: str = Field(default="", env="ANTHROPIC_API_KEY")
    claude_model: str = Field(default="claude-sonnet-4-6", env="CLAUDE_MODEL")
    # IA que lee los albaranes de compra (nov. 2026). Los modelos desde el 4.7 ven la imagen con mucho más detalle
    # (2576 px de lado frente a 1568), que es lo que hacía falta para los números pequeños de las fotos y escaneos.
    # Si la clave no tiene ese modelo, la lectura vuelve sola al de `claude_model`.
    claude_model_lectura: str = Field(default="claude-sonnet-5-5", env="CLAUDE_MODEL_LECTURA")

    # El asistente (enero de 2027). El pequeño entiende y elige herramienta; los precios y las cuentas los pone la app.
    # Si ese modelo no puede, contesta el de leer albaranes. Tope de gasto al mes, en dólares.
    claude_model_asistente: str = Field(default="claude-haiku-5-5", env="CLAUDE_MODEL_ASISTENTE")
    asistente_esfuerzo: str = Field(default="medium", env="ASISTENTE_ESFUERZO")
    asistente_tope: float = Field(default=10.0, env="ASISTENTE_TOPE")
    # El oído y la voz del asistente (`services/voz_service.py`): clave de ElevenLabs. Sin clave, el botón de hablar abre el teclado
    # (que tiene su micrófono). Con VOZ_URL, el oído es otro servicio con la dirección «/v1/audio/transcriptions» y no hay voz de persona.
    voz_clave: str = Field(default="", env="VOZ_CLAVE")
    voz_url: str = Field(default="", env="VOZ_URL")
    voz_modelo: str = Field(default="", env="VOZ_MODELO")
    oido_modelo: str = Field(default="scribe_v3", env="OIDO_MODELO")
    habla_modelo: str = Field(default="eleven_v4_turbo", env="HABLA_MODELO")

    # Database
    database_url: str = Field(default="sqlite:////data/app.db", env="DATABASE_URL")

    # Storage
    upload_dir: str = Field(default="/data/uploads", env="UPLOAD_DIR")
    export_dir: str = Field(default="/data/exports", env="EXPORT_DIR")
    max_upload_size_mb: int = Field(default=20, env="MAX_UPLOAD_SIZE_MB")

    # App
    base_url: str = Field(default="http://localhost:3000", env="BASE_URL")
    allowed_extensions: str = Field(default="pdf,jpg,jpeg,png", env="ALLOWED_EXTENSIONS")

    # Envío de correos desde casafonsomc@gmail.com a través de un Apps Script
    # (Railway Hobby bloquea SMTP, así que se envía por HTTPS)
    mail_relay_url: str = Field(default="", env="MAIL_RELAY_URL")
    mail_relay_key: str = Field(default="", env="MAIL_RELAY_KEY")
    # Códigos de acceso por persona: "andres:123456,patricia:...,oscar:...,melchor:...,tienda:..."
    codigos: str = Field(default="", env="CODIGOS")
    # Carpeta «ALBARANES» de Drive (casafonsomc@gmail.com) con una subcarpeta por proveedor
    # Clave con la que el script de facturas manda los vencimientos (solo en Railway)
    vencimientos_clave: str = Field(default="", env="VENCIMIENTOS_CLAVE")
    drive_albaranes_id: str = Field(default="1-1jmSwZz4ctHkMtP_4KWApb6X6Ey1_Jz", env="DRIVE_ALBARANES_ID")

    # WhatsApp de la empresa (API de Meta, número de la oficina conectado por «coexistencia»).
    # Sin token o sin número no se manda nada. Solo en Railway, nunca en el código.
    whatsapp_token: str = Field(default="", env="WHATSAPP_TOKEN")
    whatsapp_phone_id: str = Field(default="", env="WHATSAPP_PHONE_ID")
    whatsapp_plantilla: str = Field(default="entrega_sin_firma", env="WHATSAPP_PLANTILLA")
    whatsapp_idioma: str = Field(default="es", env="WHATSAPP_IDIOMA")

    # OCR
    tesseract_lang: str = Field(default="spa+eng", env="TESSERACT_LANG")

    class Config:
        env_file = ".env"
        case_sensitive = False

    @property
    def allowed_ext_list(self) -> list[str]:
        return [e.strip().lower() for e in self.allowed_extensions.split(",")]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024


settings = Settings()

# Ensure directories exist
Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
Path(settings.export_dir).mkdir(parents=True, exist_ok=True)
