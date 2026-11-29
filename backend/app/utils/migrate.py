"""Tiny additive migration: add new columns to existing SQLite/Postgres tables.

`Base.metadata.create_all` creates missing tables but never adds columns to
existing ones, so new NotificationSettings columns would break existing DBs.
"""
import logging
from sqlalchemy import inspect, text

logger = logging.getLogger(__name__)


def add_missing_columns(engine, Base) -> None:
    insp = inspect(engine)
    with engine.begin() as conn:
        for table in Base.metadata.sorted_tables:
            if not insp.has_table(table.name):
                continue
            existing = {c["name"] for c in insp.get_columns(table.name)}
            for col in table.columns:
                if col.name in existing:
                    continue
                coltype = col.type.compile(engine.dialect)
                default = ""
                if col.default is not None and getattr(col.default, "is_scalar", False):
                    v = col.default.arg
                    default = f" DEFAULT {int(v) if isinstance(v, bool) else repr(v)}"
                conn.execute(text(f'ALTER TABLE {table.name} ADD COLUMN {col.name} {coltype}{default}'))
                logger.info(f"➕ Added column {table.name}.{col.name}")
