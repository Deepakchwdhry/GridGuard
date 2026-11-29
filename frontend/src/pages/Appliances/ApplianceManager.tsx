import React, { useEffect, useState } from 'react';
import { Plus, Plug, Trash2, Edit2, Zap, Wind, Thermometer, Tv, Lightbulb, WashingMachine, Fan, X, Check } from 'lucide-react';
import { appliancesApi } from '../../api';
import type { Appliance } from '../../types';

const APPLIANCE_TYPES = [
  { type: 'ac', label: 'Air Conditioner', icon: 'wind', watts: 1500 },
  { type: 'refrigerator', label: 'Refrigerator', icon: 'thermometer', watts: 150 },
  { type: 'fan', label: 'Ceiling Fan', icon: 'fan', watts: 75 },
  { type: 'lights', label: 'Lights', icon: 'lightbulb', watts: 40 },
  { type: 'tv', label: 'Television', icon: 'tv', watts: 120 },
  { type: 'washing_machine', label: 'Washing Machine', icon: 'zap', watts: 2000 },
  { type: 'other', label: 'Other', icon: 'zap', watts: 100 },
];

const IconMap: Record<string, React.ReactNode> = {
  wind: <Wind size={18} />, thermometer: <Thermometer size={18} />, fan: <Fan size={18} />,
  lightbulb: <Lightbulb size={18} />, tv: <Tv size={18} />, zap: <Zap size={18} />,
};

const COLORS = ['#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6'];

export const ApplianceManager: React.FC = () => {
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', appliance_type: 'ac', rated_watts: '', location: '', icon: 'wind' });

  const fetchAppliances = async () => {
    try { const d = await appliancesApi.list(); setAppliances(d); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAppliances(); }, []);

  const selectTemplate = (t: typeof APPLIANCE_TYPES[0]) => {
    setForm({ name: t.label, appliance_type: t.type, rated_watts: String(t.watts), location: '', icon: t.icon });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, rated_watts: Number(form.rated_watts) || null };
    if (editId) { await appliancesApi.update(editId, payload); setEditId(null); }
    else { await appliancesApi.create(payload); }
    setShowAdd(false);
    setForm({ name: '', appliance_type: 'ac', rated_watts: '', location: '', icon: 'wind' });
    fetchAppliances();
  };

  const deleteAppliance = async (id: number) => {
    if (!confirm('Remove this appliance?')) return;
    await appliancesApi.delete(id);
    fetchAppliances();
  };

  const startEdit = (a: Appliance) => {
    setEditId(a.id);
    setForm({ name: a.name, appliance_type: a.appliance_type, rated_watts: String(a.rated_watts || ''), location: a.location || '', icon: a.icon });
    setShowAdd(true);
  };

  if (loading) return <div className="p-6 flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Appliance Manager</h1>
          <p className="text-slate-400 text-sm mt-1">Track individual appliance energy consumption</p>
        </div>
        <button onClick={() => { setShowAdd(!showAdd); setEditId(null); setForm({ name: '', appliance_type: 'ac', rated_watts: '', location: '', icon: 'wind' }); }}
          className="flex items-center gap-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-400 px-4 py-2 rounded-xl text-sm font-medium transition-all">
          <Plus size={16} /> Add Appliance
        </button>
      </div>

      {/* Add/Edit form */}
      {showAdd && (
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 space-y-4">
          <h2 className="text-white font-semibold">{editId ? 'Edit Appliance' : 'Add Appliance'}</h2>
          {/* Quick templates */}
          {!editId && (
            <div>
              <p className="text-slate-500 text-xs mb-2">Quick templates:</p>
              <div className="flex flex-wrap gap-2">
                {APPLIANCE_TYPES.map(t => (
                  <button key={t.type} type="button" onClick={() => selectTemplate(t)}
                    className="flex items-center gap-1.5 text-xs bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-500/30 text-slate-300 hover:text-cyan-400 px-3 py-1.5 rounded-lg transition-all">
                    <span className="opacity-70">{IconMap[t.icon]}</span> {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Appliance Name</label>
              <input required placeholder="e.g. Living Room AC" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500/50" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Rated Wattage (W)</label>
              <input type="number" placeholder="e.g. 1500" value={form.rated_watts}
                onChange={e => setForm(f => ({ ...f, rated_watts: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500/50" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Location</label>
              <input placeholder="e.g. Master Bedroom" value={form.location}
                onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500/50" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Type</label>
              <select value={form.appliance_type} onChange={e => setForm(f => ({ ...f, appliance_type: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none">
                {APPLIANCE_TYPES.map(t => <option key={t.type} value={t.type}>{t.label}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2 flex gap-3">
              <button type="submit" className="bg-cyan-500 hover:bg-cyan-400 text-white px-5 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2">
                <Check size={16} /> {editId ? 'Update' : 'Add Appliance'}
              </button>
              <button type="button" onClick={() => { setShowAdd(false); setEditId(null); }} className="text-slate-400 hover:text-white px-4 py-2 text-sm transition-colors">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Appliance grid */}
      {appliances.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-12 text-center">
          <Plug size={48} className="text-slate-700 mx-auto mb-4" />
          <h3 className="text-white font-medium mb-2">No appliances yet</h3>
          <p className="text-slate-500 text-sm">Add appliances to track their individual energy consumption.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {appliances.map((a, i) => (
            <div key={a.id} className="bg-white/[0.03] border border-white/10 hover:border-white/20 rounded-2xl p-5 transition-all group">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: COLORS[i % COLORS.length] + '25' }}>
                    <span style={{ color: COLORS[i % COLORS.length] }}>{IconMap[a.icon] || <Zap size={18} />}</span>
                  </div>
                  <div>
                    <div className="text-white font-medium">{a.name}</div>
                    <div className="text-slate-500 text-xs capitalize">{a.appliance_type.replace('_', ' ')}</div>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => startEdit(a)} className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all"><Edit2 size={14} /></button>
                  <button onClick={() => deleteAppliance(a.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"><Trash2 size={14} /></button>
                </div>
              </div>
              <div className="space-y-2">
                {a.rated_watts && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Rated Power</span>
                    <span className="text-white font-medium">{a.rated_watts}W</span>
                  </div>
                )}
                {a.location && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Location</span>
                    <span className="text-slate-300">{a.location}</span>
                  </div>
                )}
                {a.rated_watts && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Est. Daily Cost</span>
                    <span className="text-emerald-400 font-medium">₹{((a.rated_watts / 1000) * 8 * 8.5).toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
