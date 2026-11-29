import React, { useEffect, useState } from 'react';
import { Plus, Building2 } from 'lucide-react';
import { buildingsApi, analyticsApi } from '../../api';
import type { Building } from '../../types';

export const BuildingsPage: React.FC = () => {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [summaries, setSummaries] = useState<Record<number, any>>({});
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', location: '', floors: '1', building_type: 'office' });

  const fetchAll = async () => {
    try {
      const b = await buildingsApi.list();
      setBuildings(b);
      const s: Record<number, any> = {};
      await Promise.all(b.map(async (bld: Building) => {
        try { s[bld.id] = await analyticsApi.buildingSummary(bld.id); } catch { s[bld.id] = {}; }
      }));
      setSummaries(s);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const addBuilding = async (e: React.FormEvent) => {
    e.preventDefault();
    await buildingsApi.create({ ...form, floors: Number(form.floors) });
    setShowAdd(false);
    setForm({ name: '', location: '', floors: '1', building_type: 'office' });
    fetchAll();
  };

  const COLORS = ['#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899'];

  if (loading) return <div className="p-6 flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Buildings</h1>
          <p className="text-slate-400 text-sm mt-1">Manage your enterprise buildings and locations</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-400 px-4 py-2 rounded-xl text-sm font-medium transition-all">
          <Plus size={16} /> Add Building
        </button>
      </div>

      {showAdd && (
        <form onSubmit={addBuilding} className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 space-y-4">
          <h2 className="text-white font-semibold">Add Building</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {[
              { key: 'name', label: 'Building Name', placeholder: 'e.g. Block A – Admin' },
              { key: 'location', label: 'Location', placeholder: 'e.g. Main Campus' },
            ].map(f => (
              <div key={f.key}>
                <label className="text-slate-400 text-xs mb-1 block">{f.label}</label>
                <input required={f.key === 'name'} placeholder={f.placeholder}
                  value={(form as any)[f.key]} onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500/50" />
              </div>
            ))}
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Floors</label>
              <input type="number" min="1" max="100" value={form.floors}
                onChange={e => setForm(f => ({ ...f, floors: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-amber-500/50" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Type</label>
              <select value={form.building_type} onChange={e => setForm(f => ({ ...f, building_type: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                {['office', 'residential', 'industrial', 'hospital', 'hotel', 'college'].map(t => (
                  <option key={t} value={t} className="bg-slate-800">{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="bg-amber-500 hover:bg-amber-400 text-black font-semibold px-5 py-2 rounded-xl text-sm transition-all">Add Building</button>
            <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white px-4 py-2 text-sm">Cancel</button>
          </div>
        </form>
      )}

      {buildings.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-12 text-center">
          <Building2 size={48} className="text-slate-700 mx-auto mb-4" />
          <h3 className="text-white font-medium mb-2">No buildings yet</h3>
          <p className="text-slate-500 text-sm">Add your first building to start enterprise monitoring.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {buildings.map((bld, i) => {
            const s = summaries[bld.id] || {};
            const color = COLORS[i % COLORS.length];
            return (
              <div key={bld.id} className="bg-white/[0.03] border border-white/10 hover:border-white/20 rounded-2xl p-5 transition-all">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: color + '25' }}>
                    <Building2 size={18} style={{ color }} />
                  </div>
                  <div>
                    <div className="text-white font-medium leading-tight">{bld.name}</div>
                    <div className="text-slate-500 text-xs mt-0.5">{bld.location} · {bld.floors} floors · {bld.building_type}</div>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Today's kWh</span>
                    <span className="text-white font-medium">{(s.today_kwh || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Today's Cost</span>
                    <span className="text-emerald-400 font-medium">₹{(s.today_cost || 0).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Devices</span>
                    <span className="text-slate-300">{s.devices_online || 0}/{s.device_count || 0} online</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
