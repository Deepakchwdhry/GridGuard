import React, { useEffect, useState } from 'react';
import { TrendingUp, CalendarDays, IndianRupee, Zap, AlertTriangle, Info } from 'lucide-react';
import { forecastApi, analyticsApi } from '../../api';
import { ForecastChart } from '../../components/charts/ForecastChart';
import type { ForecastResponse, DailyAnalytic } from '../../types';

export const ForecastPage: React.FC = () => {
  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [daily, setDaily] = useState<DailyAnalytic[]>([]);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);

  const fetchForecast = async () => {
    setLoading(true);
    try {
      const [f, d] = await Promise.all([forecastApi.get(days), analyticsApi.daily(30)]);
      setForecast(f);
      setDaily(d);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchForecast(); }, [days]);

  const historicalAvg = daily.length ? daily.reduce((s, d) => s + d.kwh, 0) / daily.length : 0;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Consumption Forecast</h1>
          <p className="text-slate-400 text-sm mt-1">AI-powered predictions using Random Forest model</p>
        </div>
        <div className="flex gap-2">
          {[7, 14, 30].map(d => (
            <button key={d} onClick={() => setDays(d)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all
                ${days === d ? 'bg-purple-500/30 border border-purple-500/50 text-purple-400' : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white'}`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Summary cards */}
      {forecast && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-purple-500/10 border border-purple-500/30 rounded-2xl p-4">
            <div className="text-slate-400 text-xs mb-2">Next {days} Days (kWh)</div>
            <div className="text-3xl font-bold text-purple-400">
              {forecast.forecast.reduce((s, f) => s + f.predicted_kwh, 0).toFixed(1)}
            </div>
            <div className="text-slate-500 text-xs mt-1">Predicted total</div>
          </div>
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4">
            <div className="text-slate-400 text-xs mb-2">Next {days} Days Cost</div>
            <div className="text-3xl font-bold text-emerald-400">
              ₹{forecast.forecast.reduce((s, f) => s + f.cost_estimate, 0).toFixed(0)}
            </div>
            <div className="text-slate-500 text-xs mt-1">Estimated spend</div>
          </div>
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-2xl p-4">
            <div className="text-slate-400 text-xs mb-2">Monthly Projection</div>
            <div className="text-3xl font-bold text-cyan-400">{forecast.monthly_projection_kwh.toFixed(1)}</div>
            <div className="text-slate-500 text-xs mt-1">kWh this month</div>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4">
            <div className="text-slate-400 text-xs mb-2">Monthly Bill Est.</div>
            <div className="text-3xl font-bold text-amber-400">₹{forecast.monthly_projection_cost.toFixed(0)}</div>
            <div className="text-slate-500 text-xs mt-1">Projected cost</div>
          </div>
        </div>
      )}

      {/* Forecast chart */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-white font-semibold">{days}-Day Forecast</h2>
            <p className="text-slate-500 text-xs mt-0.5">Shaded area shows prediction confidence interval</p>
          </div>
          {forecast && (
            <div className="text-xs text-slate-500">
              Trained on <span className="text-white">{forecast.data_points_used}</span> data points
            </div>
          )}
        </div>
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <ForecastChart data={forecast?.forecast || []} historicalAvg={historicalAvg} />
        )}
      </div>

      {/* Forecast table */}
      {forecast && (
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-white/10">
            <h2 className="text-white font-semibold">Day-by-Day Breakdown</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-white/5">
                  <th className="text-left px-5 py-3">Date</th>
                  <th className="text-right px-5 py-3">Forecast (kWh)</th>
                  <th className="text-right px-5 py-3">Lower</th>
                  <th className="text-right px-5 py-3">Upper</th>
                  <th className="text-right px-5 py-3">Est. Cost</th>
                </tr>
              </thead>
              <tbody>
                {forecast.forecast.map((f, i) => (
                  <tr key={f.date} className={`border-b border-white/5 hover:bg-white/5 transition-colors ${i % 2 === 0 ? 'bg-white/[0.01]' : ''}`}>
                    <td className="px-5 py-3 text-white text-sm font-medium">{new Date(f.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                    <td className="px-5 py-3 text-right text-purple-400 font-semibold">{f.predicted_kwh.toFixed(3)}</td>
                    <td className="px-5 py-3 text-right text-slate-500 text-sm">{f.lower_bound.toFixed(3)}</td>
                    <td className="px-5 py-3 text-right text-slate-500 text-sm">{f.upper_bound.toFixed(3)}</td>
                    <td className="px-5 py-3 text-right text-emerald-400 font-medium">₹{f.cost_estimate.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Info box */}
      <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 flex gap-3">
        <Info size={18} className="text-blue-400 flex-shrink-0 mt-0.5" />
        <p className="text-slate-400 text-sm leading-relaxed">
          Forecast uses a <strong className="text-white">Random Forest Regressor</strong> model trained on your historical daily consumption.
          Features include day-of-week patterns, lag values (1d, 7d, 14d), and rolling averages. Minimum 14 days of data required for model training.
          The shaded confidence interval shows ±1.5 standard deviations across ensemble trees.
        </p>
      </div>
    </div>
  );
};
