from pathlib import Path
from typing import List, Optional
from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolve repository root .env reliably regardless of current working directory
PROJECT_ROOT = Path(__file__).resolve().parents[2]
ROOT_ENV_FILE = PROJECT_ROOT / ".env"

# Development defaults. The production check below refuses them and the CHANGE_ME placeholders of .env.example.
DEV_SECRET_KEY = "change-me-in-env"
DEV_POSTGRES_PASSWORD = "secureagent_secret_2026"


def _is_placeholder(value: str, dev_default: str) -> bool:
    return value == dev_default or "change_me" in value.lower().replace("-", "_")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ROOT_ENV_FILE),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Project & Server
    PROJECT_NAME: str = "SecureAgent-SOC"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api/v1"
    BACKEND_HOST: str = "127.0.0.1"
    BACKEND_PORT: int = 8000

    # Security & Tokens
    SECRET_KEY: str = DEV_SECRET_KEY
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "https://cysecprp.github.io",  # project website on GitHub Pages
    ]

    # API access: comma-separated keys sent as the X-API-Key header; empty leaves the API open (development only)
    API_KEYS: str = ""
    RATE_LIMIT_PER_MINUTE: int = 0  # /ingest requests per key per minute; 0 turns the limit off
    AUTO_CREATE_TABLES: bool = True  # production runs Alembic migrations instead

    # PostgreSQL Database
    POSTGRES_USER: str = "secureagent"
    POSTGRES_PASSWORD: str = DEV_POSTGRES_PASSWORD
    POSTGRES_SERVER: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "secureagent_soc"
    DATABASE_URL: Optional[str] = None
    SYNC_DATABASE_URL: Optional[str] = None

    @field_validator("DATABASE_URL", mode="before")
    def assemble_async_db_connection(cls, v: Optional[str], info) -> str:
        if isinstance(v, str) and v.strip():
            return v.strip()
        data = info.data
        user = data.get("POSTGRES_USER", "secureagent")
        password = data.get("POSTGRES_PASSWORD", "secureagent_secret_2026")
        server = data.get("POSTGRES_SERVER", "localhost")
        port = data.get("POSTGRES_PORT", 5432)
        db = data.get("POSTGRES_DB", "secureagent_soc")
        return f"postgresql+asyncpg://{user}:{password}@{server}:{port}/{db}"

    @field_validator("SYNC_DATABASE_URL", mode="before")
    def assemble_sync_db_connection(cls, v: Optional[str], info) -> str:
        if isinstance(v, str) and v.strip():
            return v.strip()
        data = info.data
        user = data.get("POSTGRES_USER", "secureagent")
        password = data.get("POSTGRES_PASSWORD", "secureagent_secret_2026")
        server = data.get("POSTGRES_SERVER", "localhost")
        port = data.get("POSTGRES_PORT", 5432)
        db = data.get("POSTGRES_DB", "secureagent_soc")
        return f"postgresql://{user}:{password}@{server}:{port}/{db}"

    # Redis Cache & Broker
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_URL: Optional[str] = None

    @field_validator("REDIS_URL", mode="before")
    def assemble_redis_connection(cls, v: Optional[str], info) -> str:
        if isinstance(v, str) and v.strip():
            return v.strip()
        data = info.data
        host = data.get("REDIS_HOST", "localhost")
        port = data.get("REDIS_PORT", 6379)
        db = data.get("REDIS_DB", 0)
        return f"redis://{host}:{port}/{db}"

    # Qdrant Vector Search
    QDRANT_HOST: str = "localhost"
    QDRANT_PORT: int = 6333
    QDRANT_GRPC_PORT: int = 6334
    QDRANT_COLLECTION_ALERTS: str = "soc_alerts"
    QDRANT_COLLECTION_RULES: str = "soc_rules"

    # Open Policy Agent (SC2)
    OPA_URL: str = "http://localhost:8181"

    # LLM Settings
    LLM_PROVIDER: str = "ollama"  # mock | ollama | vllm
    LLM_MODEL: str = "qwen2.5:7b"
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    VLLM_BASE_URL: str = "http://localhost:8000/v1"
    LLM_TEMPERATURE: float = 0.1
    LLM_MAX_TOKENS: int = 2048

    # Autonomy & Verification Bounds (N1–N5 + AEI)
    AEI_AUTOCLOSE_THRESHOLD: float = 0.85
    AEI_ESCALATE_THRESHOLD: float = 0.60
    EMA_ALPHA_REWARD: float = 0.02
    EMA_ALPHA_DECAY: float = 0.20
    TAINT_CONTAINMENT_THRESHOLD: float = 0.40
    MAX_CRITIQUE_ROUNDS: int = 2
    INGESTION_DEDUP_WINDOW_SECONDS: int = 600
    WATCHDOG_WINDOW_SECONDS: float = 10.0
    WATCHDOG_MAX_INVOCATIONS: int = 10
    WATCHDOG_MAX_TOKENS: int = 15000
    WATCHDOG_MAX_BURST_PER_SEC: int = 5
    N5_FPR_THRESHOLD: float = 0.01

    # Security Control 3 (SC3: Memory Poisoning Guard)
    SC3_HIGH_TAINT_BENIGN_THRESHOLD: float = 0.80
    SC3_REQUIRE_EGS_ONE: bool = True

    # Storage & Data File Overrides (relative to PROJECT_ROOT if relative, or absolute)
    EVIDENCE_LEDGER_PATH: Optional[str] = None
    LEDGER_KEY_PATH: Optional[str] = None
    LORA_FEEDBACK_PATH: Optional[str] = None
    HISTORICAL_REPLAY_LOG_PATH: Optional[str] = None

    def resolve_project_path(self, configured: Optional[str], default_relative: str) -> Path:
        if configured and configured.strip():
            p = Path(configured.strip())
            return p if p.is_absolute() else PROJECT_ROOT / p
        return PROJECT_ROOT / default_relative

    @property
    def api_keys(self) -> List[str]:
        return [key.strip() for key in self.API_KEYS.split(",") if key.strip()]

    @model_validator(mode="after")
    def refuse_unsafe_production_settings(self) -> "Settings":
        if self.ENVIRONMENT.lower() != "production":
            return self
        problems = []
        if _is_placeholder(self.SECRET_KEY, DEV_SECRET_KEY) or len(self.SECRET_KEY) < 32:
            problems.append("SECRET_KEY must be a random value of at least 32 characters")
        if _is_placeholder(self.POSTGRES_PASSWORD, DEV_POSTGRES_PASSWORD):
            problems.append("POSTGRES_PASSWORD must not be the development default")
        if not self.api_keys:
            problems.append("API_KEYS must contain at least one key")
        elif any(len(key) < 24 for key in self.api_keys):
            problems.append("every API key must be at least 24 characters")
        if self.DEBUG:
            problems.append("DEBUG must be false")
        if problems:
            raise ValueError("Unsafe production settings: " + "; ".join(problems))
        return self


settings = Settings()
