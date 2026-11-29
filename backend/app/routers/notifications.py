"""
Notifications router – manage user notification preferences & send test messages
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from app.database import get_db
from app.models.notification_settings import NotificationSettings
from app.utils.security import get_current_active_user
from app.services.notification_service import send_notification, build_spike_message, send_telegram

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


# ── Schemas ──────────────────────────────────────────────────
class NotificationSettingsOut(BaseModel):
    phone_number:          Optional[str]
    whatsapp_number:       Optional[str]
    sms_enabled:           bool
    whatsapp_enabled:      bool
    spike_alert_enabled:   bool
    daily_summary_enabled: bool
    anomaly_alert_enabled: bool
    spike_threshold_watts: float
    daily_summary_hour:    int
    preferred_channel:     str
    telegram_chat_id:         Optional[str] = None
    telegram_username:        Optional[str] = None
    call_enabled:             bool = False
    call_number:              Optional[str] = None
    unoccupied_alert_enabled: bool = True
    unoccupied_minutes:       int = 10
    unoccupied_min_watts:     float = 300.0
    high_usage_alert_enabled: bool = True
    high_usage_factor:        float = 1.3

    class Config:
        from_attributes = True


class NotificationSettingsUpdate(BaseModel):
    phone_number:          Optional[str] = None
    whatsapp_number:       Optional[str] = None
    sms_enabled:           Optional[bool] = None
    whatsapp_enabled:      Optional[bool] = None
    spike_alert_enabled:   Optional[bool] = None
    daily_summary_enabled: Optional[bool] = None
    anomaly_alert_enabled: Optional[bool] = None
    spike_threshold_watts: Optional[float] = None
    daily_summary_hour:    Optional[int] = None
    preferred_channel:     Optional[str] = None
    telegram_chat_id:         Optional[str] = None
    telegram_username:        Optional[str] = None
    call_enabled:             Optional[bool] = None
    call_number:              Optional[str] = None
    unoccupied_alert_enabled: Optional[bool] = None
    unoccupied_minutes:       Optional[int] = None
    unoccupied_min_watts:     Optional[float] = None
    high_usage_alert_enabled: Optional[bool] = None
    high_usage_factor:        Optional[float] = None


class TestNotificationRequest(BaseModel):
    channel: str = "auto"   # "sms" | "whatsapp" | "auto"


# ── Helpers ──────────────────────────────────────────────────
def get_or_create_settings(user_id: int, db: Session) -> NotificationSettings:
    ns = db.query(NotificationSettings).filter(
        NotificationSettings.user_id == user_id
    ).first()
    if not ns:
        ns = NotificationSettings(user_id=user_id)
        db.add(ns)
        db.commit()
        db.refresh(ns)
    return ns


# ── Routes ───────────────────────────────────────────────────
@router.get("/settings", response_model=NotificationSettingsOut)
def get_notification_settings(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    return get_or_create_settings(current_user.id, db)


@router.put("/settings", response_model=NotificationSettingsOut)
def update_notification_settings(
    payload: NotificationSettingsUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    ns = get_or_create_settings(current_user.id, db)
    for field, value in payload.model_dump(exclude_none=True).items():
        setattr(ns, field, value)
    db.commit()
    db.refresh(ns)
    return ns


@router.post("/test")
async def send_test_notification(
    payload: TestNotificationRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_active_user),
):
    """Send a test notification to verify credentials are working."""
    ns = get_or_create_settings(current_user.id, db)

    # Telegram (free) – used when explicitly chosen, or by "auto" when no phone is set
    if payload.channel == "telegram" or (
        payload.channel == "auto" and ns.telegram_chat_id and not (ns.phone_number or ns.whatsapp_number)
    ):
        if not ns.telegram_chat_id:
            raise HTTPException(status_code=400, detail="No Telegram chat ID saved. Add it above and press Save first.")
        text = "✅ GridGuard test: Telegram alerts are working! You'll get wastage alerts here."
        ok = await send_telegram(ns.telegram_chat_id, text)
        return {"success": ok, "channel": "telegram", "phone": ns.telegram_chat_id,
                "results": {"telegram": ok}, "message_preview": text}

    # Pick the right phone number for the channel
    if payload.channel == "whatsapp":
        phone = ns.whatsapp_number or ns.phone_number
    else:
        phone = ns.phone_number or ns.whatsapp_number

    if not phone:
        raise HTTPException(
            status_code=400,
            detail="No phone number configured. Update your notification settings first."
        )

    # Build a test spike message
    message = build_spike_message(
        user_name=current_user.name,
        watts=4521.0,
        kwh_today=12.3,
        cost_today=104.55,
        device_name="Main Panel Monitor",
        threshold_watts=ns.spike_threshold_watts,
    )

    results = await send_notification(phone, message, channel=payload.channel)
    success = any(results.values())

    return {
        "success": success,
        "channel": payload.channel,
        "phone": phone,
        "results": results,
        "message_preview": message,
    }
