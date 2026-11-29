from datetime import timezone

from sqlalchemy import DateTime
from sqlalchemy.types import TypeDecorator


class UTCDateTime(TypeDecorator):
    """timestamptz column that always returns *naive UTC* datetimes.

    SQLite returns naive datetimes while PostgreSQL returns tz-aware ones; the
    app's alert/live logic compares against naive-UTC "now", so normalise here.
    """
    impl = DateTime(timezone=True)
    cache_ok = True

    def process_result_value(self, value, dialect):
        if value is not None and value.tzinfo is not None:
            return value.astimezone(timezone.utc).replace(tzinfo=None)
        return value
