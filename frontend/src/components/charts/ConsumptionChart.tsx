import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import type { DailyAnalytic } from '../../types';

interface ConsumptionChartProps {
  data: DailyAnalytic[];
  showCost?: boolean;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800/95 border border-white/10 rounded-xl p-3 shadow-xl backdrop-blur-xl">
        <p className="text-slate-400 text-xs mb-2">{label}</p>
        {payload.map((p: any) => (
          <div key={p.dataKey} className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
            <span className="text-slate-300">{p.name}:</span>
            <span className="text-white font-semibold">{p.value?.toFixed(3)} {p.dataKey === 'kwh' ? 'kWh' : '₹'}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const ConsumptionChart: React.FC<ConsumptionChartProps> = ({ data, showCost = false }) => {
  const avg = data.length ? data.reduce((s, d) => s + d.kwh, 0) / data.length : 0;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="kwhGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
            <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="date"
          tick={{ fill: '#94a3b8', fontSize: 11 }}
          tickFormatter={(v) => v.slice(5)}
          axisLine={false}
          tickLine={false}
        />
        <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
        {avg > 0 && (
          <ReferenceLine y={avg} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={1}
            label={{ value: `Avg ${avg.toFixed(2)} kWh`, fill: '#f59e0b', fontSize: 10, position: 'insideTopRight' }} />
        )}
        <Area type="monotone" dataKey="kwh" name="kWh" stroke="#06b6d4" strokeWidth={2}
          fill="url(#kwhGrad)" dot={false} isAnimationActive animationDuration={1200} animationEasing="ease-out" activeDot={{ r: 4, fill: '#06b6d4' }} />
        {showCost && (
          <Area type="monotone" dataKey="cost" name="Cost (₹)" stroke="#10b981" strokeWidth={2}
            fill="url(#costGrad)" dot={false} isAnimationActive animationDuration={1400} animationEasing="ease-out" activeDot={{ r: 4, fill: '#10b981' }} />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
};
