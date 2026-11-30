from pathlib import Path
from src.config import PROJECT_ROOT, ROOT_ENV_FILE, Settings, settings


def _parse_env_keys(env_path: Path) -> list[str]:
    keys: list[str] = []
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key = line.split("=", 1)[0].strip()
        if key:
            keys.append(key)
    return keys


def test_root_env_and_example_keys_match():
    env_path = PROJECT_ROOT / ".env"
    example_path = PROJECT_ROOT / ".env.example"

    assert ROOT_ENV_FILE == env_path
    assert env_path.exists()
    assert example_path.exists()

    env_keys = _parse_env_keys(env_path)
    example_keys = _parse_env_keys(example_path)
    assert env_keys == example_keys


def test_settings_loads_from_any_cwd(monkeypatch, tmp_path):
    # Even from an unrelated directory, Settings resolves PROJECT_ROOT/.env
    monkeypatch.chdir(tmp_path)
    s = Settings()
    assert s.PROJECT_NAME == "SecureAgent-SOC"
    assert s.DATABASE_URL.startswith("postgresql+asyncpg://")
    assert s.SYNC_DATABASE_URL.startswith("postgresql://")
    assert s.REDIS_URL.startswith("redis://")


def test_settings_auto_assembles_urls_from_components():
    s = Settings(
        _env_file=None,
        POSTGRES_USER="u1",
        POSTGRES_PASSWORD="p1",
        POSTGRES_SERVER="db.internal",
        POSTGRES_PORT=5433,
        POSTGRES_DB="soc_db",
        DATABASE_URL="",
        SYNC_DATABASE_URL="",
        REDIS_HOST="redis.internal",
        REDIS_PORT=6380,
        REDIS_DB=2,
        REDIS_URL="",
    )
    assert s.DATABASE_URL == "postgresql+asyncpg://u1:p1@db.internal:5433/soc_db"
    assert s.SYNC_DATABASE_URL == "postgresql://u1:p1@db.internal:5433/soc_db"
    assert s.REDIS_URL == "redis://redis.internal:6380/2"


def test_resolve_project_path():
    p = settings.resolve_project_path("data/ledger/evidence_ledger.jsonl", "fallback.jsonl")
    assert p == PROJECT_ROOT / "data/ledger/evidence_ledger.jsonl"
    p_default = settings.resolve_project_path(None, "data/fallback.jsonl")
    assert p_default == PROJECT_ROOT / "data/fallback.jsonl"
