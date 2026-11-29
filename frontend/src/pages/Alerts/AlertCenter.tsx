import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, Bell, Filter, RefreshCw } from 'lucide-react';
import { alertsApi, anomalyApi } from '../../api';
import { AlertCard } from '../../components/cards/AlertCard';
import type { Alert } from '../../types';

export const AlertCenter: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [resolved, setResolved] = useState<Alert[]>([]);
  const [anomalySummary, setAnomalySummary] = useState({ today: 0, this_week: 0 });
  const [tab, setTab] = useState<'active' | 'resolved'>('active');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const fetchAll = async () => {
    try {
      const [a, r, as_] = await Promise.all([
        alertsApi.list(false),
        alertsApi.list(true),
        anomalyApi.summary(),
      ]);
      setAlerts(a);
      setResolved(r);
      setAnomalySummary(as_);
    } finally { setLoading(false); }
  };

  const runDetection = async () => {
    setRunning(true);
    try {
      await anomalyApi.detect(48);
      await fetchAll();
    } finally { setRunning(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const resolveAlert = (id: number) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
    fetchAll();
  };

  const resolveAll = async () => {
    await Promise.all(alerts.map(a => alertsApi.resolve(a.id)));
    fetchAll();
  };

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const displayList = tab === 'active' ? alerts : resolved;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Alert Center</h1>
          <p className="text-slate-400 text-sm mt-1">AI-detected anomalies and energy spikes</p>
        </div>
        <div className="flex gap-2">
          <button onClick={runDetection} disabled={running}
            className="flex items-center gap-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-400 px-4 py-2 rounded-xl text-sm font-medium transition-all disabled:opacity-50">
            <RefreshCw size={14} className={running ? 'animate-spin' : ''} />
            {running ? 'Scanning...' : 'Run AI Scan'}
          </button>
          {alerts.length > 0 && (
            <button onClick={resolveAll}
              className="flex items-center gap-2 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-400 px-4 py-2 rounded-xl text-sm font-medium transition-all">
              <CheckCircle size={14} /> Resolve All
            </button>
          )}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Active Alerts', value: alerts.length, color: alerts.length > 0 ? 'text-red-400' : 'text-emerald-400' },
          { label: 'Anomalies Today', value: anomalySummary.today, color: 'text-amber-400' },
          { label: 'This Week', value: anomalySummary.this_week, color: 'text-purple-400' },
        ].map(s => (
          <div key={s.label} className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-center">
            <div className={`text-3xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-slate-500 text-sm mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/5 rounded-xl p-1 w-fit">
        {(['active', 'resolved'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize
              ${tab === t ? 'bg-white/10 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
            {t} {t === 'active' ? `(${alerts.length})` : `(${resolved.length})`}
          </button>
        ))}
      </div>

      {/* Alert list */}
      {displayList.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle size={32} className="text-emerald-400" />
          </div>
          <h3 className="text-white font-semibold mb-2">
            {tab === 'active' ? 'No Active Alerts' : 'No Resolved Alerts'}
          </h3>
          <p className="text-slate-500 text-sm">
            {tab === 'active' ? 'Your energy usage looks normal. Run AI Scan to check for anomalies.' : 'Resolved alerts will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayList.map(a => (
            <AlertCard key={a.id} alert={a} onResolve={tab === 'active' ? resolveAlert : undefined} />
          ))}
        </div>
      )}
    </div>
  );
};
