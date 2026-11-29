from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.appliance import Appliance
from app.models.user import User
from app.schemas import ApplianceCreate, ApplianceOut
from app.utils.security import get_current_active_user

router = APIRouter(prefix="/api/appliances", tags=["appliances"])


@router.get("", response_model=List[ApplianceOut])
def list_appliances(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    return db.query(Appliance).filter(Appliance.user_id == current_user.id, Appliance.is_active == True).all()


@router.post("", response_model=ApplianceOut)
def create_appliance(payload: ApplianceCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    appliance = Appliance(
        user_id=current_user.id,
        name=payload.name,
        appliance_type=payload.appliance_type,
        rated_watts=payload.rated_watts,
        location=payload.location,
        icon=payload.icon,
    )
    db.add(appliance)
    db.commit()
    db.refresh(appliance)
    return appliance


@router.put("/{appliance_id}", response_model=ApplianceOut)
def update_appliance(appliance_id: int, payload: ApplianceCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    appliance = db.query(Appliance).filter(Appliance.id == appliance_id, Appliance.user_id == current_user.id).first()
    if not appliance:
        raise HTTPException(status_code=404, detail="Appliance not found")
    appliance.name = payload.name
    appliance.rated_watts = payload.rated_watts
    appliance.location = payload.location
    appliance.icon = payload.icon
    db.commit()
    db.refresh(appliance)
    return appliance


@router.delete("/{appliance_id}")
def delete_appliance(appliance_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    appliance = db.query(Appliance).filter(Appliance.id == appliance_id, Appliance.user_id == current_user.id).first()
    if not appliance:
        raise HTTPException(status_code=404, detail="Appliance not found")
    appliance.is_active = False
    db.commit()
    return {"message": "Appliance removed"}
