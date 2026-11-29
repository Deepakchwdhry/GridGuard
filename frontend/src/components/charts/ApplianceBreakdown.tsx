import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { ApplianceAnalytic } from '../../types';

const COLORS = ['#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6', '#14b8a6'];

interface ApplianceBreakdownProps {
  data: ApplianceAnalytic[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload?.length) {
    const d = payload[0].payload;
    return (
      <div className="bg-slate-800/95 border border-white/10 rounded-xl p-3 shadow-xl">
        <p className="text-white font-medium text-sm mb-1">{d.appliance_name}</p>
        <p className="text-cyan-400 text-sm">{d.kwh.toFixed(3)} kWh</p>
        <p className="text-emerald-400 text-sm">₹{d.cost.toFixed(2)}</p>
      </div>
    );
  }
  return null;
};

export const ApplianceBreakdown: React.FC<ApplianceBreakdownProps> = ({ data }) => {
  if (!data.length) return <div className="flex items-center justify-center h-48 text-slate-500 text-sm">No appliance data</div>;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={3}
          dataKey="kwh"
          nameKey="appliance_name"
          isAnimationActive
          animationBegin={100}
          animationDuration={1100}
          animationEasing="ease-out"
        >
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="transparent" />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          formatter={(value) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
};
