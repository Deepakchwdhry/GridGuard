export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  plan: 'basic' | 'pro' | 'enterprise';
  is_active: boolean;
  organization_id: number | null;
  created_at: string;
}

export interface Token {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Device {
  id: number;
  name: string;
  device_type: string;
  location: string | null;
  api_key: string;
  is_online: boolean;
  last_seen: string | null;
  is_active: boolean;
  created_at: string;
  building_id: number | null;
}

export interface Sensor {
  id: number;
  device_id: number;
  channel: number;
  label: string;
  sensor_type: string;
  appliance_id: number | null;
  is_active: boolean;
}

export interface Reading {
  id: number;
  device_id: number;
  sensor_id: number | null;
  timestamp: string;
  watts: number;
  kwh: number;
  voltage: number;
  current: number;
  power_factor: number;
  is_anomaly: boolean;
  anomaly_score: number | null;
  occupancy: boolean | null;
}

export interface Appliance {
  id: number;
  name: string;
  appliance_type: string;
  rated_watts: number | null;
  location: string | null;
  icon: string;
  is_active: boolean;
}

export interface Alert {
  id: number;
  alert_type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  value: number | null;
  threshold: number | null;
  is_resolved: boolean;
  created_at: string;
  device_id: number | null;
}

export interface Building {
  id: number;
  name: string;
  location: string | null;
  floors: number;
  area_sqft: number | null;
  building_type: string;
  organization_id: number | null;
  is_active: boolean;
}

export interface DailyAnalytic {
  date: string;
  kwh: number;
  cost: number;
  avg_watts: number;
  peak_watts: number;
}

export interface HourlyAnalytic {
  hour: number;
  label: string;
  kwh: number;
  cost: number;
  avg_watts: number;
}

export interface ApplianceAnalytic {
  appliance_id: number;
  appliance_name: string;
  appliance_type: string;
  icon: string;
  kwh: number;
  cost: number;
  rated_watts: number | null;
  sensor_id: number;
}

export interface Summary {
  today_kwh: number;
  today_cost: number;
  current_watts: number;
  devices_online: number;
  total_devices: number;
  rate_per_kwh: number;
}

export interface ForecastDay {
  date: string;
  predicted_kwh: number;
  lower_bound: number;
  upper_bound: number;
  cost_estimate: number;
}

export interface ForecastResponse {
  device_id: number;
  device_name: string;
  forecast: ForecastDay[];
  monthly_projection_kwh: number;
  monthly_projection_cost: number;
  data_points_used: number;
}

export interface Recommendation {
  id: string;
  priority: 'high' | 'medium' | 'low' | 'info';
  title: string;
  message: string;
  category: string;
  savings_estimate?: number | null;
}
