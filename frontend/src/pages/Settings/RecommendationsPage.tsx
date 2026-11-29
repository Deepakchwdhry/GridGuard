import React, { useEffect, useState } from 'react';
import { recommendationsApi } from '../../api';
import type { Recommendation } from '../../types';
import { Lightbulb, TrendingDown, AlertTriangle, Info, Zap } from 'lucide-react';

const PRIORITY_CONFIG = {
  high: { icon: <AlertTriangle size={18} />, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30', badge: 'bg-red-500/20 text-red-400' },
  medium: { icon: <Zap size={18} />, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', badge: 'bg-amber-500/20 text-amber-400' },
  low: { icon: <Lightbulb size={18} />, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/30', badge: 'bg-blue-500/20 text-blue-400' },
  info: { icon: <Info size={18} />, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/30', badge: 'bg-purple-500/20 text-purple-400' },
};

export const RecommendationsPage: React.FC = () => {
  const [data, setData] = useState<{ recommendations: Recommendation[]; today_kwh: number; week_avg_kwh: number; anomalies_today: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    recommendationsApi.get().then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>;

  const totalSavings = data?.recommendations.reduce((s, r) => s + (r.savings_estimate || 0), 0) || 0;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Recommendations</h1>
        <p className="text-slate-400 text-sm mt-1">Personalized energy-saving insights powered by AI</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-cyan-400">{data?.recommendations.length || 0}</div>
          <div className="text-slate-500 text-sm mt-1">Recommendations</div>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-emerald-400">₹{totalSavings.toFixed(0)}</div>
          <div className="text-slate-500 text-sm mt-1">Est. Daily Savings</div>
        </div>
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-center">
          <div className="text-2xl font-bold text-amber-400">{data?.anomalies_today || 0}</div>
          <div className="text-slate-500 text-sm mt-1">Anomalies Today</div>
        </div>
      </div>

      {/* Recommendations list */}
      <div className="space-y-4">
        {(data?.recommendations || []).map((rec) => {
          const cfg = PRIORITY_CONFIG[rec.priority] || PRIORITY_CONFIG.info;
          return (
            <div key={rec.id} className={`rounded-2xl border p-5 ${cfg.bg}`}>
              <div className="flex items-start gap-4">
                <div className={`${cfg.color} flex-shrink-0 mt-0.5`}>{cfg.icon}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <h3 className="text-white font-semibold text-sm">{rec.title}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.badge}`}>{rec.priority}</span>
                    <span className="text-xs text-slate-600 capitalize bg-white/5 px-2 py-0.5 rounded-full">{rec.category}</span>
                  </div>
                  <p className="text-slate-300 text-sm leading-relaxed">{rec.message}</p>
                  {rec.savings_estimate && rec.savings_estimate > 0 && (
                    <div className="mt-3 inline-flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/30 rounded-lg px-3 py-1.5">
                      <TrendingDown size={14} className="text-emerald-400" />
                      <span className="text-emerald-400 text-xs font-medium">Save ~₹{rec.savings_estimate.toFixed(2)} per day</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
