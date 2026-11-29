from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta, timezone
from app.database import get_db
from app.models.device import Device
from app.models.reading import Reading
from app.models.user import User
from app.ml.forecaster import get_forecaster
from app.utils.security import get_current_active_user
from typing import List

router = APIRouter(prefix="/api/forecast", tags=["forecast"])


@router.get("")
def get_forecast(
    days: int = 7,
    device_id: int = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get consumption forecast for next N days."""
    # Get device IDs for user
    q = db.query(Device).filter(Device.user_id == current_user.id, Device.is_active == True)
    if device_id:
        q = q.filter(Device.id == device_id)
    devices = q.all()
    if not devices:
        return {"device_id": device_id, "forecast": [], "message": "No devices found"}

    forecaster = get_forecaster()
    primary_device = devices[0]

    # Try to train if not trained yet
    since = datetime.now(timezone.utc) - timedelta(days=60)
    rows = db.query(
        func.date(Reading.timestamp).label("date"),
        func.sum(Reading.kwh).label("kwh"),
    ).filter(
        Reading.device_id == primary_device.id,
        Reading.timestamp >= since,
    ).group_by(func.date(Reading.timestamp)).order_by("date").all()

    daily_data = [{"date": str(r.date), "kwh": r.kwh or 0} for r in rows]

    forecaster.train(primary_device.id, daily_data)
    forecast = forecaster.forecast(primary_device.id, days=min(days, 30))

    # Compute month projection
    total_so_far = sum(d["kwh"] for d in daily_data if d["date"].startswith(str(datetime.now().date())[:7]))
    projected_month = total_so_far + sum(f["predicted_kwh"] for f in forecast[:30])

    return {
        "device_id": primary_device.id,
        "device_name": primary_device.name,
        "forecast": forecast,
        "monthly_projection_kwh": round(projected_month, 2),
        "monthly_projection_cost": round(projected_month * 8.5, 2),
        "data_points_used": len(daily_data),
    }
