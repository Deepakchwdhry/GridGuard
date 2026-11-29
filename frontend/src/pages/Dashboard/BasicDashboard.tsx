import React, { useEffect, useState, useCallback } from 'react';
import { Zap, Activity, IndianRupee, Wifi, WifiOff, AlertTriangle, RefreshCw, TrendingUp } from 'lucide-react';
import { analyticsApi, alertsApi, recommendationsApi, anomalyApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { MetricCard } from '../../components/cards/MetricCard';
import { AlertCard } from '../../components/cards/AlertCard';
import { ConsumptionChart } from '../../components/charts/ConsumptionChart';
import type { Summary, DailyAnalytic, Alert, Recommendation } from '../../types';

const LiveDot = () => (
  <span className="relative flex h-2 w-2">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
  </span>
);

export const BasicDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [daily, setDaily] = useState<DailyAnalytic[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [anomalySummary, setAnomalySummary] = useState({ today: 0, this_week: 0 });
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchAll = useCallback(async () => {
    try {
      const [s, d, a, r, as_] = await Promise.all([
        analyticsApi.summary(),
        analyticsApi.daily(30),
        alertsApi.list(false),
        recommendationsApi.get(),
        anomalyApi.summary(),
      ]);
      setSummary(s);
      setDaily(d);
      setAlerts(a.slice(0, 5));
      setRecs(r.recommendations?.slice(0, 4) || []);
      setAnomalySummary(as_);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [fetchAll]);

  const trend = (() => {
    if (daily.length < 2) return 0;
    const yesterday = daily[daily.length - 2]?.kwh || 0;
    const today = daily[daily.length - 1]?.kwh || 0;
    if (!yesterday) return 0;
    return ((today - yesterday) / yesterday) * 100;
  })();

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto stagger-children">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-slate-400 text-sm mt-1">Here's your energy overview</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-slate-500 text-xs">
            <LiveDot />
            <span>Live • {lastUpdated.toLocaleTimeString()}</span>
          </div>
          <button onClick={fetchAll}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-all">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <MetricCard
          title="Today's Consumption"
          value={summary?.today_kwh?.toFixed(2) || '0'}
          unit="kWh"
          subtitle="vs yesterday"
          trend={trend}
          icon={<Zap size={20} />}
          color="cyan"
          glow
        />
        <MetricCard
          title="Today's Cost"
          value={`₹${summary?.today_cost?.toFixed(2) || '0'}`}
          unit=""
          subtitle={`@₹${summary?.rate_per_kwh}/kWh`}
          icon={<IndianRupee size={20} />}
          color="green"
        />
        <MetricCard
          title="Current Load"
          value={summary?.current_watts?.toFixed(0) || '0'}
          unit="W"
          subtitle="Instantaneous power"
          icon={<Activity size={20} />}
          color={summary?.current_watts && summary.current_watts > 2000 ? 'red' : 'purple'}
        />
        <MetricCard
          title="Anomalies Today"
          value={anomalySummary.today}
          unit=""
          subtitle={`${anomalySummary.this_week} this week`}
          icon={<AlertTriangle size={20} />}
          color={anomalySummary.today > 0 ? 'red' : 'green'}
        />
      </div>

      {/* Device status bar */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            {summary?.devices_online ? <Wifi size={16} className="text-emerald-400" /> : <WifiOff size={16} className="text-red-400" />}
            <span className="text-sm text-white font-medium">{summary?.devices_online || 0} / {summary?.total_devices || 0} devices online</span>
          </div>
          <div className="text-slate-500 text-sm">
            Rate: <span className="text-white">₹{summary?.rate_per_kwh}/kWh</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${summary?.devices_online ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
          <span className="text-xs text-slate-500">
            {summary?.devices_online ? 'All sensors active' : 'Some devices offline'}
          </span>
        </div>
      </div>

      {/* Chart + Alerts */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-white font-semibold">30-Day Consumption</h2>
              <p className="text-slate-500 text-xs mt-0.5">Daily kWh with average baseline</p>
            </div>
            <span className="text-xs text-slate-500 bg-white/5 rounded-lg px-3 py-1">Last 30 days</span>
          </div>
          <ConsumptionChart data={daily} showCost={false} />
        </div>

        {/* Alerts panel */}
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Active Alerts</h2>
            {alerts.length > 0 && (
              <span className="text-xs bg-red-500/20 text-red-400 rounded-full px-2 py-0.5">{alerts.length}</span>
            )}
          </div>
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center mb-3">
                <TrendingUp size={18} className="text-emerald-400" />
              </div>
              <p className="text-slate-400 text-sm">No active alerts</p>
              <p className="text-slate-600 text-xs mt-1">Your energy usage looks normal</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map(a => (
                <AlertCard key={a.id} alert={a} onResolve={(id) => setAlerts(prev => prev.filter(x => x.id !== id))} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      {recs.length > 0 && (
        <div>
          <h2 className="text-white font-semibold mb-4">AI Recommendations</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recs.map(rec => {
              const priorityColors = {
                high: 'border-red-500/30 bg-red-500/5',
                medium: 'border-amber-500/30 bg-amber-500/5',
                low: 'border-blue-500/30 bg-blue-500/5',
                info: 'border-purple-500/30 bg-purple-500/5',
              };
              return (
                <div key={rec.id} className={`rounded-2xl border p-4 ${priorityColors[rec.priority] || 'border-white/10 bg-white/5'}`}>
                  <h3 className="text-white text-sm font-medium mb-2">{rec.title}</h3>
                  <p className="text-slate-400 text-xs leading-relaxed line-clamp-3">{rec.message}</p>
                  {rec.savings_estimate && (
                    <div className="mt-3 text-xs text-emerald-400 font-medium">
                      Save ~₹{rec.savings_estimate.toFixed(2)}/day
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
