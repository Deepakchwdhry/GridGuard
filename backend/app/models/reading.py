from app.utils.types import UTCDateTime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class Reading(Base):
    __tablename__ = "readings"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False)
    sensor_id = Column(Integer, ForeignKey("sensors.id"), nullable=True)
    timestamp = Column(UTCDateTime(), server_default=func.now(), index=True)
    
    # Electrical measurements
    watts = Column(Float, default=0.0)        # Instantaneous power in Watts
    kwh = Column(Float, default=0.0)          # Energy in kWh for this interval
    voltage = Column(Float, default=230.0)    # Voltage in Volts
    current = Column(Float, default=0.0)      # Current in Amperes
    power_factor = Column(Float, default=1.0) # Power factor (0-1)
    frequency = Column(Float, default=50.0)   # Frequency in Hz
    
    # Occupancy (from HLK-LD2410 sensor)
    occupancy = Column(Boolean, nullable=True)  # True = occupied
    occupancy_count = Column(Integer, nullable=True)  # Estimated people count
    
    # Anomaly flags (set by AI/ML pipeline)
    is_demo = Column(Boolean, default=False)   # injected by the demo trigger (removable)
    is_anomaly = Column(Boolean, default=False)
    anomaly_score = Column(Float, nullable=True)

    # Relationships
    device = relationship("Device", back_populates="readings")
    sensor = relationship("Sensor", back_populates="readings")
