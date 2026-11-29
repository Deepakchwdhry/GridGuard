from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.subscription import Subscription
from app.schemas import UserCreate, UserLogin, Token, UserOut
from app.utils.security import hash_password, verify_password, create_access_token, get_current_active_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

PLAN_FEATURES = {
    "basic": {
        "max_devices": 1,
        "max_appliances": 0,
        "monthly_fee": 0.0,
        "features": ["daily_analytics", "daily_alerts", "basic_recommendations", "weekly_trends"],
    },
    "pro": {
        "max_devices": 5,
        "max_appliances": 20,
        "monthly_fee": 200.0,
        "features": ["hourly_analytics", "appliance_monitoring", "anomaly_detection", "forecasting",
                     "occupancy_correlation", "advanced_recommendations", "detailed_reports"],
    },
    "enterprise": {
        "max_devices": 1000,
        "max_appliances": 500,
        "monthly_fee": 0.0,  # Custom
        "features": ["multi_building", "role_based_access", "real_time_anomaly", "30day_forecast",
                     "comparison_analytics", "custom_reports", "api_access"],
    },
}


@router.post("/register", response_model=Token)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    plan = payload.plan if payload.plan in PLAN_FEATURES else "basic"
    plan_config = PLAN_FEATURES[plan]

    user = User(
        email=payload.email,
        name=payload.name,
        hashed_password=hash_password(payload.password),
        plan=plan,
        role="owner",
    )
    db.add(user)
    db.flush()

    sub = Subscription(
        user_id=user.id,
        plan=plan,
        monthly_fee=plan_config["monthly_fee"],
        max_devices=plan_config["max_devices"],
        max_appliances=plan_config["max_appliances"],
        features=plan_config["features"],
    )
    db.add(sub)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id)})
    return Token(access_token=token, token_type="bearer", user=UserOut.model_validate(user))


@router.post("/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": str(user.id)})
    return Token(access_token=token, token_type="bearer", user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_active_user)):
    return current_user
