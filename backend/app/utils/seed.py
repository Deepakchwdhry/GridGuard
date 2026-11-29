"""
Demo data seeder for GridGuard.
Creates three demo users (Basic, Pro, Enterprise) with realistic historical data.
Run with: python -m app.utils.seed
"""
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from datetime import datetime, timedelta, timezone
import random
import math
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine, Base
from app.models import *
from app.utils.security import hash_password


def generate_realistic_kwh(hour: int, appliance_type: str = "main", day_of_week: int = 0, with_anomaly: bool = False) -> tuple[float, float]:
    """Generate realistic wattage and kWh for a given hour and appliance type."""
    # Base profiles (watts)
    profiles = {
        "main": {
            "night": (50, 120),   # 0-5h: low
            "morning": (800, 1800),  # 6-9h: high
            "day": (300, 700),    # 10-17h: medium
            "evening": (1000, 2500),  # 18-23h: peak
        },
        "ac": {
            "night": (0, 100),
            "morning": (800, 1500),
            "day": (1500, 2500),
            "evening": (1500, 2500),
        },
        "refrigerator": {  # Constant with cycling
            "night": (80, 120),
            "morning": (80, 120),
            "day": (80, 150),
            "evening": (100, 160),
        },
        "fan": {
            "night": (40, 60),
            "morning": (60, 75),
            "day": (60, 75),
            "evening": (60, 75),
        },
        "lights": {
            "night": (0, 20),
            "morning": (40, 100),
            "day": (20, 60),
            "evening": (80, 150),
        },
        "tv": {
            "night": (0, 20),
            "morning": (50, 100),
            "day": (0, 50),
            "evening": (100, 200),
        },
        "washing_machine": {
            "night": (0, 0),
            "morning": (1500, 2500) if random.random() < 0.3 else (0, 0),
            "day": (0, 100),
            "evening": (0, 100),
        },
    }

    if 0 <= hour <= 5:
        time_key = "night"
    elif 6 <= hour <= 9:
        time_key = "morning"
    elif 10 <= hour <= 17:
        time_key = "day"
    else:
        time_key = "evening"

    profile = profiles.get(appliance_type, profiles["main"])
    lo, hi = profile[time_key]

    # Weekend modifier
    if day_of_week >= 5:
        lo = int(lo * 0.8)
        hi = int(hi * 0.9)

    watts = random.uniform(lo, hi)

    # Add noise
    watts *= random.uniform(0.9, 1.1)

    # Anomaly: spike 2.5-4x
    if with_anomaly:
        watts *= random.uniform(2.5, 4.0)

    watts = max(0, watts)
    kwh = watts / 1000.0 / 60.0  # Assume 1-minute interval → kWh

    return round(watts, 2), round(kwh, 5)


def seed_readings(db: Session, device_id: int, sensor_id: int, days: int = 60,
                  appliance_type: str = "main", anomaly_rate: float = 0.03):
    """Seed historical readings at 15-minute intervals for N days."""
    now = datetime.now(timezone.utc)
    start = now - timedelta(days=days)

    readings = []
    dt = start
    while dt < now:
        hour = dt.hour
        dow = dt.weekday()
        with_anomaly = random.random() < anomaly_rate
        watts, kwh = generate_realistic_kwh(hour, appliance_type, dow, with_anomaly)
        
        # Power factor
        pf = random.uniform(0.85, 0.99)
        current = watts / (230.0 * pf) if watts > 0 else 0
        occupancy = hour >= 7 and hour <= 23 and random.random() > 0.2

        readings.append(Reading(
            device_id=device_id,
            sensor_id=sensor_id,
            timestamp=dt,
            watts=watts,
            kwh=kwh,
            voltage=random.uniform(225, 235),
            current=round(current, 3),
            power_factor=round(pf, 3),
            frequency=50.0,
            occupancy=occupancy,
            is_anomaly=with_anomaly,
            anomaly_score=random.uniform(0.6, 0.95) if with_anomaly else random.uniform(0.0, 0.2),
        ))
        dt += timedelta(minutes=15)

    # Bulk insert in chunks
    chunk_size = 500
    for i in range(0, len(readings), chunk_size):
        db.bulk_save_objects(readings[i:i + chunk_size])
        db.commit()

    return len(readings)


def seed():
    print("🌱 Seeding GridGuard demo data...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # ─── 1. BASIC USER ───────────────────────────────────────────────────────
        if not db.query(User).filter(User.email == "basic@gridguard.demo").first():
            basic_user = User(
                email="basic@gridguard.demo",
                name="Rahul Sharma",
                hashed_password=hash_password("demo1234"),
                plan="basic",
                role="owner",
            )
            db.add(basic_user)
            db.flush()

            sub_basic = Subscription(
                user_id=basic_user.id, plan="basic", monthly_fee=0.0,
                max_devices=1, max_appliances=0,
                features=["daily_analytics", "daily_alerts", "basic_recommendations"],
            )
            db.add(sub_basic)

            dev_basic = Device(
                user_id=basic_user.id, name="Home Main Meter",
                device_type="esp32", location="Main Panel",
                api_key=Device.generate_api_key(), is_online=True,
                last_seen=datetime.now(timezone.utc),
            )
            db.add(dev_basic)
            db.flush()

            sensor_basic = Sensor(device_id=dev_basic.id, channel=1, label="Main Feed", sensor_type="current")
            db.add(sensor_basic)
            db.flush()

            db.add(Alert(
                user_id=basic_user.id, device_id=dev_basic.id,
                alert_type="spike", severity="high",
                title="⚡ High Consumption Detected",
                message="Your electricity consumption spiked to 3.2 kW at 7:30 PM - 45% above your average.",
                value=3200, threshold=2200,
            ))
            db.commit()
            n = seed_readings(db, dev_basic.id, sensor_basic.id, days=60, appliance_type="main")
            print(f"  ✅ Basic user: {n} readings")

        # ─── 2. PRO USER ─────────────────────────────────────────────────────────
        if not db.query(User).filter(User.email == "pro@gridguard.demo").first():
            pro_user = User(
                email="pro@gridguard.demo",
                name="Priya Nair",
                hashed_password=hash_password("demo1234"),
                plan="pro",
                role="owner",
            )
            db.add(pro_user)
            db.flush()

            sub_pro = Subscription(
                user_id=pro_user.id, plan="pro", monthly_fee=200.0,
                max_devices=5, max_appliances=20,
                features=["hourly_analytics", "appliance_monitoring", "anomaly_detection",
                          "forecasting", "occupancy_correlation"],
            )
            db.add(sub_pro)

            dev_pro_main = Device(
                user_id=pro_user.id, name="Home Main Monitor",
                device_type="esp32", location="Main Panel",
                api_key=Device.generate_api_key(), is_online=True,
                last_seen=datetime.now(timezone.utc),
            )
            dev_pro_ac = Device(
                user_id=pro_user.id, name="AC Monitor",
                device_type="esp8266", location="Living Room",
                api_key=Device.generate_api_key(), is_online=True,
                last_seen=datetime.now(timezone.utc),
            )
            db.add_all([dev_pro_main, dev_pro_ac])
            db.flush()

            # Appliances
            appliances_data = [
                ("Air Conditioner", "ac", 1500, "Living Room", "wind"),
                ("Refrigerator", "refrigerator", 150, "Kitchen", "thermometer"),
                ("Ceiling Fan", "fan", 75, "Bedroom", "fan"),
                ("LED Lights", "lights", 40, "All Rooms", "lightbulb"),
                ("Television", "tv", 120, "Living Room", "tv"),
                ("Washing Machine", "washing_machine", 2000, "Utility", "washing-machine"),
            ]

            appliance_objs = []
            for name, atype, watts, loc, icon in appliances_data:
                a = Appliance(user_id=pro_user.id, name=name, appliance_type=atype,
                              rated_watts=watts, location=loc, icon=icon)
                db.add(a)
                appliance_objs.append(a)
            db.flush()

            # Sensors - main
            s_main = Sensor(device_id=dev_pro_main.id, channel=1, label="Main Feed", sensor_type="current")
            db.add(s_main)
            db.flush()

            # Sensors - appliances (channel per appliance)
            for i, app in enumerate(appliance_objs):
                s = Sensor(device_id=dev_pro_main.id, channel=i + 2, label=app.name,
                           sensor_type="current", appliance_id=app.id)
                db.add(s)
            db.flush()

            db.add_all([
                Alert(user_id=pro_user.id, device_id=dev_pro_main.id,
                      alert_type="anomaly", severity="high",
                      title="🚨 AC Anomaly Detected",
                      message="AC consumption (2.8 kW) is 86% above rated wattage. Possible refrigerant issue.",
                      value=2800, threshold=1500),
                Alert(user_id=pro_user.id, device_id=dev_pro_main.id,
                      alert_type="wastage", severity="medium",
                      title="💡 Lights On – No Occupancy",
                      message="Lights detected consuming 120W in an unoccupied room for 3+ hours.",
                      value=120, threshold=0),
            ])
            db.commit()

            n = seed_readings(db, dev_pro_main.id, s_main.id, days=60, appliance_type="main")
            print(f"  ✅ Pro user main: {n} readings")

        # ─── 3. ENTERPRISE USER ──────────────────────────────────────────────────
        if not db.query(User).filter(User.email == "enterprise@gridguard.demo").first():
            org = Organization(name="Sunrise Tech Campus", org_type="office",
                               max_buildings=10, max_devices=200, monthly_fee=15000.0)
            db.add(org)
            db.flush()

            ent_user = User(
                email="enterprise@gridguard.demo",
                name="Dr. Anand Kumar",
                hashed_password=hash_password("demo1234"),
                plan="enterprise", role="admin",
                organization_id=org.id,
            )
            db.add(ent_user)
            db.flush()

            sub_ent = Subscription(
                user_id=ent_user.id, plan="enterprise", monthly_fee=15000.0,
                max_devices=200, max_appliances=500,
                features=["multi_building", "role_based_access", "real_time_anomaly", "30day_forecast"],
            )
            db.add(sub_ent)

            # Buildings
            buildings_data = [
                ("Block A – Administration", "Main Campus", 4, 15000),
                ("Block B – Engineering Labs", "Main Campus", 3, 22000),
                ("Block C – Canteen & Amenities", "Main Campus", 2, 8000),
                ("Server Room & Data Center", "Main Campus", 1, 5000),
            ]

            building_objs = []
            for name, loc, floors, area in buildings_data:
                b = Building(organization_id=org.id, user_id=ent_user.id,
                             name=name, location=loc, floors=floors, area_sqft=area, building_type="office")
                db.add(b)
                building_objs.append(b)
            db.flush()

            # Devices per building
            all_ent_devices = []
            for b in building_objs:
                for floor in range(1, b.floors + 1):
                    dev = Device(
                        user_id=ent_user.id, building_id=b.id,
                        name=f"{b.name} – Floor {floor}",
                        device_type="esp32", location=f"Floor {floor} Panel",
                        api_key=Device.generate_api_key(), is_online=True,
                        last_seen=datetime.now(timezone.utc),
                    )
                    db.add(dev)
                    all_ent_devices.append(dev)
            db.flush()

            # Sensors + readings per device
            total_readings = 0
            for dev in all_ent_devices:
                s = Sensor(device_id=dev.id, channel=1, label="Main Feed", sensor_type="current")
                db.add(s)
                db.flush()
                # Shorter history for enterprise to keep seed fast
                n = seed_readings(db, dev.id, s.id, days=30, appliance_type="main", anomaly_rate=0.02)
                total_readings += n

            db.add(Alert(
                user_id=ent_user.id,
                alert_type="spike", severity="critical",
                title="🏭 Peak Demand Alert – Block B",
                message="Block B Engineering Labs exceeded 45 kW demand threshold. Contact facility manager.",
                value=45000, threshold=40000,
            ))
            db.commit()
            print(f"  ✅ Enterprise user: {total_readings} readings across {len(all_ent_devices)} devices")

        print("\n🎉 Seeding complete!")
        print("\n📋 Demo Login Credentials:")
        print("  Basic:      basic@gridguard.demo  / demo1234")
        print("  Pro:        pro@gridguard.demo     / demo1234")
        print("  Enterprise: enterprise@gridguard.demo / demo1234")

    finally:
        db.close()


if __name__ == "__main__":
    seed()
