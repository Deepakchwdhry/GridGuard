import React from 'react';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  trend?: number; // percentage change
  icon?: React.ReactNode;
  color?: 'cyan' | 'green' | 'amber' | 'red' | 'purple' | 'blue';
  glow?: boolean;
  index?: number; // stagger position
}

const COLOR_CLASSES = {
  cyan: { bg: 'from-cyan-500/20 to-cyan-500/5', border: 'border-cyan-500/30', icon: 'text-cyan-400', value: 'text-cyan-400' },
  green: { bg: 'from-emerald-500/20 to-emerald-500/5', border: 'border-emerald-500/30', icon: 'text-emerald-400', value: 'text-emerald-400' },
  amber: { bg: 'from-amber-500/20 to-amber-500/5', border: 'border-amber-500/30', icon: 'text-amber-400', value: 'text-amber-400' },
  red: { bg: 'from-red-500/20 to-red-500/5', border: 'border-red-500/30', icon: 'text-red-400', value: 'text-red-400' },
  purple: { bg: 'from-purple-500/20 to-purple-500/5', border: 'border-purple-500/30', icon: 'text-purple-400', value: 'text-purple-400' },
  blue: { bg: 'from-blue-500/20 to-blue-500/5', border: 'border-blue-500/30', icon: 'text-blue-400', value: 'text-blue-400' },
};

const renderValue = (value: string | number) => {
  if (typeof value === 'number') {
    return Number.isFinite(value)
      ? <AnimatedNumber value={value} decimals={Number.isInteger(value) ? 0 : 2} />
      : value;
  }
  // Numeric-looking strings such as "12.34" or "₹120" also count up
  const m = /^([^\d\-.]*)(-?\d+(?:\.(\d+))?)$/.exec(value.trim());
  if (m) return <AnimatedNumber value={parseFloat(m[2])} decimals={m[3]?.length ?? 0} prefix={m[1]} />;
  return value;
};

export const MetricCard: React.FC<MetricCardProps> = ({
  title, value, unit, subtitle, trend, icon, color = 'cyan', glow, index
}) => {
  const colors = COLOR_CLASSES[color];

  return (
    <div className={`relative rounded-2xl bg-gradient-to-br ${colors.bg} border ${colors.border} p-5 backdrop-blur-xl overflow-hidden
      hover-lift hover:scale-[1.02] cursor-default animate-fade-in-up ${glow ? 'glow-cyan' : ''}`}
      style={index !== undefined ? { animationDelay: `${Math.min(index, 8) * 70}ms` } : undefined}>
      {/* Glow effect */}
      {glow && (
        <div className={`absolute inset-0 rounded-2xl opacity-20 blur-xl bg-gradient-to-br ${colors.bg}`} />
      )}

      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <span className="text-slate-400 text-sm font-medium">{title}</span>
          {icon && <span className={`${colors.icon} opacity-80`}>{icon}</span>}
        </div>

        <div className="flex items-end gap-1 mb-1">
          <span className={`text-3xl font-bold ${colors.value} leading-none`}>
            {renderValue(value)}
          </span>
          {unit && <span className="text-slate-400 text-sm mb-0.5">{unit}</span>}
        </div>

        {(subtitle || trend !== undefined) && (
          <div className="flex items-center gap-2 mt-2">
            {trend !== undefined && (
              <span className={`flex items-center gap-0.5 text-xs font-medium
                ${trend > 0 ? 'text-red-400' : trend < 0 ? 'text-emerald-400' : 'text-slate-400'}`}>
                {trend > 0 ? <TrendingUp size={12} /> : trend < 0 ? <TrendingDown size={12} /> : <Minus size={12} />}
                {Math.abs(trend).toFixed(1)}%
              </span>
            )}
            {subtitle && <span className="text-slate-500 text-xs">{subtitle}</span>}
          </div>
        )}
      </div>
    </div>
  );
};
