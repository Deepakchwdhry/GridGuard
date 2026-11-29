"""
Anomaly Detector using Isolation Forest.
Trained on per-device rolling 30-day data.
Features: hourly_kwh, hour_of_day, day_of_week, is_weekend, rolling_avg_7d
"""
try:
    import numpy as np
    import pandas as pd
    from sklearn.ensemble import IsolationForest
    ML_AVAILABLE = True
except ImportError:
    ML_AVAILABLE = False
    import logging as _log
    _log.warning("⚠️  scikit-learn/numpy/pandas not installed - using statistical fallback")

from typing import List, Dict, Optional
import logging

logger = logging.getLogger(__name__)


class AnomalyDetector:
    def __init__(self, contamination: float = 0.05):
        self.contamination = contamination
        self._models: Dict[int, IsolationForest] = {}  # device_id -> model

    def _build_features(self, df: 'pd.DataFrame') -> 'np.ndarray':
        """Build feature matrix from readings DataFrame."""
        df = df.copy()
        df['timestamp'] = pd.to_datetime(df['timestamp'])
        df = df.sort_values('timestamp')
        df['hour'] = df['timestamp'].dt.hour
        df['dow'] = df['timestamp'].dt.dayofweek
        df['is_weekend'] = (df['dow'] >= 5).astype(int)
        df['rolling_avg'] = df['kwh'].rolling(window=7, min_periods=1).mean()
        df['rolling_std'] = df['kwh'].rolling(window=7, min_periods=1).std().fillna(0)
        return df[['kwh', 'watts', 'hour', 'dow', 'is_weekend', 'rolling_avg', 'rolling_std']].values

    def train(self, device_id: int, readings: List[Dict]) -> bool:
        """Train isolation forest model on device readings."""
        if not ML_AVAILABLE or len(readings) < 20:
            return False
        try:
            df = pd.DataFrame(readings)
            X = self._build_features(df)
            model = IsolationForest(
                n_estimators=100,
                contamination=self.contamination,
                random_state=42,
                n_jobs=-1,
            )
            model.fit(X)
            self._models[device_id] = model
            logger.info(f"Trained anomaly model for device {device_id} on {len(readings)} readings")
            return True
        except Exception as e:
            logger.error(f"Training failed for device {device_id}: {e}")
            return False

    def predict(self, device_id: int, readings: List[Dict]) -> List[Dict]:
        """Predict anomalies. Returns list of dicts with is_anomaly and anomaly_score."""
        if device_id not in self._models or not readings:
            # No model yet - use simple statistical method
            return self._statistical_fallback(readings)

        try:
            df = pd.DataFrame(readings)
            X = self._build_features(df)
            model = self._models[device_id]
            scores = model.score_samples(X)  # negative = more anomalous
            predictions = model.predict(X)   # -1 = anomaly, 1 = normal

            result = []
            for i, (score, pred) in enumerate(zip(scores, predictions)):
                normalized = max(0.0, min(1.0, 1.0 - (score + 0.5)))
                result.append({
                    "is_anomaly": pred == -1,
                    "anomaly_score": round(float(normalized), 4),
                    "severity": self._get_severity(normalized, pred == -1),
                })
            return result
        except Exception as e:
            logger.error(f"Prediction failed: {e}")
            return self._statistical_fallback(readings)

    def _statistical_fallback(self, readings: List[Dict]) -> List[Dict]:
        """Simple z-score based anomaly detection as fallback."""
        if not readings:
            return []
        kwh_values = [r.get("kwh", 0) for r in readings]
        if len(kwh_values) < 3:
            return [{"is_anomaly": False, "anomaly_score": 0.0, "severity": "low"} for _ in readings]

        mean = sum(kwh_values) / len(kwh_values)
        variance = sum((x - mean) ** 2 for x in kwh_values) / len(kwh_values)
        std = variance ** 0.5 or 1.0
        result = []
        for kwh in kwh_values:
            z = abs((kwh - mean) / std)
            is_anomaly = z > 2.5
            score = min(1.0, z / 4.0)
            result.append({
                "is_anomaly": is_anomaly,
                "anomaly_score": round(float(score), 4),
                "severity": self._get_severity(score, is_anomaly),
            })
        return result

    def _get_severity(self, score: float, is_anomaly: bool) -> str:
        if not is_anomaly:
            return "normal"
        if score > 0.8:
            return "critical"
        if score > 0.6:
            return "high"
        if score > 0.4:
            return "medium"
        return "low"

    def check_single(self, device_id: int, kwh: float, watts: float, hour: int, dow: int) -> Dict:
        """Check a single reading for anomaly."""
        from datetime import datetime
        reading = [{"kwh": kwh, "watts": watts, "timestamp": datetime.now()}]
        results = self._statistical_fallback(reading)
        return results[0] if results else {"is_anomaly": False, "anomaly_score": 0.0, "severity": "normal"}


# Singleton instance
_detector = AnomalyDetector()


def get_detector() -> AnomalyDetector:
    return _detector
