from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta, timezone
from app.database import get_db
from app.models.device import Device
from app.models.reading import Reading
from app.models.alert import Alert
from app.models.user import User
from app.ml.anomaly_detector import get_detector
from app.utils.security import get_current_active_user
from app.config import get_settings

router = APIRouter(prefix="/api/anomaly", tags=["anomaly"])
settings = get_settings()


@router.get("/detect")
def detect_anomalies(
    device_id: int = None,
    hours: int = 48,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Run anomaly detection on recent readings."""
    q = db.query(Device).filter(Device.user_id == current_user.id, Device.is_active == True)
    if device_id:
        q = q.filter(Device.id == device_id)
    devices = q.all()

    detector = get_detector()
    results = []
    since = datetime.now(timezone.utc) - timedelta(hours=hours)

    for device in devices:
        # Get historical for training
        hist_since = datetime.now(timezone.utc) - timedelta(days=30)
        hist_rows = db.query(Reading).filter(
            Reading.device_id == device.id,
            Reading.timestamp >= hist_since,
        ).order_by(Reading.timestamp).all()

        if hist_rows:
            hist_data = [{"kwh": r.kwh, "watts": r.watts, "timestamp": r.timestamp} for r in hist_rows]
            detector.train(device.id, hist_data)

        # Predict on recent
        recent_rows = db.query(Reading).filter(
            Reading.device_id == device.id,
            Reading.timestamp >= since,
        ).order_by(Reading.timestamp).all()

        if not recent_rows:
            continue

        recent_data = [{"kwh": r.kwh, "watts": r.watts, "timestamp": r.timestamp} for r in recent_rows]
        predictions = detector.predict(device.id, recent_data)

        anomalies = []
        for row, pred in zip(recent_rows, predictions):
            if pred["is_anomaly"]:
                anomalies.append({
                    "reading_id": row.id,
                    "timestamp": row.timestamp.isoformat(),
                    "watts": row.watts,
                    "kwh": row.kwh,
                    "anomaly_score": pred["anomaly_score"],
                    "severity": pred["severity"],
                })
                # Update DB
                row.is_anomaly = True
                row.anomaly_score = pred["anomaly_score"]

        db.commit()

        # Create alert for high-severity anomalies
        high_anomalies = [a for a in anomalies if a["severity"] in ("high", "critical")]
        if high_anomalies:
            alert = Alert(
                user_id=current_user.id,
                device_id=device.id,
                alert_type="anomaly",
                severity=high_anomalies[0]["severity"],
                title=f"⚡ Abnormal consumption detected on {device.name}",
                message=f"Detected {len(high_anomalies)} anomalous readings. Peak: {max(a['watts'] for a in high_anomalies):.0f}W",
                value=high_anomalies[0]["watts"],
            )
            db.add(alert)
            db.commit()

        results.append({
            "device_id": device.id,
            "device_name": device.name,
            "readings_analyzed": len(recent_rows),
            "anomalies_found": len(anomalies),
            "anomalies": anomalies[:10],  # Cap response size
        })

    return {"results": results, "total_anomalies": sum(r["anomalies_found"] for r in results)}


@router.get("/summary")
def anomaly_summary(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    from app.models.device import Device
    device_ids = [d.id for d in db.query(Device).filter(Device.user_id == current_user.id).all()]
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0)

    today_anomalies = db.query(Reading).filter(
        Reading.device_id.in_(device_ids),
        Reading.is_anomaly == True,
        Reading.timestamp >= today,
    ).count()

    week_anomalies = db.query(Reading).filter(
        Reading.device_id.in_(device_ids),
        Reading.is_anomaly == True,
        Reading.timestamp >= today - timedelta(days=7),
    ).count()

    return {"today": today_anomalies, "this_week": week_anomalies}
