from app.utils.types import UTCDateTime
"""
NotificationSettings model - stores per-user notification preferences
"""
from sqlalchemy import Column, Integer, String, Boolean, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class NotificationSettings(Base):
    __tablename__ = "notification_settings"

    id                  = Column(Integer, primary_key=True, index=True)
    user_id             = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)

    # Contact
    phone_number        = Column(String(20), nullable=True)   # +91XXXXXXXXXX
    whatsapp_number     = Column(String(20), nullable=True)   # can differ from phone

    # Channels
    sms_enabled         = Column(Boolean, default=False)
    whatsapp_enabled    = Column(Boolean, default=False)

    # Triggers
    spike_alert_enabled  = Column(Boolean, default=True)   # power spike
    daily_summary_enabled= Column(Boolean, default=False)  # daily report
    anomaly_alert_enabled= Column(Boolean, default=True)   # AI anomaly

    # Thresholds
    spike_threshold_watts = Column(Float, default=3000.0)  # alert if watts > this
    daily_summary_hour    = Column(Integer, default=20)    # 8 PM daily summary

    # Free channels: Telegram message + Telegram voice call (via CallMeBot)
    telegram_chat_id   = Column(String(40), nullable=True)   # numeric chat id of the user/bot chat
    telegram_username  = Column(String(64), nullable=True)   # @username, used for the free voice call

    # Phone call (responsible person) for unoccupied-room wastage
    call_enabled            = Column(Boolean, default=False)
    call_number             = Column(String(20), nullable=True)   # falls back to phone_number

    # Unoccupied room + appliance ON (HLK-LD2410C presence sensor)
    unoccupied_alert_enabled = Column(Boolean, default=True)
    unoccupied_minutes       = Column(Integer, default=10)     # room empty for this long
    unoccupied_min_watts     = Column(Float, default=300.0)    # load above this = appliance ON

    # High-usage day (today vs previous days)
    high_usage_alert_enabled = Column(Boolean, default=True)
    high_usage_factor        = Column(Float, default=1.3)      # 1.3 = 30% above average

    # Provider preference
    preferred_channel   = Column(String(20), default="both")  # auto | sms | whatsapp | both

    # Timestamps
    created_at = Column(UTCDateTime(), server_default=func.now())
    updated_at = Column(UTCDateTime(), onupdate=func.now())

    # Relationship
    user = relationship("User", back_populates="notification_settings")
