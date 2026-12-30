from collections.abc import Generator
from contextlib import contextmanager
from pathlib import Path

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Base declarative class for all SQLAlchemy ORM models."""


DEFAULT_SQLITE_PATH = Path(__file__).resolve().parents[2] / "data" / "bayyinah_quran.db"

_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def get_effective_database_url() -> str:
    """Return configured DATABASE_URL or fallback to local SQLite corpus DB."""
    settings = get_settings()
    if settings.is_database_configured:
        return settings.database_url.strip()
    DEFAULT_SQLITE_PATH.parent.mkdir(parents=True, exist_ok=True)
    return f"sqlite:///{DEFAULT_SQLITE_PATH.as_posix()}"


def get_engine() -> Engine:
    """Create or return the singleton SQLAlchemy engine."""
    global _engine, _session_factory
    if _engine is None:
        url = get_effective_database_url()
        is_sqlite = url.startswith("sqlite")
        connect_args = {"check_same_thread": False} if is_sqlite else {}
        kwargs: dict[str, object] = {
            "pool_pre_ping": not is_sqlite,
            "future": True,
            "connect_args": connect_args,
        }
        if not is_sqlite:
            kwargs["pool_size"] = 5
            kwargs["max_overflow"] = 10

        _engine = create_engine(url, **kwargs)  # type: ignore[arg-type]

        if is_sqlite:

            @event.listens_for(_engine, "connect")
            def _enable_sqlite_fk(dbapi_connection: object, _connection_record: object) -> None:
                cursor = dbapi_connection.cursor()  # type: ignore[attr-defined]
                cursor.execute("PRAGMA foreign_keys=ON")
                cursor.execute("PRAGMA journal_mode=WAL")
                cursor.close()

        _session_factory = sessionmaker(
            bind=_engine,
            autoflush=False,
            autocommit=False,
            expire_on_commit=False,
        )
    return _engine


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a SQLAlchemy session."""
    get_engine()
    assert _session_factory is not None
    session = _session_factory()
    try:
        yield session
    finally:
        session.close()


@contextmanager
def session_scope() -> Generator[Session, None, None]:
    """Transactional session scope for backend services and ingestion scripts."""
    get_engine()
    assert _session_factory is not None
    session = _session_factory()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
