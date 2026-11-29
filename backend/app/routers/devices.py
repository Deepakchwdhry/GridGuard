from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.device import Device
from app.models.sensor import Sensor
from app.models.user import User
from app.schemas import DeviceCreate, DeviceOut, SensorCreate, SensorOut
from app.utils.security import get_current_active_user

router = APIRouter(prefix="/api/devices", tags=["devices"])


@router.get("", response_model=List[DeviceOut])
def list_devices(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    return db.query(Device).filter(Device.user_id == current_user.id, Device.is_active == True).all()


@router.post("", response_model=DeviceOut)
def create_device(payload: DeviceCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    device = Device(
        user_id=current_user.id,
        name=payload.name,
        device_type=payload.device_type,
        location=payload.location,
        building_id=payload.building_id,
        api_key=Device.generate_api_key(),
    )
    db.add(device)
    db.commit()
    db.refresh(device)

    # Auto-create a default "Main Feed" sensor
    sensor = Sensor(device_id=device.id, channel=1, label="Main Feed", sensor_type="current")
    db.add(sensor)
    db.commit()

    return device


@router.get("/{device_id}", response_model=DeviceOut)
def get_device(device_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    device = db.query(Device).filter(Device.id == device_id, Device.user_id == current_user.id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return device


@router.delete("/{device_id}")
def delete_device(device_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    device = db.query(Device).filter(Device.id == device_id, Device.user_id == current_user.id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    device.is_active = False
    db.commit()
    return {"message": "Device deactivated"}


@router.get("/{device_id}/sensors", response_model=List[SensorOut])
def list_sensors(device_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    device = db.query(Device).filter(Device.id == device_id, Device.user_id == current_user.id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return db.query(Sensor).filter(Sensor.device_id == device_id, Sensor.is_active == True).all()


@router.post("/{device_id}/sensors", response_model=SensorOut)
def add_sensor(device_id: int, payload: SensorCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    device = db.query(Device).filter(Device.id == device_id, Device.user_id == current_user.id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    sensor = Sensor(device_id=device_id, channel=payload.channel, label=payload.label,
                    sensor_type=payload.sensor_type, appliance_id=payload.appliance_id)
    db.add(sensor)
    db.commit()
    db.refresh(sensor)
    return sensor
