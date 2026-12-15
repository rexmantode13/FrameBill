from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "FrameBill API"
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "framebill"
    JWT_SECRET_KEY: str = "change-me-in-production-min-32-chars"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    FRONTEND_ORIGIN: str = "http://localhost:5173"
    COOKIE_SECURE: bool = False
    COOKIE_NAME: str = "framebill_token"
    CLOUDINARY_URL: str = ""
    EXCHANGE_RATE_API_KEY: str = ""
    BREVO_API_KEY: str = ""
    EMAIL_SENDER: str = "noreply@framebill.io"


settings = Settings()
