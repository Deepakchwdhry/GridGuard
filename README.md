# GridGuard ⚡
## AI-Powered Electricity Wastage Detection & Energy Intelligence Platform

> **Monitor. Analyse. Save.**

GridGuard is a full-stack energy intelligence platform that combines IoT monitoring, AI anomaly detection, and consumption forecasting to help households, offices and enterprises cut electricity bills by up to 30%.

---

## 🚀 Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt

# Seed demo data (Basic, Pro, Enterprise users)
python -m app.utils.seed

# Start server
uvicorn app.main:app --reload --port 8000
```

API docs at: http://localhost:8000/docs

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

App at: http://localhost:5173

### 3. IoT Simulator (optional)

```bash
# Get your device API key from the Devices page
cd iot-simulator
python simulator.py --api-url http://localhost:8000 --api-keys gg_YOUR_KEY_HERE --appliances main --interval 30
```

---

## 🔑 Demo Credentials

| Plan | Email | Password |
|------|-------|----------|
| Basic | basic@gridguard.demo | demo1234 |
| Pro | pro@gridguard.demo | demo1234 |
| Enterprise | enterprise@gridguard.demo | demo1234 |

---

## 📐 Architecture

```
gridguard/
├── backend/           # FastAPI + SQLAlchemy + AI/ML
│   └── app/
│       ├── models/    # SQLAlchemy ORM (9 tables)
│       ├── routers/   # REST API endpoints
│       ├── schemas/   # Pydantic validation
│       ├── ml/        # Isolation Forest + Random Forest
│       └── utils/     # Auth (JWT) + Seed data
├── frontend/          # React 18 + Vite + TypeScript + Tailwind
│   └── src/
│       ├── pages/     # 10 application pages
│       ├── components/# Charts, Cards, Layout
│       ├── api/       # Axios client + all endpoints
│       └── store/     # Zustand auth store
└── iot-simulator/     # ESP32/ESP8266 device simulator
```

## 🤖 AI/ML Modules

| Module | Algorithm | Purpose |
|--------|-----------|---------|
| Anomaly Detector | Isolation Forest | Detect unusual consumption spikes |
| Forecaster | Random Forest Regressor | 7–30 day kWh prediction |
| Fallback | Z-score statistical | When insufficient training data |

## 📡 IoT Device API

POST readings from ESP32/ESP8266 to:
```
POST /api/readings/ingest
X-API-Key: gg_your_device_key
Content-Type: application/json

{
  "watts": 1250.5,
  "kwh": 0.000347,
  "voltage": 231.2,
  "current": 5.41,
  "power_factor": 0.95,
  "frequency": 50.0,
  "occupancy": true
}
```

## 💡 Three Plans

| | Basic | Pro | Enterprise |
|--|-------|-----|------------|
| Devices | 1 | 5 | Unlimited |
| Appliance Monitoring | ❌ | ✅ | ✅ |
| Anomaly Detection | Daily | Hourly | Real-time |
| Forecasting | ❌ | 7-day | 30-day |
| Multi-Building | ❌ | ❌ | ✅ |
| Monthly Fee | Free | ₹200 | Custom |
