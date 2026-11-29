import React from 'react';
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ReferenceLine
} from 'recharts';
import type { ForecastDay } from '../../types';

interface ForecastChartProps {
  data: ForecastDay[];
  historicalAvg?: number;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-slate-800/95 border border-white/10 rounded-xl p-3 shadow-xl">
        <p className="text-slate-400 text-xs mb-2">{label}</p>
        {payload.map((p: any) => (
          <div key={p.dataKey} className="text-sm text-slate-300">
            <span style={{ color: p.color }}>{p.name}: </span>
            <span className="text-white font-semibold">{p.value?.toFixed(3)} kWh</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const ForecastChart: React.FC<ForecastChartProps> = ({ data, historicalAvg }) => {
  const chartData = data.map(d => ({
    date: d.date.slice(5),
    predicted: d.predicted_kwh,
    lower: d.lower_bound,
    upper: d.upper_bound,
    cost: d.cost_estimate,
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
        {historicalAvg && (
          <ReferenceLine y={historicalAvg} stroke="#f59e0b" strokeDasharray="4 4"
            label={{ value: 'Avg', fill: '#f59e0b', fontSize: 10 }} />
        )}
        <Area type="monotone" dataKey="upper" fill="url(#forecastGrad)" stroke="transparent" name="Upper bound" animationDuration={1200} />
        <Area type="monotone" dataKey="lower" fill="#0f172a" stroke="transparent" name="Lower bound" animationDuration={1200} />
        <Line type="monotone" dataKey="predicted" stroke="#8b5cf6" strokeWidth={2.5}
          dot={{ fill: '#8b5cf6', r: 4 }} name="Forecast" animationDuration={1500} animationEasing="ease-out" activeDot={{ r: 6, fill: '#a78bfa' }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
};
