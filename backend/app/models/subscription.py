from app.utils.types import UTCDateTime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    plan = Column(String, nullable=False)  # basic, pro, enterprise
    monthly_fee = Column(Float, default=0.0)
    hardware_cost = Column(Float, default=0.0)
    max_devices = Column(Integer, default=1)
    max_appliances = Column(Integer, default=0)
    features = Column(JSON, nullable=True)  # JSON of enabled features
    start_date = Column(UTCDateTime(), server_default=func.now())
    end_date = Column(UTCDateTime(), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(UTCDateTime(), server_default=func.now())

    # Relationships
    user = relationship("User", back_populates="subscription")
