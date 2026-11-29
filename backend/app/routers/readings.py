from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
from app.database import get_db
from app.models.device import Device
from app.models.sensor import Sensor
from app.models.reading import Reading
from app.models.user import User
from app.schemas import ReadingCreate, ReadingOut
from app.utils.security import get_current_active_user

router = APIRouter(prefix="/api/readings", tags=["readings"])


def get_device_by_api_key(api_key: str, db: Session) -> Device:
    device = db.query(Device).filter(Device.api_key == api_key, Device.is_active == True).first()
    if not device:
        raise HTTPException(status_code=401, detail="Invalid device API key")
    return device


@router.post("/ingest")
async def ingest_reading(
    payload: ReadingCreate,
    x_api_key: str = Header(..., alias="X-API-Key"),
    db: Session = Depends(get_db),
):
    """IoT device endpoint - authenticated by device API key.
    Automatically fires WhatsApp/SMS notification if watts exceeds user's threshold.
    """
    from app.models.notification_settings import NotificationSettings
    from app.services.notification_service import (
        send_notification, build_spike_message
    )
    import asyncio, logging
    logger = logging.getLogger(__name__)

    device = get_device_by_api_key(x_api_key, db)

    # While a demo scenario is running, it owns this device's data stream.
    from app.routers.live import demo_active
    if demo_active(device.id):
        return {"status": "ok", "device_id": device.id, "watts": payload.watts, "demo_override": True}

    reading = Reading(
        device_id=device.id,
        sensor_id=payload.sensor_id,
        watts=payload.watts,
        kwh=payload.kwh,
        voltage=payload.voltage,
        current=payload.current,
        power_factor=payload.power_factor,
        frequency=payload.frequency,
        occupancy=payload.occupancy,
        occupancy_count=payload.occupancy_count,
    )
    db.add(reading)

    # Update device last_seen + online status
    device.last_seen = datetime.now(timezone.utc)
    device.is_online = True
    db.commit()

    # ── Spike Notification Check ─────────────────────────────
    # Get owner of this device
    owner: User = db.query(User).filter(User.id == device.user_id).first()
    if owner:
        ns = db.query(NotificationSettings).filter(
            NotificationSettings.user_id == owner.id
        ).first()

        if ns and ns.spike_alert_enabled and (ns.sms_enabled or ns.whatsapp_enabled):
            threshold = ns.spike_threshold_watts or 3000.0

            if payload.watts and payload.watts >= threshold:
                # Calculate today's totals for the message
                from sqlalchemy import func
                from datetime import date
                today_start = datetime.combine(date.today(), datetime.min.time())
                today_kwh = db.query(func.sum(Reading.kwh)).filter(
                    Reading.device_id == device.id,
                    Reading.timestamp >= today_start,
                ).scalar() or 0.0

                from app.config import get_settings
                rate = get_settings().electricity_rate_per_kwh
                today_cost = today_kwh * rate

                message = build_spike_message(
                    user_name=owner.name,
                    watts=payload.watts,
                    kwh_today=today_kwh,
                    cost_today=today_cost,
                    device_name=device.name,
                    threshold_watts=threshold,
                )

                # Choose phone number based on preferred channel
                channel = ns.preferred_channel or "auto"
                phone = (
                    ns.whatsapp_number if channel == "whatsapp" and ns.whatsapp_number
                    else ns.phone_number
                ) or ns.whatsapp_number

                if phone:
                    # Fire-and-forget — don't block the response
                    asyncio.create_task(send_notification(phone, message, channel))
                    logger.info(f"🔔 Spike alert dispatched → {phone} ({payload.watts}W ≥ {threshold}W)")

    # ── New rules: high-usage day + unoccupied-room wastage (SMS/WhatsApp + call) ──
    if owner:
        from app.services.alert_rules import run_alert_rules
        run_alert_rules(db, device, owner, payload.sensor_id)

    return {"status": "ok", "device_id": device.id, "watts": payload.watts}


@router.get("/{device_id}", response_model=List[ReadingOut])
def get_readings(
    device_id: int,
    limit: int = 100,
    start: Optional[datetime] = None,
    end: Optional[datetime] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    device = db.query(Device).filter(Device.id == device_id, Device.user_id == current_user.id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")

    q = db.query(Reading).filter(Reading.device_id == device_id)
    if start:
        q = q.filter(Reading.timestamp >= start)
    if end:
        q = q.filter(Reading.timestamp <= end)
    return q.order_by(Reading.timestamp.desc()).limit(limit).all()


@router.get("/{device_id}/latest", response_model=Optional[ReadingOut])
def get_latest_reading(device_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    device = db.query(Device).filter(Device.id == device_id, Device.user_id == current_user.id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return db.query(Reading).filter(Reading.device_id == device_id).order_by(Reading.timestamp.desc()).first()
