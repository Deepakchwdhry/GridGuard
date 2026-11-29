"""
Live monitor + demo scenarios.

GET  /api/live/status             – realtime state of each device (polled by the Live page)
POST /api/demo/trigger/{scenario} – inject realistic sensor data so the alert rules fire right now
POST /api/demo/reset              – remove injected demo data and demo alerts
"""
import asyncio
import logging
import random
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import SessionLocal, get_db
from app.models.alert import Alert
from app.models.appliance import Appliance
from app.models.device import Device
from app.models.notification_settings import NotificationSettings
from app.models.reading import Reading
from app.models.sensor import Sensor
from app.models.user import User
from app.services import alert_rules as rules
from app.utils.security import get_current_active_user

logger = logging.getLogger(__name__)
settings = get_settings()
router = APIRouter(tags=["live"])

STALE_AFTER = timedelta(minutes=5)
_streams: dict[int, asyncio.Task] = {}


# ─────────────────────────────────────────────
#  helpers
# ─────────────────────────────────────────────
def _ns(db: Session, user_id: int) -> NotificationSettings | None:
    return db.query(NotificationSettings).filter(NotificationSettings.user_id == user_id).first()


def _iso(dt):
    """Naive datetimes in the DB are UTC – mark them so browsers convert correctly."""
    if dt is None:
        return None
    return dt.isoformat() + ("Z" if dt.tzinfo is None else "")


def _appliance_for(db: Session, sensor_id: int | None):
    if not sensor_id:
        return None
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    return db.query(Appliance).filter(Appliance.id == sensor.appliance_id).first() if sensor and sensor.appliance_id else None


def _pick_demo_device(db: Session, user_id: int) -> Device:
    devices = db.query(Device).filter(Device.user_id == user_id, Device.is_active == True).all()  # noqa: E712
    if not devices:
        raise HTTPException(400, "No device on this account. Log in as pro@gridguard.demo for the demo.")
    counts = dict(db.query(Reading.device_id, func.count(Reading.id)).filter(
        Reading.device_id.in_([d.id for d in devices])).group_by(Reading.device_id).all())
    return max(devices, key=lambda d: counts.get(d.id, 0))


def _ac_sensor_id(db: Session, device_id: int) -> int | None:
    row = (
        db.query(Sensor.id)
        .join(Appliance, Appliance.id == Sensor.appliance_id)
        .filter(Sensor.device_id == device_id)
        .filter((Appliance.name.ilike("%air%")) | (Appliance.name.ilike("%ac%")))
        .first()
    )
    return row[0] if row else None


# ─────────────────────────────────────────────
#  GET /api/live/status
# ─────────────────────────────────────────────
@router.get("/api/live/status")
def live_status(db: Session = Depends(get_db), user: User = Depends(get_current_active_user)):
    ns = _ns(db, user.id)
    minutes = (ns.unoccupied_minutes if ns else None) or 10
    min_watts = (ns.unoccupied_min_watts if ns else None) or 300.0
    now = rules._utcnow_naive()

    out = []
    for dev in db.query(Device).filter(Device.user_id == user.id, Device.is_active == True).all():  # noqa: E712
        recent = (
            db.query(Reading).filter(Reading.device_id == dev.id, Reading.timestamp >= now - timedelta(minutes=45))
            .order_by(Reading.timestamp.desc()).limit(400).all()
        )
        latest = recent[0] if recent else db.query(Reading).filter(Reading.device_id == dev.id).order_by(Reading.timestamp.desc()).first()
        if not latest:
            continue

        online = (now - latest.timestamp) <= STALE_AFTER
        # how long has the room been continuously empty?
        empty_s = 0.0
        if recent and recent[0].occupancy is False:
            end = recent[0].timestamp
            start = end
            for r in recent:
                if r.occupancy is False:
                    start = r.timestamp
                else:
                    break
            empty_s = (end - start).total_seconds()

        watts = latest.watts or 0.0
        if not online:
            state = "offline"
        elif latest.occupancy is False and watts >= min_watts and empty_s >= minutes * 60 * 0.8:
            state = "wasting"
        elif latest.occupancy is False and watts >= min_watts:
            state = "warning"          # empty + load on, countdown running
        elif latest.occupancy is False:
            state = "empty"
        else:
            state = "occupied"

        today_kwh, avg, n_days = rules.compute_today_vs_usual(db, dev.id)
        pct = ((today_kwh / avg - 1) * 100) if avg > 0 else 0.0
        app_obj = _appliance_for(db, latest.sensor_id)

        out.append({
            "device_id": dev.id,
            "name": dev.name,
            "location": (app_obj.location if app_obj and app_obj.location else dev.location),
            "appliance": app_obj.name if app_obj else None,
            "state": state,
            "online": online,
            "watts": round(watts, 1),
            "occupancy": latest.occupancy,
            "last_reading": _iso(latest.timestamp),
            "empty_seconds": round(empty_s),
            "trigger_seconds": minutes * 60,
            "today_kwh": round(today_kwh, 3),
            "usual_kwh": round(avg, 3),
            "pct_vs_usual": round(pct, 1),
            "history_days": n_days,
            "high_usage": bool(avg > 0 and today_kwh > avg * ((ns.high_usage_factor if ns else None) or 1.3)
                               and today_kwh >= settings.high_usage_min_kwh and n_days >= settings.high_usage_min_history_days),
            "spark": [
                {"t": _iso(r.timestamp), "w": round(r.watts or 0), "occ": r.occupancy}
                for r in reversed(recent[:60])
            ],
        })

    alerts = (
        db.query(Alert).filter(Alert.user_id == user.id)
        .order_by(Alert.created_at.desc()).limit(10).all()
    )
    return {
        "server_time": _iso(now),
        "devices": out,
        "alerts": [
            {"id": a.id, "type": a.alert_type, "severity": a.severity, "title": a.title,
             "message": a.message, "created_at": _iso(a.created_at)}
            for a in alerts
        ],
        "notify": {
            "unoccupied_minutes": minutes,
            "unoccupied_min_watts": min_watts,
            "telegram": bool(ns and ns.telegram_chat_id),
            "sms_or_whatsapp": bool(ns and (ns.sms_enabled or ns.whatsapp_enabled)),
            "call": bool(ns and ns.call_enabled and (ns.telegram_username or ns.call_number or ns.phone_number)),
        },
    }


# ─────────────────────────────────────────────
#  Demo scenarios
# ─────────────────────────────────────────────
async def _stream_demo(device_id: int, sensor_id: int | None, occupied: bool, seconds: int = 120):
    """Keep feeding live readings after a trigger so the Live page keeps moving."""
    try:
        for _ in range(seconds // 3):
            await asyncio.sleep(3)
            db = SessionLocal()
            try:
                w = random.uniform(1420, 1580) if not occupied else random.uniform(900, 1700)
                db.add(Reading(device_id=device_id, sensor_id=sensor_id, watts=w, kwh=w / 1000 * 3 / 3600,
                               voltage=random.uniform(228, 233), current=w / 230, power_factor=0.95,
                               occupancy=occupied, occupancy_count=1 if occupied else 0, is_demo=True,
                               timestamp=rules._utcnow_naive()))
                dev = db.query(Device).filter(Device.id == device_id).first()
                if dev:
                    dev.is_online = True
                    dev.last_seen = rules._utcnow_naive()
                db.commit()
            finally:
                db.close()
    except asyncio.CancelledError:
        pass


def demo_active(device_id: int) -> bool:
    """True while a demo scenario is feeding this device (real sensor input is ignored)."""
    t = _streams.get(device_id)
    return bool(t and not t.done())


def _start_stream(device_id: int, sensor_id: int | None, occupied: bool):
    old = _streams.pop(device_id, None)
    if old:
        old.cancel()
    _streams[device_id] = asyncio.create_task(_stream_demo(device_id, sensor_id, occupied))


@router.post("/api/demo/trigger/{scenario}")
async def demo_trigger(scenario: str, db: Session = Depends(get_db), user: User = Depends(get_current_active_user)):
    ns = _ns(db, user.id)
    if not ns:
        raise HTTPException(400, "Open Notification Settings first and add your Telegram chat ID.")
    device = _pick_demo_device(db, user.id)
    sensor_id = _ac_sensor_id(db, device.id)
    now = rules._utcnow_naive()
    device.is_online = True
    device.last_seen = now

    if scenario == "empty_room_ac_on":
        minutes = ns.unoccupied_minutes or 10
        steps = int(minutes * 60 / 5) + 4
        # make the demo window clean: drop real readings that overlap it
        db.query(Reading).filter(
            Reading.device_id == device.id, Reading.is_demo.isnot(True),
            Reading.timestamp >= now - timedelta(seconds=5 * steps + 10),
        ).delete(synchronize_session=False)
        for i in range(steps, -1, -1):
            w = random.uniform(1420, 1580)
            db.add(Reading(device_id=device.id, sensor_id=sensor_id, watts=w, kwh=w / 1000 * 5 / 3600,
                           voltage=random.uniform(228, 233), current=w / 230, power_factor=0.95,
                           occupancy=False, occupancy_count=0, is_demo=True,
                           timestamp=now - timedelta(seconds=5 * i)))
        db.commit()
        rules.run_alert_rules(db, device, user, sensor_id, force=True)
        _start_stream(device.id, sensor_id, occupied=False)
        return {"ok": True, "scenario": scenario, "device": device.name,
                "detail": f"Room empty for {minutes} min with ~1500 W load → alert + call dispatched."}

    if scenario == "high_usage_day":
        _, avg, n_days = rules.compute_today_vs_usual(db, device.id)
        if n_days < settings.high_usage_min_history_days or avg <= 0:
            raise HTTPException(400, "Not enough past-day history on this device to compare.")
        factor = ns.high_usage_factor or 1.3
        target = max(avg * factor * 1.5, settings.high_usage_min_kwh * 1.5)
        today_start = rules._local_midnight_utc_naive(now)
        total_s = max((now - today_start).total_seconds(), 600)
        n = 24
        step = total_s / n
        for i in range(n):
            kwh = target / n
            w = kwh * 1000 / (step / 3600)
            db.add(Reading(device_id=device.id, sensor_id=sensor_id, watts=w, kwh=kwh, voltage=230, current=w / 230,
                           power_factor=0.95, occupancy=True, occupancy_count=2, is_demo=True,
                           timestamp=today_start + timedelta(seconds=step * (i + 0.5))))
        db.commit()
        rules.run_alert_rules(db, device, user, sensor_id, force=True)
        _start_stream(device.id, sensor_id, occupied=True)
        return {"ok": True, "scenario": scenario, "device": device.name,
                "detail": f"Today {target:.2f} kWh vs usual {avg:.2f} kWh → unusual-day alert dispatched."}

    raise HTTPException(404, "Unknown scenario. Use empty_room_ac_on or high_usage_day.")


@router.post("/api/demo/reset")
async def demo_reset(db: Session = Depends(get_db), user: User = Depends(get_current_active_user)):
    ids = [d.id for d in db.query(Device).filter(Device.user_id == user.id).all()]
    for did in ids:
        t = _streams.pop(did, None)
        if t:
            t.cancel()
    n_r = db.query(Reading).filter(Reading.device_id.in_(ids), Reading.is_demo == True).delete(synchronize_session=False)  # noqa: E712
    # only alerts generated by the live rules (not seeded sample alerts)
    n_a = db.query(Alert).filter(
        Alert.user_id == user.id, Alert.alert_type.in_(["wastage", "high_usage_day"]),
        (Alert.message.like("No presence for%")) | (Alert.message.like("%kWh so far vs usual%")),
    ).delete(synchronize_session=False)
    db.commit()
    rules._last_high_usage_check.clear()
    return {"ok": True, "readings_removed": n_r, "alerts_removed": n_a}
