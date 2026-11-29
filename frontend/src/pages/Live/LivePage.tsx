import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity, AirVent, AlertTriangle, BellRing, CheckCircle2, Loader2, PhoneCall,
  RotateCcw, Send, TrendingUp, User, UserX, Zap, WifiOff,
} from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts';
import { liveApi } from '../../api';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';

type State = 'occupied' | 'empty' | 'warning' | 'wasting' | 'offline';

interface LiveDevice {
  device_id: number; name: string; location: string | null; appliance: string | null;
  state: State; online: boolean; watts: number; occupancy: boolean | null;
  last_reading: string; empty_seconds: number; trigger_seconds: number;
  today_kwh: number; usual_kwh: number; pct_vs_usual: number; history_days: number; high_usage: boolean;
  spark: { t: string; w: number; occ: boolean | null }[];
}
interface LiveAlert { id: number; type: string; severity: string; title: string; message: string; created_at: string }
interface LiveStatus {
  devices: LiveDevice[]; alerts: LiveAlert[];
  notify: { unoccupied_minutes: number; unoccupied_min_watts: number; telegram: boolean; sms_or_whatsapp: boolean; call: boolean };
}

const STATE_UI: Record<State, { label: string; ring: string; text: string; glow: string }> = {
  occupied: { label: 'Room occupied', ring: 'border-emerald-500/30', text: 'text-emerald-400', glow: '' },
  empty:    { label: 'Empty · appliances off', ring: 'border-slate-500/30', text: 'text-slate-300', glow: '' },
  warning:  { label: 'Empty · load still ON', ring: 'border-amber-500/50', text: 'text-amber-400', glow: 'shadow-[0_0_40px_rgba(245,158,11,0.18)]' },
  wasting:  { label: 'WASTAGE DETECTED', ring: 'border-red-500/70', text: 'text-red-400', glow: 'shadow-[0_0_60px_rgba(239,68,68,0.35)] animate-glow-pulse' },
  offline:  { label: 'Sensor offline', ring: 'border-slate-700', text: 'text-slate-500', glow: '' },
};

const MAX_W = 3000;

/** Semi-circular power gauge */
const Gauge: React.FC<{ watts: number; danger: boolean }> = ({ watts, danger }) => {
  const R = 78, C = Math.PI * R;
  const pct = Math.max(0, Math.min(1, watts / MAX_W));
  const color = danger ? '#ef4444' : watts > 1500 ? '#f59e0b' : '#06b6d4';
  return (
    <div className="relative w-[200px] h-[116px] mx-auto">
      <svg viewBox="0 0 200 116" className="w-full h-full">
        <path d="M 22 100 A 78 78 0 0 1 178 100" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" strokeLinecap="round" />
        <path d="M 22 100 A 78 78 0 0 1 178 100" fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - pct)}
          style={{ transition: 'stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1), stroke .4s', filter: `drop-shadow(0 0 8px ${color})` }} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="text-3xl font-bold text-white tabular-nums">
          <AnimatedNumber value={watts} decimals={0} duration={600} />
          <span className="text-sm text-slate-400 ml-1">W</span>
        </div>
      </div>
    </div>
  );
};

/** Radar-style presence indicator (HLK-LD2410C) */
const PresenceRadar: React.FC<{ present: boolean | null; offline: boolean }> = ({ present, offline }) => {
  const color = offline ? '#475569' : present ? '#10b981' : '#64748b';
  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      {present && !offline && [0, 1, 2].map(i => (
        <span key={i} className="absolute inset-0 rounded-full border-2 animate-ping"
          style={{ borderColor: color, animationDuration: '2.4s', animationDelay: `${i * 0.7}s`, opacity: 0.4 }} />
      ))}
      <span className="absolute inset-2 rounded-full border border-dashed animate-spin-slow" style={{ borderColor: `${color}66` }} />
      <div className="relative w-14 h-14 rounded-full flex items-center justify-center"
        style={{ background: `${color}22`, boxShadow: `0 0 24px ${color}55`, color }}>
        {offline ? <WifiOff size={24} /> : present ? <User size={26} /> : <UserX size={26} />}
      </div>
    </div>
  );
};

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ago = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${Math.floor(s)}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
};

const DeviceCard: React.FC<{ d: LiveDevice; trigger: number; minW: number }> = ({ d, trigger, minW }) => {
  const ui = STATE_UI[d.state];
  const progress = d.state === 'warning' || d.state === 'wasting' ? Math.min(1, d.empty_seconds / trigger) : 0;
  const barMax = Math.max(120, d.usual_kwh * 2.2, d.today_kwh * 1.1);

  return (
    <div className={`relative rounded-3xl border ${ui.ring} ${ui.glow} bg-white/[0.03] backdrop-blur-xl p-6 transition-all duration-500 overflow-hidden animate-fade-in-up`}>
      {d.state === 'wasting' && <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-transparent pointer-events-none" />}

      <div className="relative flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="text-white font-semibold text-lg">{d.location || d.name}</div>
          <div className="text-slate-500 text-xs flex items-center gap-1.5 mt-0.5">
            <AirVent size={12} /> {d.appliance || 'Main load'} · {d.name}
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${ui.ring} ${ui.text} bg-black/20 flex items-center gap-1.5`}>
          <span className={`w-1.5 h-1.5 rounded-full bg-current ${d.state !== 'offline' ? 'animate-pulse' : ''}`} />
          {ui.label}
        </span>
      </div>

      <div className="relative grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
        <Gauge watts={d.watts} danger={d.state === 'wasting'} />
        <div className="flex flex-col items-center gap-1">
          <PresenceRadar present={d.occupancy} offline={d.state === 'offline'} />
          <div className="text-[11px] text-slate-500 text-center">HLK-LD2410C<br />{d.occupancy === null ? 'no data' : d.occupancy ? 'presence detected' : 'no presence'}</div>
        </div>
      </div>

      {/* Countdown to alert */}
      {(d.state === 'warning' || d.state === 'wasting') && (
        <div className="relative mt-5">
          <div className="flex justify-between text-xs mb-1.5">
            <span className={d.state === 'wasting' ? 'text-red-400 font-semibold' : 'text-amber-400'}>
              {d.state === 'wasting' ? '🚨 Alert + call dispatched' : 'Alert countdown'}
            </span>
            <span className="text-slate-400 tabular-nums">
              empty {mmss(d.empty_seconds)} / {mmss(trigger)} · load ≥ {minW} W
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-700 ${d.state === 'wasting' ? 'bg-gradient-to-r from-red-500 to-orange-400' : 'bg-gradient-to-r from-amber-500 to-yellow-300'}`}
              style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}

      {/* Live chart */}
      <div className="relative mt-5 h-20 -mx-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={d.spark} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={`g${d.device_id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={d.state === 'wasting' ? '#ef4444' : '#06b6d4'} stopOpacity={0.5} />
                <stop offset="100%" stopColor={d.state === 'wasting' ? '#ef4444' : '#06b6d4'} stopOpacity={0} />
              </linearGradient>
            </defs>
            <YAxis hide domain={[0, 'dataMax + 200']} />
            <Area type="monotone" dataKey="w" stroke={d.state === 'wasting' ? '#ef4444' : '#06b6d4'} strokeWidth={2}
              fill={`url(#g${d.device_id})`} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Today vs usual */}
      <div className="relative mt-4 p-3 rounded-2xl bg-black/20 border border-white/5">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-slate-400 flex items-center gap-1.5"><TrendingUp size={13} /> Today vs usual (same time of day)</span>
          {d.history_days > 0 && (
            <span className={`font-semibold ${d.high_usage ? 'text-red-400' : 'text-emerald-400'}`}>
              {d.pct_vs_usual >= 0 ? '+' : ''}{d.pct_vs_usual.toFixed(0)}%
            </span>
          )}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span className="w-12">Today</span>
            <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-700 ${d.high_usage ? 'bg-gradient-to-r from-red-500 to-orange-400' : 'bg-cyan-400'}`}
                style={{ width: `${Math.min(100, (d.today_kwh / barMax) * 100)}%` }} />
            </div>
            <span className="w-16 text-right text-slate-300 tabular-nums">{d.today_kwh.toFixed(2)} kWh</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span className="w-12">Usual</span>
            <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-slate-500 transition-all duration-700" style={{ width: `${Math.min(100, (d.usual_kwh / barMax) * 100)}%` }} />
            </div>
            <span className="w-16 text-right text-slate-300 tabular-nums">{d.usual_kwh.toFixed(2)} kWh</span>
          </div>
        </div>
        {d.high_usage && (
          <div className="mt-2 text-xs text-red-400 flex items-center gap-1.5"><AlertTriangle size={12} /> Unusual high-usage day — alert sent</div>
        )}
      </div>
    </div>
  );
};

export const LivePage: React.FC = () => {
  const [data, setData] = useState<LiveStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [tick, setTick] = useState(0);
  const seen = useRef<Set<number>>(new Set());
  const [fresh, setFresh] = useState<Set<number>>(new Set());

  const load = useCallback(async () => {
    try {
      const s: LiveStatus = await liveApi.status();
      // flag alerts that appeared since the last poll so they can flash
      if (seen.current.size > 0) {
        const added = s.alerts.filter(a => !seen.current.has(a.id)).map(a => a.id);
        if (added.length) {
          setFresh(new Set(added));
          setTimeout(() => setFresh(new Set()), 4000);
        }
      }
      s.alerts.forEach(a => seen.current.add(a.id));
      if (seen.current.size === 0) seen.current.add(-1);
      setData(s);
      setError(null);
      setTick(t => t + 1);
    } catch (e: any) {
      setError(e?.response?.data?.detail || 'Cannot reach backend');
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 2000);
    return () => clearInterval(id);
  }, [load]);

  const run = async (key: string, fn: () => Promise<any>) => {
    setBusy(key);
    try {
      const r = await fn();
      setToast({ ok: true, text: r.detail || 'Done' });
      await load();
    } catch (e: any) {
      setToast({ ok: false, text: e?.response?.data?.detail || 'Failed' });
    } finally {
      setBusy(null);
      setTimeout(() => setToast(null), 6000);
    }
  };

  const anyWasting = data?.devices.some(d => d.state === 'wasting');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Activity className="text-cyan-400" /> Live Monitor
            <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-full">
              <span className="relative flex w-2 h-2"><span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" /><span className="relative w-2 h-2 rounded-full bg-emerald-400" /></span>
              LIVE
            </span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">Real-time presence + power. Updates every 2 seconds{tick > 0 ? ` · refreshed ${tick}×` : ''}.</p>
        </div>
        {data && (
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              { on: data.notify.telegram, icon: <Send size={12} />, label: 'Telegram alerts' },
              { on: data.notify.call, icon: <PhoneCall size={12} />, label: 'Voice call' },
              { on: data.notify.sms_or_whatsapp, icon: <BellRing size={12} />, label: 'SMS / WhatsApp' },
            ].map(c => (
              <span key={c.label} className={`px-3 py-1.5 rounded-full border flex items-center gap-1.5 ${c.on ? 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10' : 'text-slate-500 border-white/10'}`}>
                {c.icon} {c.label} {c.on ? 'ON' : 'off'}
              </span>
            ))}
          </div>
        )}
      </div>

      {anyWasting && (
        <div className="rounded-2xl border border-red-500/50 bg-red-500/10 p-4 flex items-center gap-3 animate-glow-pulse">
          <AlertTriangle className="text-red-400 shrink-0" />
          <div className="text-red-200 text-sm">
            <b>Electricity is being wasted right now.</b> Nobody is in the room but an appliance is running — alert sent on Telegram and a voice call was requested.
          </div>
        </div>
      )}

      {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 p-3 text-sm">{error}</div>}

      {/* Demo controls */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-purple-500/10 via-white/[0.02] to-cyan-500/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-white font-semibold flex items-center gap-2"><Zap size={16} className="text-amber-400" /> Demo scenarios</div>
            <div className="text-slate-400 text-xs mt-1 max-w-xl">
              Without hardware, these inject realistic sensor data into the <i>same</i> pipeline the ESP32 uses, so the real alert rules,
              Telegram message and call run end-to-end.
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button disabled={!!busy} onClick={() => run('room', () => liveApi.trigger('empty_room_ac_on'))}
              className="px-4 py-2.5 rounded-xl bg-red-500/90 hover:bg-red-400 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50 transition-all hover:scale-[1.03] active:scale-95">
              {busy === 'room' ? <Loader2 size={16} className="animate-spin" /> : <UserX size={16} />} Room empty + AC ON
            </button>
            <button disabled={!!busy} onClick={() => run('day', () => liveApi.trigger('high_usage_day'))}
              className="px-4 py-2.5 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-black text-sm font-semibold flex items-center gap-2 disabled:opacity-50 transition-all hover:scale-[1.03] active:scale-95">
              {busy === 'day' ? <Loader2 size={16} className="animate-spin" /> : <TrendingUp size={16} />} Unusual high-usage day
            </button>
            <button disabled={!!busy} onClick={() => run('reset', liveApi.reset)}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-50 transition-all">
              {busy === 'reset' ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />} Reset demo
            </button>
          </div>
        </div>
        {toast && (
          <div className={`mt-4 text-sm flex items-center gap-2 animate-fade-in-up ${toast.ok ? 'text-emerald-300' : 'text-red-300'}`}>
            {toast.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />} {toast.text}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-6 content-start">
          {!data && !error && [0, 1].map(i => <div key={i} className="h-96 rounded-3xl bg-white/5 animate-pulse" />)}
          {data?.devices.length === 0 && (
            <div className="text-slate-400 text-sm col-span-full p-6 rounded-2xl border border-white/10">
              No device has sent data yet. Log in as <b>pro@gridguard.demo</b> or start the IoT simulator.
            </div>
          )}
          {data?.devices.map(d => (
            <DeviceCard key={d.device_id} d={d} trigger={data.notify.unoccupied_minutes * 60} minW={data.notify.unoccupied_min_watts} />
          ))}
        </div>

        {/* Alert feed */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 h-fit">
          <div className="text-white font-semibold flex items-center gap-2 mb-4"><BellRing size={16} className="text-cyan-400" /> Alert feed</div>
          <div className="space-y-3">
            {data?.alerts.length === 0 && <div className="text-slate-500 text-sm">No alerts yet.</div>}
            {data?.alerts.map(a => {
              const hot = a.type === 'wastage';
              return (
                <div key={a.id}
                  className={`rounded-2xl border p-3 transition-all duration-700 animate-slide-in ${
                    fresh.has(a.id) ? 'scale-[1.02] ring-2 ring-cyan-400/60 ' : ''}${
                    hot ? 'border-red-500/40 bg-red-500/10' : a.type === 'high_usage_day' ? 'border-amber-500/40 bg-amber-500/10' : 'border-white/10 bg-white/[0.03]'}`}>
                  <div className="flex justify-between gap-2 items-start">
                    <div className="text-sm text-white font-medium leading-snug">{a.title}</div>
                    <span className="text-[10px] text-slate-500 whitespace-nowrap">{ago(a.created_at)}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{a.message}</div>
                  {(hot || a.type === 'high_usage_day') && (data?.notify.telegram || (hot && data?.notify.call)) && (
                    <div className="text-[10px] text-cyan-300 mt-2 flex items-center gap-1"><Send size={10} /> {data?.notify.telegram ? 'Telegram alert dispatched' : ''}{hot && data?.notify.call ? (data?.notify.telegram ? ' + voice call' : 'Voice call requested') : ''}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
