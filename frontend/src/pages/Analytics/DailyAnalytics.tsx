import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { analyticsApi } from '../../api';
import { ConsumptionChart } from '../../components/charts/ConsumptionChart';
import type { DailyAnalytic, HourlyAnalytic } from '../../types';
import { Calendar, Clock } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-slate-800/95 border border-white/10 rounded-xl p-3 shadow-xl">
        <p className="text-slate-400 text-xs mb-1">{label}</p>
        {payload.map((p: any) => (
          <div key={p.dataKey} className="text-sm">
            <span style={{ color: p.color }}>{p.name}: </span>
            <span className="text-white font-semibold">{p.value?.toFixed(3)} {p.dataKey === 'kwh' ? 'kWh' : '₹'}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const DailyAnalytics: React.FC = () => {
  const [daily, setDaily] = useState<DailyAnalytic[]>([]);
  const [hourly, setHourly] = useState<HourlyAnalytic[]>([]);
  const [period, setPeriod] = useState(30);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [d, h] = await Promise.all([analyticsApi.daily(period), analyticsApi.hourly(undefined, selectedDate)]);
      setDaily(d);
      setHourly(h);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [period, selectedDate]);

  const totalKwh = daily.reduce((s, d) => s + d.kwh, 0);
  const totalCost = daily.reduce((s, d) => s + d.cost, 0);
  const avgDaily = daily.length ? totalKwh / daily.length : 0;
  const peakDay = daily.reduce((max, d) => d.kwh > max.kwh ? d : max, { kwh: 0, date: '' });

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics</h1>
          <p className="text-slate-400 text-sm mt-1">Detailed consumption analysis and trends</p>
        </div>
        <div className="flex gap-2">
          {[7, 30, 60].map(d => (
            <button key={d} onClick={() => setPeriod(d)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all
                ${period === d ? 'bg-cyan-500/30 border border-cyan-500/50 text-cyan-400' : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white'}`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: `Total (${period}d)`, value: `${totalKwh.toFixed(1)} kWh`, sub: `₹${totalCost.toFixed(0)} cost`, color: 'text-cyan-400' },
          { label: 'Daily Average', value: `${avgDaily.toFixed(2)} kWh`, sub: `₹${(avgDaily * 8.5).toFixed(2)}/day`, color: 'text-purple-400' },
          { label: 'Peak Day', value: peakDay.kwh ? `${peakDay.kwh.toFixed(2)} kWh` : '—', sub: peakDay.date || '', color: 'text-amber-400' },
          { label: 'Monthly Projection', value: `₹${(avgDaily * 30 * 8.5).toFixed(0)}`, sub: `~${(avgDaily * 30).toFixed(0)} kWh`, color: 'text-emerald-400' },
        ].map(s => (
          <div key={s.label} className="bg-white/[0.03] border border-white/10 rounded-2xl p-4">
            <div className="text-slate-400 text-xs mb-2">{s.label}</div>
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-slate-500 text-xs mt-1">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Daily trend chart */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Calendar size={16} className="text-cyan-400" />
          <h2 className="text-white font-semibold">{period}-Day Consumption Trend</h2>
        </div>
        {loading ? <div className="flex items-center justify-center h-48"><div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>
          : <ConsumptionChart data={daily} showCost />}
      </div>

      {/* Hourly breakdown */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-purple-400" />
            <h2 className="text-white font-semibold">Hourly Profile</h2>
          </div>
          <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
            max={new Date().toISOString().slice(0, 10)}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-white text-sm focus:outline-none focus:border-cyan-500/50" />
        </div>
        {hourly.length === 0 ? (
          <div className="text-center py-12 text-slate-500">No hourly data for this date</div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={hourly} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="kwh" name="kWh" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
