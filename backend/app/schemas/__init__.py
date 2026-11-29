from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    plan: str = "basic"  # basic, pro, enterprise


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    name: str
    role: str
    plan: str
    is_active: bool
    organization_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


class DeviceCreate(BaseModel):
    name: str
    device_type: str = "esp32"
    location: Optional[str] = None
    building_id: Optional[int] = None


class DeviceOut(BaseModel):
    id: int
    name: str
    device_type: str
    location: Optional[str]
    api_key: str
    is_online: bool
    last_seen: Optional[datetime]
    is_active: bool
    created_at: datetime
    building_id: Optional[int]

    class Config:
        from_attributes = True


class SensorCreate(BaseModel):
    device_id: int
    channel: int = 1
    label: str
    sensor_type: str = "current"
    appliance_id: Optional[int] = None


class SensorOut(BaseModel):
    id: int
    device_id: int
    channel: int
    label: str
    sensor_type: str
    appliance_id: Optional[int]
    is_active: bool

    class Config:
        from_attributes = True


class ReadingCreate(BaseModel):
    sensor_id: Optional[int] = None
    watts: float = 0.0
    kwh: float = 0.0
    voltage: float = 230.0
    current: float = 0.0
    power_factor: float = 1.0
    frequency: float = 50.0
    occupancy: Optional[bool] = None
    occupancy_count: Optional[int] = None


class ReadingOut(BaseModel):
    id: int
    device_id: int
    sensor_id: Optional[int]
    timestamp: datetime
    watts: float
    kwh: float
    voltage: float
    current: float
    power_factor: float
    is_anomaly: bool
    anomaly_score: Optional[float]
    occupancy: Optional[bool]

    class Config:
        from_attributes = True


class ApplianceCreate(BaseModel):
    name: str
    appliance_type: str = "other"
    rated_watts: Optional[float] = None
    location: Optional[str] = None
    icon: str = "zap"


class ApplianceOut(BaseModel):
    id: int
    name: str
    appliance_type: str
    rated_watts: Optional[float]
    location: Optional[str]
    icon: str
    is_active: bool

    class Config:
        from_attributes = True


class AlertOut(BaseModel):
    id: int
    alert_type: str
    severity: str
    title: str
    message: str
    value: Optional[float]
    threshold: Optional[float]
    is_resolved: bool
    created_at: datetime
    device_id: Optional[int]

    class Config:
        from_attributes = True


class BuildingCreate(BaseModel):
    name: str
    location: Optional[str] = None
    floors: int = 1
    area_sqft: Optional[float] = None
    building_type: str = "office"
    organization_id: Optional[int] = None


class BuildingOut(BaseModel):
    id: int
    name: str
    location: Optional[str]
    floors: int
    area_sqft: Optional[float]
    building_type: str
    organization_id: Optional[int]
    is_active: bool

    class Config:
        from_attributes = True


class OrganizationCreate(BaseModel):
    name: str
    org_type: str = "enterprise"
    max_buildings: int = 100
    max_devices: int = 1000
    monthly_fee: float = 0.0


class OrganizationOut(BaseModel):
    id: int
    name: str
    org_type: str
    max_buildings: int
    max_devices: int
    monthly_fee: float
    is_active: bool

    class Config:
        from_attributes = True
