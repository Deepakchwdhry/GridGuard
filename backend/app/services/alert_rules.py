"""
Alert rules evaluated on every IoT reading:

  1. HIGH-USAGE DAY   – today's kWh (so far) is well above the average of the
                        previous days up to the same time of day.
                        → SMS / WhatsApp, once per day.

  2. UNOCCUPIED + ON  – presence sensor (HLK-LD2410C) reports nobody in the room
                        for N minutes while the load stays above a threshold
                        (AC / appliance running).
                        → SMS / WhatsApp  +  automated phone call.
                        Repeats at most once per cooldown period per device.
"""
import asyncio
import logging
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.alert import Alert
from app.models.device import Device
from app.models.notification_settings import NotificationSettings
from app.models.reading import Reading
from app.models.sensor import Sensor
from app.models.user import User
from app.services.notification_service import (
    build_high_usage_message,
    build_unoccupied_message,
    build_unoccupied_voice_script,
    send_notification,
    send_telegram,
    send_voice_call_callmebot,
    send_voice_call_twilio,
)

logger = logging.getLogger(__name__)
settings = get_settings()

# Keep references so fire-and-forget tasks aren't garbage-collected mid-flight
_background_tasks: set = set()
# device_id -> last time the (heavier) high-usage query ran
_last_high_usage_check: dict[int, datetime] = {}
HIGH_USAGE_CHECK_EVERY = timedelta(seconds=30)   # near real-time


def _spawn(coro) -> None:
    task = asyncio.create_task(coro)
    _background_tasks.add(task)
    task.add_done_callback(_background_tasks.discard)


def _utcnow_naive() -> datetime:
    """Readings use SQLite func.now() → naive UTC."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _local_midnight_utc_naive(now_utc: datetime, days_ago: int = 0) -> datetime:
    tz = ZoneInfo(settings.local_timezone)
    local_now = now_utc.replace(tzinfo=timezone.utc).astimezone(tz)
    midnight = (local_now - timedelta(days=days_ago)).replace(hour=0, minute=0, second=0, microsecond=0)
    return midnight.astimezone(timezone.utc).replace(tzinfo=None)


def _msg_phone(ns: NotificationSettings) -> str | None:
    channel = ns.preferred_channel or "auto"
    return (
        ns.whatsapp_number if channel == "whatsapp" and ns.whatsapp_number else ns.phone_number
    ) or ns.whatsapp_number


async def _notify(ns: NotificationSettings, msg: str) -> None:
    """Free Telegram first, plus SMS/WhatsApp if configured."""
    if ns.telegram_chat_id:
        await send_telegram(ns.telegram_chat_id, msg)
    phone = _msg_phone(ns)
    if phone and (ns.sms_enabled or ns.whatsapp_enabled):
        await send_notification(phone, msg, ns.preferred_channel or "auto")


async def _call(ns: NotificationSettings, script: str) -> None:
    """Free CallMeBot Telegram call if username set, else Twilio."""
    if ns.telegram_username and await send_voice_call_callmebot(ns.telegram_username, script):
        return
    to = ns.call_number or ns.phone_number
    if to:
        await send_voice_call_twilio(to, script)


def _has_text_channel(ns: NotificationSettings) -> bool:
    return bool(ns.sms_enabled or ns.whatsapp_enabled or ns.telegram_chat_id)


def _recent_alert_exists(db: Session, device_id: int | None, user_id: int, alert_type: str, since: datetime) -> bool:
    q = db.query(Alert.id).filter(
        Alert.user_id == user_id,
        Alert.alert_type == alert_type,
        Alert.created_at >= since,
    )
    if device_id is not None:
        q = q.filter(Alert.device_id == device_id)
    return q.first() is not None


# ─────────────────────────────────────────────
#  Rule 1: high-usage day
# ─────────────────────────────────────────────
def compute_today_vs_usual(db: Session, device_id: int) -> tuple[float, float, int]:
    """(today_kwh_so_far, avg_kwh_same_window_prev_days, n_days_used)."""
    now = _utcnow_naive()
    today_start = _local_midnight_utc_naive(now)
    elapsed = now - today_start
    today_kwh = db.query(func.sum(Reading.kwh)).filter(
        Reading.device_id == device_id, Reading.timestamp >= today_start
    ).scalar() or 0.0
    past = []
    for d in range(1, 8):
        start = _local_midnight_utc_naive(now, d)
        total, n = db.query(func.sum(Reading.kwh), func.count(Reading.id)).filter(
            Reading.device_id == device_id,
            Reading.timestamp >= start,
            Reading.timestamp < start + elapsed,
            Reading.is_demo.isnot(True),   # history = real data only
        ).one()
        if n and total:
            past.append(total)
    avg = sum(past) / len(past) if past else 0.0
    return today_kwh, avg, len(past)


def check_high_usage_day(db: Session, device: Device, owner: User, ns: NotificationSettings, force: bool = False) -> None:
    if not ns.high_usage_alert_enabled or not _has_text_channel(ns):
        return

    now = _utcnow_naive()
    if not force:
        last = _last_high_usage_check.get(device.id)
        if last and now - last < HIGH_USAGE_CHECK_EVERY:
            return
    _last_high_usage_check[device.id] = now

    today_start = _local_midnight_utc_naive(now)
    if not force and _recent_alert_exists(db, device.id, owner.id, "high_usage_day", today_start):
        return  # already alerted today

    today_kwh, avg, n_days = compute_today_vs_usual(db, device.id)
    if today_kwh < settings.high_usage_min_kwh:
        return
    if n_days < settings.high_usage_min_history_days:
        return

    factor = ns.high_usage_factor or 1.3
    if avg <= 0 or today_kwh <= avg * factor:
        return

    pct_above = (today_kwh / avg - 1) * 100
    cost = today_kwh * settings.electricity_rate_per_kwh

    db.add(Alert(
        user_id=owner.id, device_id=device.id, alert_type="high_usage_day", severity="high",
        title=f"📈 Unusual high usage today on {device.name}",
        message=f"{today_kwh:.2f} kWh so far vs usual {avg:.2f} kWh ({pct_above:.0f}% higher).",
        value=today_kwh, threshold=avg * factor,
    ))
    db.commit()

    msg = build_high_usage_message(owner.name, today_kwh, avg, pct_above, cost)
    _spawn(_notify(ns, msg))
    logger.info(f"📈 High-usage alert ({today_kwh:.2f} vs avg {avg:.2f} kWh)")


# ─────────────────────────────────────────────
#  Rule 2: room unoccupied but appliance ON
# ─────────────────────────────────────────────
def check_unoccupied_with_load(
    db: Session, device: Device, owner: User, ns: NotificationSettings, sensor_id: int | None,
    force: bool = False,
) -> None:
    if not ns.unoccupied_alert_enabled:
        return
    if not (_has_text_channel(ns) or ns.call_enabled):
        return

    minutes = ns.unoccupied_minutes or 10
    min_watts = ns.unoccupied_min_watts or 300.0
    now = _utcnow_naive()
    since = now - timedelta(minutes=minutes)

    rows = db.query(Reading.timestamp, Reading.watts, Reading.occupancy).filter(
        Reading.device_id == device.id, Reading.timestamp >= since
    ).order_by(Reading.timestamp).all()
    if len(rows) < 2:
        return

    # Window must actually be covered by data (not just 2 readings seconds apart)
    span = (rows[-1].timestamp - rows[0].timestamp).total_seconds()
    if span < minutes * 60 * 0.8:
        return
    # Presence must be explicitly False the whole time (None = sensor missing → don't guess)
    if any(r.occupancy is not False for r in rows):
        return
    # Appliance must be ON for (almost) the whole window. Real ACs cycle their
    # compressor, so tolerate brief dips: >= 80% of readings above the threshold.
    on_fraction = sum(1 for r in rows if (r.watts or 0) >= min_watts) / len(rows)
    if on_fraction < 0.8:
        return

    cooldown = timedelta(minutes=settings.alert_cooldown_minutes)
    if not force and _recent_alert_exists(db, device.id, owner.id, "wastage", now - cooldown):
        return

    watts = rows[-1].watts or 0.0
    location = device.location or device.name
    appliance = "an appliance"
    if sensor_id:
        sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
        app_obj = getattr(sensor, "appliance", None) if sensor else None
        if app_obj and app_obj.name:
            appliance = app_obj.name
            location = app_obj.location or location
    if appliance == "an appliance" and watts >= 800:
        appliance = "the AC or a heavy appliance"

    db.add(Alert(
        user_id=owner.id, device_id=device.id, alert_type="wastage", severity="critical",
        title=f"🚨 {location} empty but {appliance} is ON",
        message=f"No presence for {minutes}+ min while drawing {watts:.0f} W.",
        value=watts, threshold=min_watts,
    ))
    db.commit()

    if _has_text_channel(ns):
        _spawn(_notify(ns, build_unoccupied_message(owner.name, location, appliance, watts, minutes)))

    if ns.call_enabled:
        _spawn(_call(ns, build_unoccupied_voice_script(location, appliance, minutes)))
        logger.info(f"📞 Wastage call ({location}, {watts:.0f} W)")


def run_alert_rules(db: Session, device: Device, owner: User, sensor_id: int | None, force: bool = False) -> None:
    """Entry point called after each reading is stored. Never raises."""
    try:
        ns = db.query(NotificationSettings).filter(NotificationSettings.user_id == owner.id).first()
        if not ns:
            return
        check_unoccupied_with_load(db, device, owner, ns, sensor_id, force)
        check_high_usage_day(db, device, owner, ns, force)
    except Exception:
        logger.exception("alert rule evaluation failed")
