import React, { useEffect, useState } from 'react';
import {
  Bell, MessageSquare, Phone, Zap, Clock, Send,
  CheckCircle, XCircle, AlertTriangle, Loader2, ChevronDown,
} from 'lucide-react';
import { notificationsApi } from '../../api';

interface NSettings {
  phone_number: string;
  whatsapp_number: string;
  sms_enabled: boolean;
  whatsapp_enabled: boolean;
  spike_alert_enabled: boolean;
  daily_summary_enabled: boolean;
  anomaly_alert_enabled: boolean;
  spike_threshold_watts: number;
  daily_summary_hour: number;
  preferred_channel: string;
  telegram_chat_id: string;
  telegram_username: string;
  call_enabled: boolean;
  call_number: string;
  unoccupied_alert_enabled: boolean;
  unoccupied_minutes: number;
  unoccupied_min_watts: number;
  high_usage_alert_enabled: boolean;
  high_usage_factor: number;
}

const DEFAULT: NSettings = {
  phone_number: '',
  whatsapp_number: '',
  sms_enabled: false,
  whatsapp_enabled: false,
  spike_alert_enabled: true,
  daily_summary_enabled: false,
  anomaly_alert_enabled: true,
  spike_threshold_watts: 3000,
  daily_summary_hour: 20,
  preferred_channel: 'both',
  telegram_chat_id: '',
  telegram_username: '',
  call_enabled: false,
  call_number: '',
  unoccupied_alert_enabled: true,
  unoccupied_minutes: 10,
  unoccupied_min_watts: 300,
  high_usage_alert_enabled: true,
  high_usage_factor: 1.3,
};

export const NotificationSettings: React.FC = () => {
  const [settings, setSettings] = useState<NSettings>(DEFAULT);
  const [saved, setSaved]       = useState(false);
  const [saving, setSaving]     = useState(false);
  const [loading, setLoading]   = useState(true);
  const [testResult, setTestResult] = useState<null | { success: boolean; message: string }>(null);
  const [testing, setTesting]   = useState(false);
  const [testChannel, setTestChannel] = useState<'auto'|'sms'|'whatsapp'|'telegram'>('auto');

  useEffect(() => {
    notificationsApi.getSettings()
      .then(d => setSettings({ ...DEFAULT, ...d }))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await notificationsApi.updateSettings(settings as unknown as Record<string, unknown>);
      setSettings({ ...DEFAULT, ...updated });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await notificationsApi.sendTest(testChannel);
      setTestResult({
        success: res.success,
        message: res.success
          ? `✅ Message sent! Check your ${testChannel === 'whatsapp' ? 'WhatsApp' : testChannel === 'sms' ? 'SMS' : testChannel === 'telegram' ? 'Telegram' : 'phone / Telegram'}.`
          : `❌ Failed. Check your API keys in backend/.env\n${JSON.stringify(res.results)}`,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setTestResult({ success: false, message: `Error: ${msg}` });
    } finally {
      setTesting(false);
    }
  };

  const set = (key: keyof NSettings, val: unknown) =>
    setSettings(prev => ({ ...prev, [key]: val }));

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
    </div>
  );

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6 animate-fade-in-up">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Bell className="text-cyan-400" size={24} /> Notifications
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Get WhatsApp / SMS alerts when power spikes or consumption is unusual
        </p>
      </div>

      {/* How it works */}
      <div className="bg-cyan-500/5 border border-cyan-500/20 rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <Zap className="text-cyan-400 mt-0.5 flex-shrink-0" size={18} />
          <div>
            <div className="text-cyan-300 font-medium text-sm mb-1">How it works</div>
            <div className="text-slate-400 text-xs leading-relaxed">
              When your IoT device sends a reading above the spike threshold, the backend
              fires a WhatsApp or SMS message to your phone — instantly. No app needed on
              the recipient's side.
            </div>
          </div>
        </div>
      </div>

      {/* Provider Setup */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 space-y-4">
        <h2 className="text-white font-semibold flex items-center gap-2">
          <MessageSquare size={16} className="text-purple-400" /> Notification Channels
        </h2>

        {/* WhatsApp toggle */}
        <div className="flex items-center justify-between p-3 bg-white/[0.03] rounded-xl border border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
              <MessageSquare size={16} className="text-green-400" />
            </div>
            <div>
              <div className="text-white text-sm font-medium">WhatsApp</div>
              <div className="text-slate-500 text-xs">Via Twilio Sandbox or Meta Cloud API</div>
            </div>
          </div>
          <button
            onClick={() => set('whatsapp_enabled', !settings.whatsapp_enabled)}
            className={`w-11 h-6 rounded-full transition-all relative ${
              settings.whatsapp_enabled ? 'bg-green-500' : 'bg-white/10'
            }`}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
              settings.whatsapp_enabled ? 'left-5' : 'left-0.5'
            }`} />
          </button>
        </div>

        {/* SMS toggle */}
        <div className="flex items-center justify-between p-3 bg-white/[0.03] rounded-xl border border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <Phone size={16} className="text-blue-400" />
            </div>
            <div>
              <div className="text-white text-sm font-medium">SMS</div>
              <div className="text-slate-500 text-xs">Via Fast2SMS (India) or Twilio</div>
            </div>
          </div>
          <button
            onClick={() => set('sms_enabled', !settings.sms_enabled)}
            className={`w-11 h-6 rounded-full transition-all relative ${
              settings.sms_enabled ? 'bg-blue-500' : 'bg-white/10'
            }`}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
              settings.sms_enabled ? 'left-5' : 'left-0.5'
            }`} />
          </button>
        </div>

        {/* Phone numbers */}
        <div className="grid gap-3">
          <div>
            <label className="text-slate-400 text-xs mb-1 block">SMS Phone Number</label>
            <input
              type="tel" placeholder="+919876543210"
              value={settings.phone_number}
              onChange={e => set('phone_number', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500/50 placeholder-slate-600"
            />
          </div>
          <div>
            <label className="text-slate-400 text-xs mb-1 block">WhatsApp Number (if different)</label>
            <input
              type="tel" placeholder="+919876543210"
              value={settings.whatsapp_number}
              onChange={e => set('whatsapp_number', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-cyan-500/50 placeholder-slate-600"
            />
          </div>
        </div>

        {/* Preferred channel */}
        <div>
          <label className="text-slate-400 text-xs mb-1 block">Preferred Channel</label>
          <div className="relative">
            <select
              value={settings.preferred_channel}
              onChange={e => set('preferred_channel', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none appearance-none cursor-pointer"
            >
              <option value="auto" className="bg-slate-800">Auto (WhatsApp first, then SMS)</option>
              <option value="whatsapp" className="bg-slate-800">WhatsApp only</option>
              <option value="sms" className="bg-slate-800">SMS only</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Alert Triggers */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 space-y-4">
        <h2 className="text-white font-semibold flex items-center gap-2">
          <AlertTriangle size={16} className="text-amber-400" /> Alert Triggers
        </h2>

        {[
          { key: 'spike_alert_enabled', label: '⚡ Power Spike Alert', desc: 'Alert when watts exceed threshold', color: 'text-amber-400 bg-amber-500/20' },
          { key: 'anomaly_alert_enabled', label: '🤖 AI Anomaly Alert', desc: 'Alert when AI detects unusual pattern', color: 'text-purple-400 bg-purple-500/20' },
          { key: 'high_usage_alert_enabled', label: '📈 High Usage Day', desc: "Alert when today's usage is well above your recent days", color: 'text-rose-400 bg-rose-500/20' },
          { key: 'unoccupied_alert_enabled', label: '🚪 Room Empty, Appliance ON', desc: 'Presence sensor (HLK-LD2410C) sees nobody but AC/appliance is running', color: 'text-red-400 bg-red-500/20' },
          { key: 'call_enabled', label: '📞 Phone Call for Wastage', desc: 'Also call the responsible person when a room is empty with appliance ON', color: 'text-green-400 bg-green-500/20' },
          { key: 'daily_summary_enabled', label: '📊 Daily Summary', desc: 'Daily consumption report at set hour', color: 'text-cyan-400 bg-cyan-500/20' },
        ].map(item => (
          <div key={item.key} className="flex items-center justify-between p-3 bg-white/[0.03] rounded-xl border border-white/5">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.color}`}>
                <Bell size={15} />
              </div>
              <div>
                <div className="text-white text-sm font-medium">{item.label}</div>
                <div className="text-slate-500 text-xs">{item.desc}</div>
              </div>
            </div>
            <button
              onClick={() => set(item.key as keyof NSettings, !(settings[item.key as keyof NSettings]))}
              className={`w-11 h-6 rounded-full transition-all relative ${
                settings[item.key as keyof NSettings] ? 'bg-cyan-500' : 'bg-white/10'
              }`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                settings[item.key as keyof NSettings] ? 'left-5' : 'left-0.5'
              }`} />
            </button>
          </div>
        ))}

        {/* Spike threshold */}
        <div>
          <label className="text-slate-400 text-xs mb-1 block flex items-center justify-between">
            <span>Spike Threshold</span>
            <span className="text-amber-400 font-mono">{settings.spike_threshold_watts} W</span>
          </label>
          <input
            type="range" min={500} max={10000} step={100}
            value={settings.spike_threshold_watts}
            onChange={e => set('spike_threshold_watts', Number(e.target.value))}
            className="w-full accent-amber-400"
          />
          <div className="flex justify-between text-xs text-slate-600 mt-1">
            <span>500 W</span>
            <span>Alert if power exceeds this</span>
            <span>10,000 W</span>
          </div>
        </div>

        {/* Free Telegram channel */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-slate-400 text-xs mb-1 block">Telegram chat ID (free messages)</label>
            <input
              placeholder="e.g. 123456789"
              value={settings.telegram_chat_id || ''}
              onChange={e => set('telegram_chat_id', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            />
          </div>
          <div>
            <label className="text-slate-400 text-xs mb-1 block">Telegram @username (free call)</label>
            <input
              placeholder="@yourname"
              value={settings.telegram_username || ''}
              onChange={e => set('telegram_username', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            />
          </div>
        </div>

        {/* High-usage sensitivity */}
        {settings.high_usage_alert_enabled && (
          <div>
            <label className="text-slate-400 text-xs mb-1 block flex items-center justify-between">
              <span>High-usage sensitivity</span>
              <span className="text-rose-400 font-mono">+{Math.round((settings.high_usage_factor - 1) * 100)}% vs usual</span>
            </label>
            <input
              type="range" min={1.1} max={2} step={0.05}
              value={settings.high_usage_factor}
              onChange={e => set('high_usage_factor', Number(e.target.value))}
              className="w-full accent-rose-400"
            />
          </div>
        )}

        {/* Unoccupied rule tuning */}
        {settings.unoccupied_alert_enabled && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Room empty for (minutes)</label>
              <input
                type="number" min={1} max={120}
                value={settings.unoccupied_minutes}
                onChange={e => set('unoccupied_minutes', Number(e.target.value))}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Appliance ON above (W)</label>
              <input
                type="number" min={10} max={5000}
                value={settings.unoccupied_min_watts}
                onChange={e => set('unoccupied_min_watts', Number(e.target.value))}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
              />
            </div>
          </div>
        )}

        {/* Responsible person's phone for the call */}
        {settings.call_enabled && (
          <div>
            <label className="text-slate-400 text-xs mb-1 block flex items-center gap-1">
              <Phone size={12} /> Responsible person's phone (for call)
            </label>
            <input
              type="tel" placeholder="+91XXXXXXXXXX (blank = use main phone number)"
              value={settings.call_number || ''}
              onChange={e => set('call_number', e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
            />
          </div>
        )}

        {/* Daily summary hour */}
        {settings.daily_summary_enabled && (
          <div>
            <label className="text-slate-400 text-xs mb-1 block flex items-center gap-1">
              <Clock size={12} /> Daily Summary Time: {settings.daily_summary_hour}:00
            </label>
            <input
              type="range" min={6} max={23} step={1}
              value={settings.daily_summary_hour}
              onChange={e => set('daily_summary_hour', Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
            <div className="flex justify-between text-xs text-slate-600 mt-1">
              <span>6 AM</span><span>11 PM</span>
            </div>
          </div>
        )}
      </div>

      {/* Save button */}
      <button
        onClick={save}
        disabled={saving}
        className="w-full py-3 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-black disabled:opacity-50"
      >
        {saving ? <Loader2 size={16} className="animate-spin" /> : saved ? <CheckCircle size={16} /> : null}
        {saving ? 'Saving…' : saved ? 'Saved!' : 'Save Notification Settings'}
      </button>

      {/* Test Notification */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 space-y-4">
        <h2 className="text-white font-semibold flex items-center gap-2">
          <Send size={16} className="text-green-400" /> Test Your Setup
        </h2>
        <p className="text-slate-400 text-xs">
          Send a test spike alert to verify your credentials are configured correctly.
          Make sure you've saved settings above first.
        </p>

        <div className="flex gap-3">
          <div className="relative flex-1">
            <select
              value={testChannel}
              onChange={e => setTestChannel(e.target.value as 'auto'|'sms'|'whatsapp'|'telegram')}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none appearance-none"
            >
              <option value="auto" className="bg-slate-800">Auto</option>
              <option value="telegram" className="bg-slate-800">Telegram (free)</option>
              <option value="whatsapp" className="bg-slate-800">WhatsApp</option>
              <option value="sms" className="bg-slate-800">SMS</option>
            </select>
            <ChevronDown size={14} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
          </div>
          <button
            onClick={sendTest}
            disabled={testing}
            className="flex items-center gap-2 bg-green-500/20 hover:bg-green-500/30 border border-green-500/40 text-green-400 px-5 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
          >
            {testing ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            {testing ? 'Sending…' : 'Send Test'}
          </button>
        </div>

        {testResult && (
          <div className={`flex items-start gap-2 p-3 rounded-xl text-sm ${
            testResult.success
              ? 'bg-green-500/10 border border-green-500/20 text-green-300'
              : 'bg-red-500/10 border border-red-500/20 text-red-300'
          }`}>
            {testResult.success ? <CheckCircle size={16} className="mt-0.5 flex-shrink-0" /> : <XCircle size={16} className="mt-0.5 flex-shrink-0" />}
            <span className="whitespace-pre-wrap text-xs">{testResult.message}</span>
          </div>
        )}

        {/* Provider setup links */}
        <div className="border-t border-white/5 pt-4 space-y-2">
          <div className="text-slate-500 text-xs font-medium mb-2">📋 Setup Guides</div>
          {[
            { name: 'Fast2SMS (Indian SMS, free)', url: 'https://www.fast2sms.com/', key: 'FAST2SMS_API_KEY' },
            { name: 'Twilio WhatsApp Sandbox (free test)', url: 'https://console.twilio.com/us1/develop/sms/try-it-out/whatsapp-learn', key: 'TWILIO_*' },
            { name: 'Meta WhatsApp Cloud API (1000 free/mo)', url: 'https://developers.facebook.com/docs/whatsapp/cloud-api/get-started', key: 'META_WA_*' },
          ].map(p => (
            <div key={p.name} className="flex items-center justify-between text-xs">
              <span className="text-slate-400">{p.name}</span>
              <div className="flex items-center gap-2">
                <code className="text-cyan-400 bg-white/5 px-1.5 py-0.5 rounded">{p.key}</code>
                <a href={p.url} target="_blank" rel="noreferrer"
                  className="text-blue-400 hover:text-blue-300 underline">Setup →</a>
              </div>
            </div>
          ))}
          <div className="text-slate-600 text-xs mt-2">
            Add these keys to <code className="text-slate-400">backend/.env</code> and restart the server.
          </div>
        </div>
      </div>
    </div>
  );
};
