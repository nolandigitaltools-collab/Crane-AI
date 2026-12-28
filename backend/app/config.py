import os
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    environment: str = "development"
    database_url: str = "postgresql+psycopg://crane:crane@localhost:5432/crane"
    frontend_origin: str = "http://localhost:3000"
    openai_api_key: str = ""
    gemini_api_key: str = ""
    groq_api_key: str = ""
    sunbird_api_key: str = ""
    cloudflare_api_token: str = ""
    cloudflare_account_id: str = ""
    payments_sandbox_secret: str = ""
    session_days: int = 14
    brevo_api_key: str = ""
    mail_from: str = ""
    app_url: str = "https://crane-ai-web.onrender.com"

    @property
    def production(self) -> bool:
        return self.environment.lower() == "production" or "RENDER" in os.environ


@lru_cache
def get_settings() -> Settings:
    return Settings()
