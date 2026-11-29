from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.alert import Alert
from app.models.user import User
from app.schemas import AlertOut
from app.utils.security import get_current_active_user
from datetime import datetime, timezone

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.get("", response_model=List[AlertOut])
def get_alerts(
    resolved: bool = False,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    return db.query(Alert).filter(
        Alert.user_id == current_user.id,
        Alert.is_resolved == resolved,
    ).order_by(Alert.created_at.desc()).limit(limit).all()


@router.post("/{alert_id}/resolve")
def resolve_alert(alert_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.user_id == current_user.id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.is_resolved = True
    alert.resolved_at = datetime.now(timezone.utc)
    db.commit()
    return {"message": "Alert resolved"}


@router.get("/count")
def get_alert_count(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    unresolved = db.query(Alert).filter(Alert.user_id == current_user.id, Alert.is_resolved == False).count()
    return {"unresolved": unresolved}
