from app.utils.types import UTCDateTime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Building(Base):
    __tablename__ = "buildings"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    name = Column(String, nullable=False)
    location = Column(String, nullable=True)
    floors = Column(Integer, default=1)
    area_sqft = Column(Float, nullable=True)
    building_type = Column(String, default="office")  # office, residential, industrial, etc.
    is_active = Column(Boolean, default=True)
    created_at = Column(UTCDateTime(), server_default=func.now())

    # Relationships
    organization = relationship("Organization", back_populates="buildings")
    devices = relationship("Device", back_populates="building")
