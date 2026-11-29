from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta, timezone
from app.database import get_db
from app.models.device import Device
from app.models.reading import Reading
from app.models.alert import Alert
from app.models.user import User
from app.utils.security import get_current_active_user
from app.config import get_settings
from typing import List

router = APIRouter(prefix="/api/recommendations", tags=["recommendations"])
settings = get_settings()


TIPS = {
    "peak_hours": "⏰ Your peak usage is during 6–10 PM. Consider shifting heavy loads like washing machines to off-peak hours (10 PM–6 AM) to save up to 20% on bills.",
    "ac_optimization": "❄️ Setting your AC to 24°C instead of 20°C can reduce AC power consumption by up to 30%.",
    "standby_power": "🔌 Devices on standby consume 5–15% of your total electricity. Use smart power strips to eliminate phantom loads.",
    "led_upgrade": "💡 Switching to LED lighting from incandescent bulbs can cut lighting energy use by 75%.",
    "refrigerator_tip": "🧊 Keep your refrigerator coils clean and ensure the door seals are tight. A poorly-sealed fridge uses up to 25% more energy.",
    "occupancy_waste": "🚶 Energy is being consumed in areas with no detected occupancy. Consider installing occupancy-based switches.",
    "baseline_exceeded": "📈 Your consumption today is significantly above your 7-day average. Check for appliances left on unnecessarily.",
    "night_savings": "🌙 You have high consumption after midnight. Ensure appliances are switched off when not in use.",
    "forecast_budget": "📊 Based on current usage, your monthly bill is projected to exceed your estimate. Consider reducing AC usage by 2 hours/day.",
    "solar_suggestion": "☀️ Based on your average daily consumption of {kwh:.1f} kWh, a 2kW solar system could offset ~60% of your electricity costs.",
}


@router.get("")
def get_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Generate personalized recommendations based on usage patterns."""
    device_ids = [d.id for d in db.query(Device).filter(Device.user_id == current_user.id, Device.is_active == True).all()]
    recommendations = []

    if not device_ids:
        return {"recommendations": [
            {"id": "get_started", "priority": "info", "title": "Connect Your First Device",
             "message": "Register your GridGuard IoT device to start monitoring your electricity consumption.",
             "category": "setup"}
        ]}

    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    week_ago = today - timedelta(days=7)

    # Get today's consumption
    today_kwh = db.query(func.sum(Reading.kwh)).filter(
        Reading.device_id.in_(device_ids),
        Reading.timestamp >= today,
    ).scalar() or 0.0

    # Get 7-day average
    week_data = db.query(func.sum(Reading.kwh)).filter(
        Reading.device_id.in_(device_ids),
        Reading.timestamp >= week_ago,
        Reading.timestamp < today,
    ).scalar() or 0.0
    week_avg = week_data / 7

    # Check anomaly count
    anomaly_count = db.query(Reading).filter(
        Reading.device_id.in_(device_ids),
        Reading.is_anomaly == True,
        Reading.timestamp >= today,
    ).count()

    # Recommendation: usage above baseline
    if week_avg > 0 and today_kwh > week_avg * 1.25:
        recommendations.append({
            "id": "baseline_exceeded",
            "priority": "high",
            "title": "⚡ Usage Above Normal",
            "message": f"Today's consumption ({today_kwh:.2f} kWh) is {((today_kwh/week_avg - 1)*100):.0f}% above your 7-day average ({week_avg:.2f} kWh). Check if any appliances are left on unnecessarily.",
            "category": "anomaly",
            "savings_estimate": round((today_kwh - week_avg) * settings.electricity_rate_per_kwh, 2),
        })

    # Peak hour analysis
    hour_now = datetime.now(timezone.utc).hour
    if 18 <= hour_now <= 22:
        recommendations.append({
            "id": "peak_hours",
            "priority": "medium",
            "title": "⏰ Peak Hour Alert",
            "message": TIPS["peak_hours"],
            "category": "schedule",
            "savings_estimate": round(today_kwh * 0.2 * settings.electricity_rate_per_kwh, 2),
        })

    # Anomaly recommendations
    if anomaly_count > 0:
        recommendations.append({
            "id": "anomalies_detected",
            "priority": "high",
            "title": f"🚨 {anomaly_count} Anomalous Readings Today",
            "message": "Unusual consumption patterns detected. Review your Alert Center for details.",
            "category": "anomaly",
        })

    # Always add general tips
    recommendations.extend([
        {
            "id": "ac_optimization",
            "priority": "low",
            "title": "❄️ AC Efficiency Tip",
            "message": TIPS["ac_optimization"],
            "category": "efficiency",
            "savings_estimate": None,
        },
        {
            "id": "standby_power",
            "priority": "low",
            "title": "🔌 Eliminate Phantom Loads",
            "message": TIPS["standby_power"],
            "category": "efficiency",
            "savings_estimate": round(today_kwh * 0.1 * settings.electricity_rate_per_kwh, 2) if today_kwh else None,
        },
        {
            "id": "solar_suggestion",
            "priority": "info",
            "title": "☀️ Consider Solar Energy",
            "message": TIPS["solar_suggestion"].format(kwh=week_avg),
            "category": "investment",
        },
    ])

    return {
        "recommendations": recommendations,
        "today_kwh": round(today_kwh, 3),
        "week_avg_kwh": round(week_avg, 3),
        "anomalies_today": anomaly_count,
    }
