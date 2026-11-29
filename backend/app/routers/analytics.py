from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import Optional, List
from datetime import datetime, timedelta, timezone, date
from app.database import get_db
from app.models.device import Device
from app.models.reading import Reading
from app.models.sensor import Sensor
from app.models.appliance import Appliance
from app.models.user import User
from app.utils.security import get_current_active_user
from app.config import get_settings

router = APIRouter(prefix="/api/analytics", tags=["analytics"])
settings = get_settings()


def get_user_device_ids(user_id: int, db: Session) -> list:
    return [d.id for d in db.query(Device).filter(Device.user_id == user_id, Device.is_active == True).all()]


@router.get("/summary")
def get_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    """Real-time summary: today's kWh, cost, current wattage."""
    device_ids = get_user_device_ids(current_user.id, db)
    if not device_ids:
        return {"today_kwh": 0, "today_cost": 0, "current_watts": 0, "devices_online": 0, "total_devices": 0}

    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

    today_kwh = db.query(func.sum(Reading.kwh)).filter(
        Reading.device_id.in_(device_ids),
        Reading.timestamp >= today_start
    ).scalar() or 0.0

    current_watts = 0.0
    for d_id in device_ids:
        latest = db.query(Reading).filter(Reading.device_id == d_id).order_by(Reading.timestamp.desc()).first()
        if latest:
            current_watts += latest.watts

    devices_online = db.query(Device).filter(
        Device.id.in_(device_ids),
        Device.is_online == True
    ).count()

    return {
        "today_kwh": round(today_kwh, 3),
        "today_cost": round(today_kwh * settings.electricity_rate_per_kwh, 2),
        "current_watts": round(current_watts, 2),
        "devices_online": devices_online,
        "total_devices": len(device_ids),
        "rate_per_kwh": settings.electricity_rate_per_kwh,
    }


@router.get("/daily")
def get_daily_analytics(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Daily kWh and cost for last N days."""
    device_ids = get_user_device_ids(current_user.id, db)
    if not device_ids:
        return []

    since = datetime.now(timezone.utc) - timedelta(days=days)
    rows = db.query(
        func.date(Reading.timestamp).label("day"),
        func.sum(Reading.kwh).label("total_kwh"),
        func.avg(Reading.watts).label("avg_watts"),
        func.max(Reading.watts).label("peak_watts"),
    ).filter(
        Reading.device_id.in_(device_ids),
        Reading.timestamp >= since,
    ).group_by(func.date(Reading.timestamp)).order_by("day").all()

    return [
        {
            "date": str(r.day),
            "kwh": round(r.total_kwh or 0, 3),
            "cost": round((r.total_kwh or 0) * settings.electricity_rate_per_kwh, 2),
            "avg_watts": round(r.avg_watts or 0, 2),
            "peak_watts": round(r.peak_watts or 0, 2),
        }
        for r in rows
    ]


@router.get("/hourly")
def get_hourly_analytics(
    device_id: Optional[int] = None,
    date_str: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Hourly breakdown for a given date (defaults to today)."""
    device_ids = get_user_device_ids(current_user.id, db)
    if device_id:
        device_ids = [device_id] if device_id in device_ids else []
    if not device_ids:
        return []

    if date_str:
        target = datetime.strptime(date_str, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    else:
        target = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

    day_end = target + timedelta(days=1)

    rows = db.query(
        func.strftime("%H", Reading.timestamp).label("hour"),
        func.sum(Reading.kwh).label("kwh"),
        func.avg(Reading.watts).label("avg_watts"),
    ).filter(
        Reading.device_id.in_(device_ids),
        Reading.timestamp >= target,
        Reading.timestamp < day_end,
    ).group_by(func.strftime("%H", Reading.timestamp)).order_by("hour").all()

    return [
        {
            "hour": int(r.hour),
            "label": f"{int(r.hour):02d}:00",
            "kwh": round(r.kwh or 0, 4),
            "cost": round((r.kwh or 0) * settings.electricity_rate_per_kwh, 2),
            "avg_watts": round(r.avg_watts or 0, 2),
        }
        for r in rows
    ]


@router.get("/appliances")
def get_appliance_analytics(
    days: int = 7,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Per-appliance consumption breakdown."""
    device_ids = get_user_device_ids(current_user.id, db)
    if not device_ids:
        return []

    since = datetime.now(timezone.utc) - timedelta(days=days)

    # Get sensors with associated appliances
    sensors = db.query(Sensor).filter(
        Sensor.device_id.in_(device_ids),
        Sensor.appliance_id != None,
        Sensor.is_active == True
    ).all()

    result = []
    for sensor in sensors:
        appliance = db.query(Appliance).filter(Appliance.id == sensor.appliance_id).first()
        if not appliance:
            continue

        kwh = db.query(func.sum(Reading.kwh)).filter(
            Reading.sensor_id == sensor.id,
            Reading.timestamp >= since,
        ).scalar() or 0.0

        result.append({
            "appliance_id": appliance.id,
            "appliance_name": appliance.name,
            "appliance_type": appliance.appliance_type,
            "icon": appliance.icon,
            "kwh": round(kwh, 3),
            "cost": round(kwh * settings.electricity_rate_per_kwh, 2),
            "rated_watts": appliance.rated_watts,
            "sensor_id": sensor.id,
        })

    result.sort(key=lambda x: x["kwh"], reverse=True)
    return result


@router.get("/weekly")
def get_weekly_analytics(
    weeks: int = 8,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Weekly kWh aggregation."""
    device_ids = get_user_device_ids(current_user.id, db)
    if not device_ids:
        return []

    since = datetime.now(timezone.utc) - timedelta(weeks=weeks)

    rows = db.query(
        func.strftime("%Y-%W", Reading.timestamp).label("week"),
        func.sum(Reading.kwh).label("total_kwh"),
    ).filter(
        Reading.device_id.in_(device_ids),
        Reading.timestamp >= since,
    ).group_by(func.strftime("%Y-%W", Reading.timestamp)).order_by("week").all()

    return [
        {
            "week": r.week,
            "kwh": round(r.total_kwh or 0, 3),
            "cost": round((r.total_kwh or 0) * settings.electricity_rate_per_kwh, 2),
        }
        for r in rows
    ]


@router.get("/buildings/{building_id}/summary")
def get_building_summary(
    building_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Building-level energy summary for enterprise plan."""
    devices = db.query(Device).filter(Device.building_id == building_id, Device.is_active == True).all()
    device_ids = [d.id for d in devices]

    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_kwh = db.query(func.sum(Reading.kwh)).filter(
        Reading.device_id.in_(device_ids),
        Reading.timestamp >= today_start,
    ).scalar() or 0.0

    devices_online = sum(1 for d in devices if d.is_online)

    return {
        "building_id": building_id,
        "device_count": len(device_ids),
        "devices_online": devices_online,
        "today_kwh": round(today_kwh, 3),
        "today_cost": round(today_kwh * settings.electricity_rate_per_kwh, 2),
    }
