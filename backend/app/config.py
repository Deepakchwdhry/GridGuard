from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    database_url: str = "sqlite:///./gridguard.db"
    secret_key: str = "gridguard-dev-secret-key-2024"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 10080  # 7 days
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://localhost:3000"
    electricity_rate_per_kwh: float = 8.5  # ₹ per kWh
    auto_seed: bool = False  # seed demo users on startup if DB is empty (for hosted demo)

    # ── Notification Providers ──────────────────────────────
    # Fast2SMS (Indian SMS, free tier) → https://fast2sms.com
    fast2sms_api_key: str = ""

    # Twilio (SMS + WhatsApp) → https://twilio.com
    twilio_account_sid:    str = ""
    twilio_auth_token:     str = ""
    twilio_from_number:    str = ""       # e.g. +19876543210
    twilio_whatsapp_from:  str = ""       # e.g. whatsapp:+14155238886

    # Meta WhatsApp Cloud API (free 1000 msgs/month) → https://developers.facebook.com/docs/whatsapp/cloud-api
    meta_wa_token:    str = ""            # Permanent access token
    meta_wa_phone_id: str = ""            # Phone number ID from Meta dashboard

    # Telegram bot (FREE) → create via @BotFather, put token here
    telegram_bot_token: str = ""

    # Twilio Voice (phone call). Falls back to twilio_from_number if empty.
    twilio_voice_from:     str = ""

    # Notification defaults
    default_spike_threshold_watts: float = 3000.0

    # Alert rules
    local_timezone: str = "Asia/Kolkata"       # used for "day" boundaries
    alert_cooldown_minutes: int = 60           # min gap between repeat wastage alerts/calls per device
    high_usage_min_history_days: int = 3       # need this many past days to compare
    high_usage_min_kwh: float = 1.0            # ignore tiny absolute usage

    @property
    def sqlalchemy_url(self) -> str:
        # Render/Neon hand out postgres:// URLs; SQLAlchemy 2 needs postgresql://
        url = self.database_url
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg2://" + url[len(prefix):]
        return url

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
