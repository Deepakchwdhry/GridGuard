import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AirVent, Fan, Lightbulb, Tv, Refrigerator, Play, Pause, RotateCcw, User, UserX,
  ShieldCheck, AlertTriangle, IndianRupee, Zap, Leaf, FastForward,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/**
 * GridGuard Digital Twin – a fully client-side building simulation.
 * Rooms have occupants and appliances; the same rule GridGuard's backend uses
 * (room empty + load on for N minutes => wastage) is evaluated live, and the
 * "Smart Saver" toggle shows how much energy auto-cutoff would save.
 */

type Kind = 'ac' | 'fan' | 'light' | 'tv' | 'fridge';
interface Appliance { id: string; kind: Kind; name: string; watts: number; on: boolean; always?: boolean }
interface Room { id: string; name: string; occupied: boolean; appliances: Appliance[]; emptyMin: number; cut: boolean }

const RATE = 8.5; // ₹ / kWh
const WASTE_AFTER_MIN = 10; // simulated minutes of empty room before alert
const MIN_WASTE_W = 300;
const ICON: Record<Kind, React.ReactNode> = {
  ac: <AirVent size={16} />, fan: <Fan size={16} />, light: <Lightbulb size={16} />,
  tv: <Tv size={16} />, fridge: <Refrigerator size={16} />,
};

const makeRooms = (): Room[] => [
  { id: 'living', name: 'Living Room', occupied: true, emptyMin: 0, cut: false, appliances: [
    { id: 'l-ac', kind: 'ac', name: 'AC 1.5T', watts: 1500, on: true },
    { id: 'l-tv', kind: 'tv', name: 'TV', watts: 120, on: true },
    { id: 'l-li', kind: 'light', name: 'Lights', watts: 60, on: true } ] },
  { id: 'bed', name: 'Bedroom', occupied: false, emptyMin: 0, cut: false, appliances: [
    { id: 'b-ac', kind: 'ac', name: 'AC 1.5T', watts: 1400, on: true },
    { id: 'b-fan', kind: 'fan', name: 'Fan', watts: 65, on: true },
    { id: 'b-li', kind: 'light', name: 'Lights', watts: 40, on: true } ] },
  { id: 'kit', name: 'Kitchen', occupied: false, emptyMin: 0, cut: false, appliances: [
    { id: 'k-fr', kind: 'fridge', name: 'Refrigerator', watts: 120, on: true, always: true },
    { id: 'k-li', kind: 'light', name: 'Lights', watts: 30, on: false } ] },
  { id: 'study', name: 'Study', occupied: false, emptyMin: 0, cut: false, appliances: [
    { id: 's-fan', kind: 'fan', name: 'Fan', watts: 65, on: false },
    { id: 's-li', kind: 'light', name: 'Lights', watts: 40, on: true } ] },
];

const SCENARIOS: Record<string, { label: string; apply: (r: Room[]) => Room[] }> = {
  leave: { label: 'Everyone leaves, AC left ON', apply: rs => rs.map(r => ({ ...r, occupied: false, emptyMin: 0 })) },
  night: { label: 'Night: all sleep in bedroom', apply: rs => rs.map(r => ({ ...r, occupied: r.id === 'bed', emptyMin: 0,
    appliances: r.appliances.map(a => ({ ...a, on: a.always ? true : r.id === 'bed' ? a.kind !== 'light' : false })) })) },
  party: { label: 'Party: everything ON', apply: rs => rs.map(r => ({ ...r, occupied: true, emptyMin: 0,
    appliances: r.appliances.map(a => ({ ...a, on: true })) })) },
};

const roomWatts = (r: Room) => (r.cut ? r.appliances.filter(a => a.always && a.on) : r.appliances.filter(a => a.on))
  .reduce((s, a) => s + a.watts * (a.kind === 'ac' ? 0.85 + Math.random() * 0.25 : 1), 0);

export const SimulationPage: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>(makeRooms);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(60); // simulated seconds per real second
  const [smart, setSmart] = useState(false);
  const [simMin, setSimMin] = useState(18 * 60); // start 18:00
  const [series, setSeries] = useState<{ t: string; actual: number; baseline: number }[]>([]);
  const [kwh, setKwh] = useState({ actual: 0, baseline: 0 });
  const [log, setLog] = useState<{ t: string; msg: string; kind: 'warn' | 'ok' }[]>([]);
  const alerted = useRef<Set<string>>(new Set());
  const smartRef = useRef(smart);
  smartRef.current = smart;
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;
  const [scenario, setScenario] = useState<string | null>(null);

  const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

  useEffect(() => {
    if (!running) return;
    const TICK = 500;
    const id = setInterval(() => {
      const dMin = (speed * TICK) / 1000 / 60;
      setSimMin(m => m + dMin);
      let actual = 0, baseline = 0;
      const events: { msg: string; kind: 'warn' | 'ok' }[] = [];

      const next = roomsRef.current.map(r => {
        const w = roomWatts({ ...r, cut: false });
        const idleLoad = r.appliances.filter(a => a.on && !a.always).reduce((s, a) => s + a.watts, 0);
        const emptyMin = r.occupied ? 0 : r.emptyMin + dMin;
        let cut = r.occupied ? false : r.cut;
        if (!r.occupied && idleLoad >= MIN_WASTE_W && emptyMin >= WASTE_AFTER_MIN && !alerted.current.has(r.id)) {
          alerted.current.add(r.id);
          events.push({ kind: 'warn', msg: `Wastage in ${r.name}: empty ${Math.round(emptyMin)} min with ${Math.round(idleLoad)} W still ON` });
          if (smartRef.current) { cut = true; events.push({ kind: 'ok', msg: `Smart Saver cut power in ${r.name}` }); }
        }
        if (r.occupied) alerted.current.delete(r.id);
        // Smart Saver turned on later: also cut rooms that are already flagged
        if (smartRef.current && !r.occupied && alerted.current.has(r.id) && !cut) {
          cut = true; events.push({ kind: 'ok', msg: `Smart Saver cut power in ${r.name}` });
        }
        baseline += w;
        actual += cut ? roomWatts({ ...r, cut: true }) : w;
        return { ...r, emptyMin, cut };
      });
      roomsRef.current = next;
      setRooms(next);

      setKwh(k => ({ actual: k.actual + actual / 1000 * (dMin / 60), baseline: k.baseline + baseline / 1000 * (dMin / 60) }));
      setSeries(s => [...s, { t: '', actual: Math.round(actual), baseline: Math.round(baseline) }].slice(-90));
      if (events.length) setLog(l => [...events.map(e => ({ ...e, t: '' })), ...l].slice(0, 8));
    }, TICK);
    return () => clearInterval(id);
  }, [running, speed]);

  // stamp times on newly added log rows / series points
  useEffect(() => {
    setLog(l => l.map(e => (e.t ? e : { ...e, t: clock(simMin) })));
    setSeries(s => s.map((p, i) => (p.t ? p : { ...p, t: clock(simMin - (s.length - 1 - i) * 0.5) })));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series.length, log.length]);

  const totalW = series.length ? series[series.length - 1].actual : 0;
  const baseW = series.length ? series[series.length - 1].baseline : 0;
  const saved = Math.max(0, kwh.baseline - kwh.actual);
  const wasting = useMemo(() => rooms.filter(r => !r.occupied && !r.cut && r.emptyMin >= WASTE_AFTER_MIN &&
    r.appliances.some(a => a.on && !a.always)), [rooms]);

  const patch = (rid: string, fn: (r: Room) => Room) => setRooms(rs => rs.map(r => (r.id === rid ? fn(r) : r)));
  const reset = () => { setRooms(makeRooms()); setSeries([]); setKwh({ actual: 0, baseline: 0 }); setLog([]); setSimMin(18 * 60); alerted.current.clear(); setScenario(null); };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><Zap className="text-cyan-400" size={24} /> Digital Twin Simulation</h1>
          <p className="text-slate-400 text-sm">Toggle people and appliances, fast-forward time, and watch GridGuard catch wastage — then turn on Smart Saver.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white font-mono text-lg tabular-nums">{clock(simMin)}</div>
          <button onClick={() => setRunning(r => !r)} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10">
            {running ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button onClick={reset} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-white hover:bg-white/10"><RotateCcw size={18} /></button>
        </div>
      </div>

      {/* controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-xl bg-white/5 border border-white/10 p-1">
          <FastForward size={14} className="text-slate-400 ml-2" />
          {[[1, '1×'], [60, '1m/s'], [300, '5m/s'], [900, '15m/s']].map(([v, l]) => (
            <button key={v} onClick={() => setSpeed(v as number)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-95 ${speed === v ? 'bg-cyan-500 text-white shadow-[0_0_14px_rgba(6,182,212,0.7)]' : 'text-slate-300 hover:bg-white/10'}`}>{l}</button>
          ))}
        </div>
        <button onClick={() => setSmart(s => !s)}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border flex items-center gap-2 transition-all active:scale-95 ${smart ? 'bg-emerald-500 border-emerald-300 text-white shadow-[0_0_20px_rgba(16,185,129,0.7)]' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}>
          <ShieldCheck size={16} /> Smart Saver: {smart ? 'ON' : 'OFF'}
        </button>
        {Object.entries(SCENARIOS).map(([k, s]) => (
          <button key={k} onClick={() => { setRooms(s.apply); alerted.current.clear(); setScenario(k); }}
            className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all active:scale-95 ${scenario === k ? 'bg-violet-500 border-violet-300 text-white shadow-[0_0_16px_rgba(139,92,246,0.6)]' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}>{s.label}</button>
        ))}
      </div>

      {/* stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { l: 'Live load', v: `${totalW} W`, s: smart && baseW > totalW ? `${baseW - totalW} W saved now` : 'whole building', i: <Zap size={16} />, c: 'text-cyan-400' },
          { l: 'Energy used', v: `${kwh.actual.toFixed(2)} kWh`, s: `₹${(kwh.actual * RATE).toFixed(1)} bill`, i: <IndianRupee size={16} />, c: 'text-amber-400' },
          { l: 'Saved by Smart Saver', v: `${saved.toFixed(2)} kWh`, s: `₹${(saved * RATE).toFixed(1)} · ${(saved * 0.82).toFixed(2)} kg CO₂`, i: <Leaf size={16} />, c: 'text-emerald-400' },
          { l: 'Wastage alerts', v: String(wasting.length), s: wasting.length ? wasting.map(r => r.name).join(', ') : 'all clear', i: <AlertTriangle size={16} />, c: wasting.length ? 'text-red-400' : 'text-slate-400' },
        ].map(c => (
          <div key={c.l} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className={`flex items-center gap-2 text-xs ${c.c}`}>{c.i}{c.l}</div>
            <div className="text-2xl font-bold text-white mt-1 tabular-nums">{c.v}</div>
            <div className="text-xs text-slate-500 truncate">{c.s}</div>
          </div>
        ))}
      </div>

      {/* floor plan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rooms.map(r => {
          const w = Math.round(roomWatts(r));
          const waste = wasting.some(x => x.id === r.id);
          return (
            <div key={r.id} className={`rounded-3xl border p-5 bg-white/[0.03] transition-all duration-500 ${
              waste ? 'border-red-500/70 shadow-[0_0_40px_rgba(239,68,68,0.3)]' : r.cut ? 'border-emerald-500/50' : r.occupied ? 'border-cyan-500/30' : 'border-white/10'}`}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="text-white font-semibold">{r.name}</div>
                  <div className={`text-xs ${waste ? 'text-red-400' : r.cut ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {waste ? `⚠ Wastage – empty ${Math.round(r.emptyMin)} min` : r.cut ? '✂ Power cut by Smart Saver' : r.occupied ? 'Occupied' : `Empty ${Math.round(r.emptyMin)} min`}
                  </div>
                </div>
                <button onClick={() => patch(r.id, x => ({ ...x, occupied: !x.occupied, emptyMin: 0, cut: false }))}
                  className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all ${r.occupied ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300' : 'bg-white/5 border-white/10 text-slate-500'}`}
                  title="Toggle presence (HLK-LD2410C)">
                  {r.occupied ? <User size={20} /> : <UserX size={20} />}
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {r.appliances.map(a => {
                  const live = a.on && (!r.cut || a.always);
                  return (
                    <button key={a.id} onClick={() => patch(r.id, x => ({ ...x, cut: false, appliances: x.appliances.map(y => y.id === a.id ? { ...y, on: !y.on } : y) }))}
                      className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border transition-all ${live ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200' : 'bg-white/5 border-white/10 text-slate-500'}`}>
                      {ICON[a.kind]} {a.name} <span className="opacity-60">{a.watts}W</span>
                    </button>
                  );
                })}
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${waste ? 'bg-red-500' : 'bg-cyan-400'}`} style={{ width: `${Math.min(100, w / 20)}%` }} />
              </div>
              <div className="text-right text-xs text-slate-400 mt-1 tabular-nums">{w} W</div>
            </div>
          );
        })}
      </div>

      {/* chart + log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
          <div className="text-white font-semibold mb-1">Power draw — with vs. without GridGuard</div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series}>
                <defs>
                  <linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#06b6d4" stopOpacity={0.5} /><stop offset="100%" stopColor="#06b6d4" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="t" tick={{ fill: '#64748b', fontSize: 11 }} minTickGap={40} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} unit="W" width={56} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12 }} />
                <Area type="monotone" dataKey="baseline" name="Without GridGuard" stroke="#f59e0b" strokeDasharray="4 4" fill="none" isAnimationActive={false} />
                <Area type="monotone" dataKey="actual" name="With GridGuard" stroke="#06b6d4" fill="url(#gA)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
          <div className="text-white font-semibold mb-3">Event log</div>
          {log.length === 0 && <div className="text-sm text-slate-500">No events yet. Try “Everyone leaves, AC left ON” and speed up time.</div>}
          <div className="space-y-2">
            {log.map((e, i) => (
              <div key={i} className={`text-xs rounded-lg px-3 py-2 border ${e.kind === 'warn' ? 'border-red-500/30 bg-red-500/10 text-red-200' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'}`}>
                <span className="font-mono opacity-60 mr-2">{e.t}</span>{e.msg}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
