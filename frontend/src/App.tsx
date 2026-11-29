import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { Layout } from './components/layout/Layout';
import { LandingPage } from './pages/Landing/LandingPage';
import { Login } from './pages/Auth/Login';
import { Register } from './pages/Auth/Register';
import { Dashboard } from './pages/Dashboard/index';
import { DeviceList } from './pages/Devices/DeviceList';
import { ApplianceManager } from './pages/Appliances/ApplianceManager';
import { DailyAnalytics } from './pages/Analytics/DailyAnalytics';
import { AlertCenter } from './pages/Alerts/AlertCenter';
import { ForecastPage } from './pages/Forecast/ForecastPage';
import { RecommendationsPage } from './pages/Settings/RecommendationsPage';
import { Settings } from './pages/Settings/Settings';
import { BuildingsPage } from './pages/Buildings/BuildingsPage';
import { LivePage } from './pages/Live/LivePage';
import { NotificationSettings } from './pages/Settings/NotificationSettings';
import { SimulationPage } from './pages/Simulation/SimulationPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
};

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

        {/* Protected */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/live" element={<ProtectedRoute><LivePage /></ProtectedRoute>} />
        <Route path="/simulation" element={<ProtectedRoute><SimulationPage /></ProtectedRoute>} />
        <Route path="/devices"element={<ProtectedRoute><DeviceList /></ProtectedRoute>} />
        <Route path="/appliances" element={<ProtectedRoute><ApplianceManager /></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><DailyAnalytics /></ProtectedRoute>} />
        <Route path="/alerts" element={<ProtectedRoute><AlertCenter /></ProtectedRoute>} />
        <Route path="/forecast" element={<ProtectedRoute><ForecastPage /></ProtectedRoute>} />
        <Route path="/recommendations" element={<ProtectedRoute><RecommendationsPage /></ProtectedRoute>} />
        <Route path="/buildings" element={<ProtectedRoute><BuildingsPage /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><NotificationSettings /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
