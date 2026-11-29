from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.building import Building
from app.models.user import User
from app.schemas import BuildingCreate, BuildingOut
from app.utils.security import get_current_active_user

router = APIRouter(prefix="/api/buildings", tags=["buildings"])


@router.get("", response_model=List[BuildingOut])
def list_buildings(db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    if current_user.organization_id:
        return db.query(Building).filter(Building.organization_id == current_user.organization_id, Building.is_active == True).all()
    return db.query(Building).filter(Building.user_id == current_user.id, Building.is_active == True).all()


@router.post("", response_model=BuildingOut)
def create_building(payload: BuildingCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_active_user)):
    building = Building(
        user_id=current_user.id,
        organization_id=payload.organization_id or current_user.organization_id,
        name=payload.name,
        location=payload.location,
        floors=payload.floors,
        area_sqft=payload.area_sqft,
        building_type=payload.building_type,
    )
    db.add(building)
    db.commit()
    db.refresh(building)
    return building
