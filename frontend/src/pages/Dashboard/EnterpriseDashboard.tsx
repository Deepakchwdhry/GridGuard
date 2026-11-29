import React, { useEffect, useState, useCallback } from 'react';
import { Building2, Zap, IndianRupee, Activity, AlertTriangle, RefreshCw, Users, TrendingUp } from 'lucide-react';
import { analyticsApi, alertsApi, buildingsApi } from '../../api';
import { useAuthStore } from '../../store/authStore';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { MetricCard } from '../../components/cards/MetricCard';
import { ConsumptionChart } from '../../components/charts/ConsumptionChart';
import { AlertCard } from '../../components/cards/AlertCard';
import type { Summary, Building, Alert, DailyAnalytic } from '../../types';

const LiveDot = () => (
  <span className="relative flex h-2 w-2">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
  </span>
);

export const EnterpriseDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [buildingSummaries, setBuildingSummaries] = useState<Record<number, any>>({});
  const [daily, setDaily] = useState<DailyAnalytic[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchAll = useCallback(async () => {
    try {
      const [s, b, d, a] = await Promise.all([
        analyticsApi.summary(),
        buildingsApi.list(),
        analyticsApi.daily(30),
        alertsApi.list(false),
      ]);
      setSummary(s);
      setBuildings(b);
      setDaily(d);
      setAlerts(a.slice(0, 5));

      // Fetch per-building summaries
      const bSummaries: Record<number, any> = {};
      await Promise.all(b.map(async (bld: Building) => {
        try {
          bSummaries[bld.id] = await analyticsApi.buildingSummary(bld.id);
        } catch { bSummaries[bld.id] = {}; }
      }));
      setBuildingSummaries(bSummaries);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Enterprise dashboard error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 60000); // 1-min refresh for enterprise
    return () => clearInterval(interval);
  }, [fetchAll]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const totalTodayKwh = Object.values(buildingSummaries).reduce((s: number, b: any) => s + (b.today_kwh || 0), 0);
  const totalTodayCost = Object.values(buildingSummaries).reduce((s: number, b: any) => s + (b.today_cost || 0), 0);
  const totalDevices = Object.values(buildingSummaries).reduce((s: number, b: any) => s + (b.device_count || 0), 0);
  const devicesOnline = Object.values(buildingSummaries).reduce((s: number, b: any) => s + (b.devices_online || 0), 0);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto stagger-children">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-white">Enterprise Control Center</h1>
            <span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full px-2 py-0.5">ENTERPRISE</span>
          </div>
          <p className="text-slate-400 text-sm">{buildings.length} buildings · {totalDevices} IoT devices</p>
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

      {/* Org-wide metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <MetricCard title="Org. Today kWh" value={totalTodayKwh.toFixed(1)} unit="kWh"
          subtitle="All buildings" icon={<Zap size={20} />} color="amber" glow />
        <MetricCard title="Org. Today Cost" value={`₹${totalTodayCost.toFixed(0)}`} unit=""
          subtitle="Electricity charges" icon={<IndianRupee size={20} />} color="green" />
        <MetricCard title="Devices Online" value={`${devicesOnline}/${totalDevices}`} unit=""
          subtitle="IoT monitoring units" icon={<Activity size={20} />} color="cyan" />
        <MetricCard title="Active Alerts" value={alerts.length} unit=""
          subtitle="Require attention" icon={<AlertTriangle size={20} />}
          color={alerts.length > 0 ? 'red' : 'green'} />
      </div>

      {/* Buildings grid */}
      <div>
        <h2 className="text-white font-semibold mb-4">Building Overview</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {buildings.map((bld, i) => {
            const bs = buildingSummaries[bld.id] || {};
            const utilization = totalTodayKwh > 0 ? (bs.today_kwh || 0) / totalTodayKwh * 100 : 0;
            const COLORS = ['#06b6d4', '#10b981', '#8b5cf6', '#f59e0b'];
            const color = COLORS[i % COLORS.length];
            return (
              <div key={bld.id} className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: color + '25' }}>
                    <Building2 size={18} style={{ color }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-white text-sm font-medium leading-tight truncate">{bld.name}</div>
                    <div className="text-slate-500 text-xs">{bld.floors} floors</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Today</span>
                    <span className="text-white font-medium">{(bs.today_kwh || 0).toFixed(2)} kWh</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Cost</span>
                    <span className="text-emerald-400 font-medium">₹{(bs.today_cost || 0).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Devices</span>
                    <span className="text-slate-300">{bs.devices_online || 0}/{bs.device_count || 0}</span>
                  </div>
                </div>
                {/* Contribution bar */}
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Share of total</span>
                    <span>{utilization.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${utilization}%`, backgroundColor: color }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trend + Alerts */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">30-Day Organization Consumption</h2>
          <ConsumptionChart data={daily} showCost />
        </div>
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Enterprise Alerts</h2>
            {alerts.length > 0 && <span className="text-xs bg-red-500/20 text-red-400 rounded-full px-2 py-0.5">{alerts.length}</span>}
          </div>
          {alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <TrendingUp size={24} className="text-emerald-400 mb-2" />
              <p className="text-slate-400 text-sm">No critical alerts</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alerts.map(a => <AlertCard key={a.id} alert={a} onResolve={(id) => setAlerts(prev => prev.filter(x => x.id !== id))} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
