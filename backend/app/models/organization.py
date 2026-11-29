from app.utils.types import UTCDateTime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Organization(Base):
    __tablename__ = "organizations"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    org_type = Column(String, default="enterprise")  # college, hospital, office, hotel, etc.
    plan_config = Column(JSON, nullable=True)  # Custom enterprise plan configuration
    max_buildings = Column(Integer, default=100)
    max_devices = Column(Integer, default=1000)
    monthly_fee = Column(Float, default=0.0)
    is_active = Column(Boolean, default=True)
    created_at = Column(UTCDateTime(), server_default=func.now())

    # Relationships
    users = relationship("User", back_populates="organization")
    buildings = relationship("Building", back_populates="organization")
