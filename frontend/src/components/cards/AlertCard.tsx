import React from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle, X } from 'lucide-react';
import type { Alert } from '../../types';
import { alertsApi } from '../../api';

const SEVERITY_CONFIG = {
  critical: { icon: <AlertCircle size={16} />, bg: 'bg-red-500/10 border-red-500/30', text: 'text-red-400', badge: 'bg-red-500/20 text-red-400' },
  high: { icon: <AlertTriangle size={16} />, bg: 'bg-orange-500/10 border-orange-500/30', text: 'text-orange-400', badge: 'bg-orange-500/20 text-orange-400' },
  medium: { icon: <AlertTriangle size={16} />, bg: 'bg-amber-500/10 border-amber-500/30', text: 'text-amber-400', badge: 'bg-amber-500/20 text-amber-400' },
  low: { icon: <Info size={16} />, bg: 'bg-blue-500/10 border-blue-500/30', text: 'text-blue-400', badge: 'bg-blue-500/20 text-blue-400' },
};

interface AlertCardProps {
  alert: Alert;
  onResolve?: (id: number) => void;
}

export const AlertCard: React.FC<AlertCardProps> = ({ alert, onResolve }) => {
  const cfg = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.low;

  const handleResolve = async () => {
    await alertsApi.resolve(alert.id);
    onResolve?.(alert.id);
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className={`rounded-xl border p-4 ${cfg.bg} flex gap-3 group animate-fade-in-up hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200`}>
      <span className={`${cfg.text} flex-shrink-0 mt-0.5 ${alert.severity === 'critical' && !alert.is_resolved ? 'animate-pulse' : ''}`}>{cfg.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1">
          <span className="text-white text-sm font-medium leading-tight">{alert.title}</span>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.badge}`}>
              {alert.severity}
            </span>
            {!alert.is_resolved && onResolve && (
              <button
                onClick={handleResolve}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
        <p className="text-slate-400 text-xs leading-relaxed">{alert.message}</p>
        <div className="flex items-center gap-3 mt-2">
          <span className="text-slate-600 text-xs">{timeAgo(alert.created_at)}</span>
          {alert.value && (
            <span className="text-slate-500 text-xs">{alert.value.toLocaleString()}W</span>
          )}
        </div>
      </div>
    </div>
  );
};
