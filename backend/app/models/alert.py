from app.utils.types import UTCDateTime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=True)
    sensor_id = Column(Integer, ForeignKey("sensors.id"), nullable=True)
    alert_type = Column(String, nullable=False)  # anomaly, spike, offline, budget_exceeded, wastage
    severity = Column(String, default="medium")  # low, medium, high, critical
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    value = Column(Float, nullable=True)      # The metric value that triggered the alert
    threshold = Column(Float, nullable=True)  # The threshold that was exceeded
    is_resolved = Column(Boolean, default=False)
    resolved_at = Column(UTCDateTime(), nullable=True)
    created_at = Column(UTCDateTime(), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="alerts")
    device = relationship("Device", back_populates="alerts")
