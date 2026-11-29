from app.utils.types import UTCDateTime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Sensor(Base):
    __tablename__ = "sensors"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False)
    appliance_id = Column(Integer, ForeignKey("appliances.id"), nullable=True)
    channel = Column(Integer, default=1)  # Physical channel on the device
    label = Column(String, nullable=False)  # e.g. "Main Feed", "AC Channel"
    sensor_type = Column(String, default="current")  # current, presence, voltage
    is_active = Column(Boolean, default=True)
    created_at = Column(UTCDateTime(), server_default=func.now())

    # Relationships
    device = relationship("Device", back_populates="sensors")
    appliance = relationship("Appliance", back_populates="sensors")
    readings = relationship("Reading", back_populates="sensor")
