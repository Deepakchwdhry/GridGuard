from app.utils.types import UTCDateTime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Appliance(Base):
    __tablename__ = "appliances"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)  # AC, Refrigerator, Fan, Lights, TV, etc.
    appliance_type = Column(String, default="other")
    rated_watts = Column(Float, nullable=True)   # Manufacturer-rated wattage
    location = Column(String, nullable=True)      # Room/area
    is_active = Column(Boolean, default=True)
    icon = Column(String, default="zap")          # Lucide icon name
    created_at = Column(UTCDateTime(), server_default=func.now())

    # Relationships
    owner = relationship("User", back_populates="appliances")
    sensors = relationship("Sensor", back_populates="appliance")
