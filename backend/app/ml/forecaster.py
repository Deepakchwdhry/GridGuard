"""
Consumption Forecaster using Random Forest Regressor.
Forecasts next 7-30 days of daily kWh consumption per device.
Features: day_of_week, month, lag_1d, lag_7d, rolling_avg_7d, rolling_avg_14d
"""
try:
    import numpy as np
    import pandas as pd
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.preprocessing import StandardScaler
    ML_AVAILABLE = True
except ImportError:
    ML_AVAILABLE = False

from typing import List, Dict, Optional
from datetime import datetime, timedelta, timezone
import logging

logger = logging.getLogger(__name__)


class ConsumptionForecaster:
    def __init__(self):
        self._models: Dict[int, RandomForestRegressor] = {}
        self._scalers: Dict[int, StandardScaler] = {}
        self._last_values: Dict[int, List[float]] = {}

    def _prepare_training_data(self, daily_data: List[Dict]):
        """Build training data with lag features from daily kWh list."""
        df = pd.DataFrame(daily_data)
        df['date'] = pd.to_datetime(df['date'])
        df = df.sort_values('date').reset_index(drop=True)
        df['kwh'] = df['kwh'].fillna(0)

        df['dow'] = df['date'].dt.dayofweek
        df['month'] = df['date'].dt.month
        df['is_weekend'] = (df['dow'] >= 5).astype(int)
        df['lag_1d'] = df['kwh'].shift(1).fillna(df['kwh'].mean())
        df['lag_7d'] = df['kwh'].shift(7).fillna(df['kwh'].mean())
        df['lag_14d'] = df['kwh'].shift(14).fillna(df['kwh'].mean())
        df['rolling_7d'] = df['kwh'].rolling(7, min_periods=1).mean()
        df['rolling_14d'] = df['kwh'].rolling(14, min_periods=1).mean()
        df['rolling_std_7d'] = df['kwh'].rolling(7, min_periods=1).std().fillna(0)

        features = ['dow', 'month', 'is_weekend', 'lag_1d', 'lag_7d', 'lag_14d',
                    'rolling_7d', 'rolling_14d', 'rolling_std_7d']
        df = df.dropna()
        return df[features].values, df['kwh'].values, df

    def train(self, device_id: int, daily_data: List[Dict]) -> bool:
        """Train on historical daily kWh data."""
        if len(daily_data) < 14:
            logger.info(f"Not enough data for device {device_id}: {len(daily_data)} days")
            return False

        try:
            X, y, df = self._prepare_training_data(daily_data)
            scaler = StandardScaler()
            X_scaled = scaler.fit_transform(X)

            model = RandomForestRegressor(
                n_estimators=200,
                max_depth=8,
                min_samples_leaf=2,
                random_state=42,
                n_jobs=-1,
            )
            model.fit(X_scaled, y)

            self._models[device_id] = model
            self._scalers[device_id] = scaler
            self._last_values[device_id] = list(df['kwh'].values[-14:])
            logger.info(f"Trained forecast model for device {device_id}")
            return True
        except Exception as e:
            logger.error(f"Forecast training failed for device {device_id}: {e}")
            return False

    def forecast(self, device_id: int, days: int = 7) -> List[Dict]:
        """Generate N-day forecast. Returns list with date, predicted_kwh, lower_bound, upper_bound."""
        if device_id not in self._models:
            return self._simple_forecast(device_id, days)

        try:
            model = self._models[device_id]
            scaler = self._scalers[device_id]
            history = list(self._last_values[device_id])

            forecasts = []
            base_date = datetime.now(timezone.utc).date()

            for i in range(days):
                forecast_date = base_date + timedelta(days=i + 1)
                dow = forecast_date.weekday()
                month = forecast_date.month
                is_weekend = int(dow >= 5)
                lag_1d = history[-1] if history else 0
                lag_7d = history[-7] if len(history) >= 7 else np.mean(history)
                lag_14d = history[-14] if len(history) >= 14 else np.mean(history)
                rolling_7d = np.mean(history[-7:]) if len(history) >= 7 else np.mean(history)
                rolling_14d = np.mean(history[-14:]) if len(history) >= 14 else np.mean(history)
                rolling_std = np.std(history[-7:]) if len(history) >= 7 else np.std(history) or 0.5

                X = np.array([[dow, month, is_weekend, lag_1d, lag_7d, lag_14d,
                               rolling_7d, rolling_14d, rolling_std]])
                X_scaled = scaler.transform(X)

                # Get prediction and tree predictions for confidence interval
                prediction = float(model.predict(X_scaled)[0])
                tree_preds = np.array([tree.predict(X_scaled)[0] for tree in model.estimators_])
                std = tree_preds.std()

                lower = max(0, prediction - 1.5 * std)
                upper = prediction + 1.5 * std

                forecasts.append({
                    "date": str(forecast_date),
                    "predicted_kwh": round(max(0, prediction), 3),
                    "lower_bound": round(lower, 3),
                    "upper_bound": round(upper, 3),
                    "cost_estimate": round(max(0, prediction) * 8.5, 2),
                })

                history.append(prediction)

            return forecasts
        except Exception as e:
            logger.error(f"Forecast failed: {e}")
            return self._simple_forecast(device_id, days)

    def _simple_forecast(self, device_id: int, days: int = 7) -> List[Dict]:
        """Simple moving average forecast as fallback."""
        history = self._last_values.get(device_id, [3.5])
        mean = np.mean(history) if history else 3.5
        std = np.std(history) if len(history) > 1 else mean * 0.15

        base_date = datetime.now(timezone.utc).date()
        forecasts = []
        for i in range(days):
            fd = base_date + timedelta(days=i + 1)
            # Add slight day-of-week variation
            dow_factor = 0.85 if fd.weekday() >= 5 else 1.0
            pred = mean * dow_factor
            forecasts.append({
                "date": str(fd),
                "predicted_kwh": round(max(0, pred), 3),
                "lower_bound": round(max(0, pred - std), 3),
                "upper_bound": round(pred + std, 3),
                "cost_estimate": round(max(0, pred) * 8.5, 2),
            })
        return forecasts


# Singleton
_forecaster = ConsumptionForecaster()


def get_forecaster() -> ConsumptionForecaster:
    return _forecaster
