import React, { useEffect, useState } from 'react';
import { Plus, Cpu, Wifi, WifiOff, Eye, Trash2, Copy, Check } from 'lucide-react';
import { devicesApi } from '../../api';
import type { Device } from '../../types';

export const DeviceList: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', device_type: 'esp32', location: '' });
  const [copied, setCopied] = useState<number | null>(null);

  const fetchDevices = async () => {
    try {
      const data = await devicesApi.list();
      setDevices(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDevices(); }, []);

  const addDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    await devicesApi.create(form);
    setShowAdd(false);
    setForm({ name: '', device_type: 'esp32', location: '' });
    fetchDevices();
  };

  const deleteDevice = async (id: number) => {
    if (!confirm('Deactivate this device?')) return;
    await devicesApi.delete(id);
    fetchDevices();
  };

  const copyKey = (id: number, key: string) => {
    navigator.clipboard.writeText(key);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">IoT Devices</h1>
          <p className="text-slate-400 text-sm mt-1">Manage your ESP32/ESP8266 monitoring units</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-400 px-4 py-2 rounded-xl text-sm font-medium transition-all">
          <Plus size={16} /> Add Device
        </button>
      </div>

      {/* Add device form */}
      {showAdd && (
        <form onSubmit={addDevice} className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 space-y-4">
          <h2 className="text-white font-semibold">Register New Device</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Device Name</label>
              <input required placeholder="e.g. Main Panel" value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-cyan-500/50" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Device Type</label>
              <select value={form.device_type} onChange={e => setForm(f => ({ ...f, device_type: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none">
                <option value="esp32">ESP32</option>
                <option value="esp8266">ESP8266 NodeMCU</option>
                <option value="virtual">Virtual (simulator)</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1 block">Location</label>
              <input placeholder="e.g. Living Room" value={form.location}
                onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-white text-sm focus:outline-none focus:border-cyan-500/50" />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="bg-cyan-500 hover:bg-cyan-400 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all">
              Register Device
            </button>
            <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white px-4 py-2 text-sm transition-colors">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Device list */}
      {devices.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-12 text-center">
          <Cpu size={48} className="text-slate-700 mx-auto mb-4" />
          <h3 className="text-white font-medium mb-2">No devices yet</h3>
          <p className="text-slate-500 text-sm">Register your first ESP32 or ESP8266 device to start monitoring.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {devices.map(device => (
            <div key={device.id} className="bg-white/[0.03] border border-white/10 hover:border-white/20 rounded-2xl p-5 transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${device.is_online ? 'bg-emerald-500/20' : 'bg-slate-700/50'}`}>
                    <Cpu size={18} className={device.is_online ? 'text-emerald-400' : 'text-slate-500'} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-medium">{device.name}</span>
                      {device.is_online
                        ? <span className="flex items-center gap-1 text-xs text-emerald-400"><Wifi size={12} /> Online</span>
                        : <span className="flex items-center gap-1 text-xs text-slate-500"><WifiOff size={12} /> Offline</span>}
                    </div>
                    <div className="text-slate-500 text-xs mt-0.5">
                      {device.device_type.toUpperCase()} · {device.location || 'No location'}
                      {device.last_seen && ` · Last seen: ${new Date(device.last_seen).toLocaleTimeString()}`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={() => copyKey(device.id, device.api_key)}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-cyan-400 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg transition-all">
                    {copied === device.id ? <><Check size={12} /> Copied</> : <><Copy size={12} /> API Key</>}
                  </button>
                  <button onClick={() => deleteDevice(device.id)}
                    className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition-all">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              {/* API key display */}
              <div className="mt-3 bg-black/20 rounded-lg px-3 py-2 font-mono text-xs text-slate-500 truncate">
                {device.api_key}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ESP32 Code snippet */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
        <h2 className="text-white font-semibold mb-3">ESP32 / ESP8266 Firmware Snippet</h2>
        <pre className="text-xs text-emerald-400 bg-black/30 rounded-xl p-4 overflow-x-auto font-mono leading-relaxed">{`// GridGuard ESP32 reading poster
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* API_URL = "http://your-server:8000/api/readings/ingest";
const char* API_KEY = "YOUR_DEVICE_API_KEY";

void postReading(float watts, float kwh, float voltage) {
  HTTPClient http;
  http.begin(API_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-API-Key", API_KEY);

  StaticJsonDocument<256> doc;
  doc["watts"]   = watts;
  doc["kwh"]     = kwh;
  doc["voltage"] = voltage;
  doc["current"] = watts / (voltage * 0.95);
  doc["power_factor"] = 0.95;

  String body;
  serializeJson(doc, body);
  http.POST(body);
  http.end();
}`}</pre>
      </div>
    </div>
  );
};
