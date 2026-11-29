from app.utils.types import UTCDateTime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import secrets


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    building_id = Column(Integer, ForeignKey("buildings.id"), nullable=True)
    name = Column(String, nullable=False)
    device_type = Column(String, default="esp32")  # esp32, esp8266, virtual
    location = Column(String, nullable=True)  # floor, room, zone
    api_key = Column(String, unique=True, index=True, nullable=False)
    is_online = Column(Boolean, default=False)
    last_seen = Column(UTCDateTime(), nullable=True)
    firmware_version = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(UTCDateTime(), server_default=func.now())

    # Relationships
    owner = relationship("User", back_populates="devices")
    building = relationship("Building", back_populates="devices")
    sensors = relationship("Sensor", back_populates="device", cascade="all, delete-orphan")
    readings = relationship("Reading", back_populates="device", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="device")

    @staticmethod
    def generate_api_key():
        return f"gg_{secrets.token_hex(16)}"
