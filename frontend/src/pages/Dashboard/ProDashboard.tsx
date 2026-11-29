import React, { useEffect, useState, useCallback } from 'react';
import { Zap, Activity, IndianRupee, Plug, AlertTriangle, RefreshCw, TrendingUp, Thermometer, Wind } from 'lucide-react';
import { analyticsApi, alertsApi, recommendationsApi, anomalyApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { MetricCard } from '../../components/cards/MetricCard';
import { AlertCard } from '../../components/cards/AlertCard';
import { ConsumptionChart } from '../../components/charts/ConsumptionChart';
import { ApplianceBreakdown } from '../../components/charts/ApplianceBreakdown';
import type { Summary, DailyAnalytic, Alert, ApplianceAnalytic, Recommendation } from '../../types';

const ICON_MAP: Record<string, React.ReactNode> = {
  wind: <Wind size={16} />,
  thermometer: <Thermometer size={16} />,
  fan: <Zap size={16} />,
  lightbulb: <Zap size={16} />,
  tv: <Zap size={16} />,
  'washing-machine': <Zap size={16} />,
  zap: <Zap size={16} />,
};

const LiveDot = () => (
  <span className="relative flex h-2 w-2">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
  </span>
);

export const ProDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [daily, setDaily] = useState<DailyAnalytic[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [applianceData, setApplianceData] = useState<ApplianceAnalytic[]>([]);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [anomalySummary, setAnomalySummary] = useState({ today: 0, this_week: 0 });
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [period, setPeriod] = useState(7);

  const fetchAll = useCallback(async () => {
    try {
      const [s, d, a, apps, r, as_] = await Promise.all([
        analyticsApi.summary(),
        analyticsApi.daily(30),
        alertsApi.list(false),
        analyticsApi.appliances(period),
        recommendationsApi.get(),
        anomalyApi.summary(),
      ]);
      setSummary(s);
      setDaily(d);
      setAlerts(a.slice(0, 4));
      setApplianceData(apps);
      setRecs(r.recommendations?.slice(0, 3) || []);
      setAnomalySummary(as_);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Pro dashboard error:', err);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const totalApplianceCost = applianceData.reduce((s, a) => s + a.cost, 0);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto stagger-children">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-white">{user?.name?.split(' ')[0]}'s Energy Dashboard</h1>
            <span className="text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded-full px-2 py-0.5">PRO</span>
          </div>
          <p className="text-slate-400 text-sm">Appliance-level energy intelligence</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-slate-500 text-xs">
            <LiveDot />
            <span>{lastUpdated.toLocaleTimeString()}</span>
          </div>
          <button onClick={fetchAll}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-all">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Key metrics row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <MetricCard title="Current Load" value={summary?.current_watts?.toFixed(0) || '0'} unit="W"
          subtitle="Live power draw" icon={<Activity size={20} />} color="cyan" glow />
        <MetricCard title="Today's kWh" value={summary?.today_kwh?.toFixed(2) || '0'} unit="kWh"
          subtitle="Total consumption" icon={<Zap size={20} />} color="purple" />
        <MetricCard title="Today's Cost" value={`₹${summary?.today_cost?.toFixed(2) || '0'}`} unit=""
          subtitle={`@₹${summary?.rate_per_kwh}/kWh`} icon={<IndianRupee size={20} />} color="green" />
        <MetricCard title="Anomalies" value={anomalySummary.today} unit=""
          subtitle={`${anomalySummary.this_week} this week`} icon={<AlertTriangle size={20} />}
          color={anomalySummary.today > 0 ? 'red' : 'green'} />
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Consumption chart */}
        <div className="lg:col-span-3 bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">30-Day Consumption Trend</h2>
          <ConsumptionChart data={daily} showCost />
        </div>

        {/* Appliance breakdown */}
        <div className="lg:col-span-2 bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Appliance Breakdown</h2>
            <select
              value={period}
              onChange={e => setPeriod(Number(e.target.value))}
              className="text-xs bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-slate-400">
              <option value={1}>Today</option>
              <option value={7}>7 days</option>
              <option value={30}>30 days</option>
            </select>
          </div>
          <ApplianceBreakdown data={applianceData} />
        </div>
      </div>

      {/* Appliance cards */}
      {applianceData.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Appliance Detail ({period}d)</h2>
            <span className="text-sm text-slate-400">Total: <span className="text-white font-medium">₹{totalApplianceCost.toFixed(2)}</span></span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {applianceData.map((app, i) => {
              const COLORS = ['#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899'];
              const pct = totalApplianceCost > 0 ? (app.cost / totalApplianceCost * 100) : 0;
              return (
                <div key={app.appliance_id} className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: COLORS[i % COLORS.length] + '30' }}>
                        <span style={{ color: COLORS[i % COLORS.length] }}>{ICON_MAP[app.icon] || <Plug size={16} />}</span>
                      </div>
                      <div>
                        <div className="text-white text-sm font-medium">{app.appliance_name}</div>
                        {app.rated_watts && <div className="text-slate-500 text-xs">{app.rated_watts}W rated</div>}
                      </div>
                    </div>
                    <span className="text-xs text-slate-500">{pct.toFixed(1)}%</span>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-2xl font-bold" style={{ color: COLORS[i % COLORS.length] }}>{app.kwh.toFixed(2)}</div>
                      <div className="text-slate-500 text-xs">kWh</div>
                    </div>
                    <div className="text-right">
                      <div className="text-emerald-400 font-semibold">₹{app.cost.toFixed(2)}</div>
                      <div className="text-slate-500 text-xs">cost</div>
                    </div>
                  </div>
                  {/* Usage bar */}
                  <div className="mt-3 h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Alerts + Recommendations */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Alerts */}
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Active Alerts</h2>
            {alerts.length > 0 && <span className="text-xs bg-red-500/20 text-red-400 rounded-full px-2 py-0.5">{alerts.length}</span>}
          </div>
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <TrendingUp size={24} className="text-emerald-400 mb-2" />
              <p className="text-slate-400 text-sm">All clear! No anomalies detected.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map(a => <AlertCard key={a.id} alert={a} onResolve={(id) => setAlerts(prev => prev.filter(x => x.id !== id))} />)}
            </div>
          )}
        </div>

        {/* Recommendations */}
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Smart Recommendations</h2>
          <div className="space-y-3">
            {recs.map(rec => (
              <div key={rec.id} className="bg-white/5 border border-white/10 rounded-xl p-4">
                <div className="text-white text-sm font-medium mb-1">{rec.title}</div>
                <div className="text-slate-400 text-xs leading-relaxed">{rec.message}</div>
                {rec.savings_estimate && (
                  <div className="mt-2 text-xs text-emerald-400">Save ~₹{rec.savings_estimate.toFixed(2)}/day</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
