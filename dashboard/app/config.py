from pydantic import BaseModel, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Machine(BaseModel):
    host: str
    user: str
    port: int = Field(22, ge=1, le=65535)
    control: bool = False
    signal_key: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]+$")


class Settings(BaseSettings):
    dashboard_password: str = "changeme"
    jwt_secret: str = "change-this-to-a-long-random-secret"
    jwt_algorithm: str = "HS256"
    jwt_expire_days: int = 30

    google_client_id: str = ""
    google_client_secret: str = ""
    google_allowed_email: str = ""

    tailscale_client_id: str = ""
    tailscale_client_secret: str = ""
    tailscale_tailnet: str = "-"

    analytics_hosts: dict[str, Machine] = {}
    analytics_proxy_source: dict[str, str] = {}
    analytics_proxy_projects: dict[str, list[str]] = {}
    analytics_origin: str = ""
    analytics_ssh_dir: str = "/run/analytics"
    analytics_local: bool = True
    analytics_db: str = "analytics.sqlite3"
    analytics_interfaces: dict[str, list[str]] = {}

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
