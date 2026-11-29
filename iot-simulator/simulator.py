"""
GridGuard IoT Device Simulator
Simulates ESP32/ESP8266 devices posting energy readings to the GridGuard backend.
Supports Basic, Pro, and Enterprise device profiles.

Usage:
    python simulator.py --api-url http://localhost:8000 --profile basic
"""
import requests
import time
import random
import math
import argparse
import logging
from datetime import datetime, timezone

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

APPLIANCE_PROFILES = {
    "main": {"base_watts": 800, "variance": 600, "pattern": "variable"},
    "ac": {"base_watts": 1500, "variance": 300, "pattern": "cyclic", "cycle_minutes": 10},
    "refrigerator": {"base_watts": 100, "variance": 50, "pattern": "cyclic", "cycle_minutes": 20},
    "fan": {"base_watts": 65, "variance": 10, "pattern": "constant"},
    "lights": {"base_watts": 60, "variance": 20, "pattern": "constant"},
    "tv": {"base_watts": 120, "variance": 30, "pattern": "constant"},
    "washing_machine": {"base_watts": 500, "variance": 1500, "pattern": "variable"},
}

DEVICE_PROFILES = {
    "basic": [
        {"api_key_env": "BASIC_API_KEY", "appliance": "main", "sensor_id": None},
    ],
    "pro": [
        {"api_key_env": "PRO_MAIN_API_KEY", "appliance": "main", "sensor_id": None},
        {"api_key_env": "PRO_AC_API_KEY", "appliance": "ac", "sensor_id": None},
    ],
    "enterprise": [
        {"api_key_env": f"ENT_DEVICE_{i}_API_KEY", "appliance": "main", "sensor_id": None}
        for i in range(5)
    ],
}


def get_time_factor(hour: int, appliance: str) -> float:
    """Return usage multiplier based on time of day."""
    if appliance in ("ac",):
        # AC peaks in afternoon/evening
        if 14 <= hour <= 23:
            return random.uniform(0.9, 1.1)
        elif 10 <= hour <= 13:
            return random.uniform(0.6, 0.9)
        else:
            return random.uniform(0.0, 0.1)
    elif appliance == "main":
        if 6 <= hour <= 9 or 18 <= hour <= 23:
            return random.uniform(0.8, 1.2)
        elif 10 <= hour <= 17:
            return random.uniform(0.4, 0.7)
        else:
            return random.uniform(0.1, 0.3)
    else:
        if 7 <= hour <= 23:
            return random.uniform(0.6, 1.0)
        return random.uniform(0.0, 0.2)


def _occupancy(hour: int, mode: str) -> dict:
    """HLK-LD2410C style presence. mode: auto (time-of-day) | empty | occupied."""
    if mode == "empty":
        present = False
    elif mode == "occupied":
        present = True
    else:
        present = 8 <= hour <= 22 and random.random() > 0.15
    return {"occupancy": present, "occupancy_count": random.randint(1, 5) if present else 0}


def generate_reading(appliance: str, inject_anomaly: bool = False, cycle_tick: int = 0,
                     interval: int = 60, occupancy_mode: str = "auto") -> dict:
    """Generate a realistic reading for the given appliance type."""
    profile = APPLIANCE_PROFILES.get(appliance, APPLIANCE_PROFILES["main"])
    hour = datetime.now().hour
    time_factor = get_time_factor(hour, appliance)

    base = profile["base_watts"]
    variance = profile["variance"]

    if profile["pattern"] == "cyclic":
        # Simulate compressor cycling
        cycle_period = profile.get("cycle_minutes", 15) * 60  # in seconds
        phase = (time.time() % cycle_period) / cycle_period
        cycle_factor = 0.9 + 0.2 * math.sin(2 * math.pi * phase)
        watts = base * time_factor * cycle_factor + random.uniform(-variance * 0.1, variance * 0.1)
    elif profile["pattern"] == "constant":
        watts = base * time_factor + random.uniform(-variance * 0.2, variance * 0.2)
    else:
        watts = base * time_factor + random.uniform(-variance, variance) * 0.5

    # Anomaly injection
    if inject_anomaly:
        watts *= random.uniform(2.5, 4.0)
        logger.warning(f"🚨 ANOMALY injected for {appliance}: {watts:.0f}W")

    watts = max(0, watts)
    pf = random.uniform(0.85, 0.99)
    voltage = random.uniform(225, 235)
    current = watts / (voltage * pf) if watts > 0 else 0
    kwh = watts / 1000.0 * interval / 3600.0  # energy used during this reporting interval

    return {
        "watts": round(watts, 2),
        "kwh": round(kwh, 6),
        "voltage": round(voltage, 1),
        "current": round(current, 3),
        "power_factor": round(pf, 3),
        "frequency": 50.0,
        **_occupancy(hour, occupancy_mode),
    }


def post_reading(api_url: str, api_key: str, reading: dict, sensor_id: int = None) -> bool:
    if sensor_id:
        reading["sensor_id"] = sensor_id
    try:
        resp = requests.post(
            f"{api_url}/api/readings/ingest",
            json=reading,
            headers={"X-API-Key": api_key},
            timeout=10,
        )
        if resp.status_code == 200:
            return True
        else:
            logger.error(f"POST failed: {resp.status_code} {resp.text[:200]}")
            return False
    except Exception as e:
        logger.error(f"Connection error: {e}")
        return False


def run_simulator(api_url: str, api_keys: list[str], appliances: list[str],
                  interval: int = 60, anomaly_rate: float = 0.03, occupancy_mode: str = "auto"):
    """Main simulation loop."""
    logger.info(f"🤖 GridGuard IoT Simulator starting")
    logger.info(f"   API URL: {api_url}")
    logger.info(f"   Devices: {len(api_keys)}")
    logger.info(f"   Interval: {interval}s")
    logger.info(f"   Anomaly rate: {anomaly_rate*100:.1f}%")

    tick = 0
    while True:
        for api_key, appliance in zip(api_keys, appliances):
            inject_anomaly = random.random() < anomaly_rate
            reading = generate_reading(appliance, inject_anomaly, tick, interval, occupancy_mode)
            success = post_reading(api_url, api_key, reading)
            status = "✅" if success else "❌"
            logger.info(f"{status} [{appliance}] {reading['watts']:.0f}W → {reading['kwh']*1000:.2f}Wh | PF={reading['power_factor']}")

        tick += 1
        time.sleep(interval)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="GridGuard IoT Simulator")
    parser.add_argument("--api-url", default="http://localhost:8000", help="Backend API URL")
    parser.add_argument("--api-keys", nargs="+", required=True, help="Device API keys (space-separated)")
    parser.add_argument("--appliances", nargs="+", default=["main"], help="Appliance types per key")
    parser.add_argument("--interval", type=int, default=60, help="Posting interval in seconds")
    parser.add_argument("--anomaly-rate", type=float, default=0.03, help="Rate of injected anomalies")
    parser.add_argument("--occupancy", choices=["auto", "empty", "occupied"], default="auto",
                        help="Force presence-sensor value (empty = nobody in room, e.g. to demo the wastage alert)")
    args = parser.parse_args()

    # Pad appliances list to match keys
    appliances = args.appliances
    while len(appliances) < len(args.api_keys):
        appliances.append("main")

    run_simulator(args.api_url, args.api_keys, appliances, args.interval, args.anomaly_rate, args.occupancy)
