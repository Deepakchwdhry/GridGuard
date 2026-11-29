import React from 'react';
import { useAuthStore } from '../../store/authStore';
import { User, Mail, Shield, CreditCard, Zap, Settings as SettingsIcon } from 'lucide-react';

export const Settings: React.FC = () => {
  const { user } = useAuthStore();

  const PLAN_DETAILS: Record<string, any> = {
    basic: { label: 'Basic Plan', color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/30', fee: 'Free', devices: 1 },
    pro: { label: 'Pro Plan', color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/30', fee: '₹200/mo', devices: 5 },
    enterprise: { label: 'Enterprise Plan', color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30', fee: 'Custom', devices: 'Unlimited' },
  };
  const plan = PLAN_DETAILS[user?.plan || 'basic'];

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 text-sm mt-1">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <User size={18} className="text-cyan-400" />
          <h2 className="text-white font-semibold">Profile</h2>
        </div>
        <div className="flex items-center gap-4 mb-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <div className="text-white text-lg font-semibold">{user?.name}</div>
            <div className="text-slate-400 text-sm flex items-center gap-2 mt-0.5">
              <Mail size={12} /> {user?.email}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Shield size={12} className="text-slate-500" />
              <span className="text-slate-500 text-xs capitalize">{user?.role}</span>
            </div>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          {[
            { label: 'Full Name', value: user?.name },
            { label: 'Email', value: user?.email },
            { label: 'Role', value: user?.role },
            { label: 'Account ID', value: `#${user?.id}` },
          ].map(f => (
            <div key={f.label}>
              <div className="text-slate-500 text-xs mb-1">{f.label}</div>
              <div className="text-white bg-white/5 border border-white/10 rounded-xl px-3 py-2 capitalize">{f.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Subscription */}
      <div className={`border rounded-2xl p-6 ${plan.bg}`}>
        <div className="flex items-center gap-3 mb-4">
          <CreditCard size={18} className={plan.color} />
          <h2 className="text-white font-semibold">Subscription</h2>
        </div>
        <div className="flex items-start justify-between">
          <div>
            <div className={`text-xl font-bold ${plan.color}`}>{plan.label}</div>
            <div className="text-slate-400 text-sm mt-1">{plan.fee} · Up to {plan.devices} device{plan.devices !== 1 ? 's' : ''}</div>
          </div>
          <span className={`text-xs px-3 py-1 rounded-full font-medium ${plan.bg} ${plan.color}`}>Active</span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
          {[
            { label: 'Plan', value: (user?.plan || 'basic').toUpperCase() },
            { label: 'Status', value: 'Active' },
            { label: 'Member Since', value: user?.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—' },
          ].map(f => (
            <div key={f.label} className="bg-black/20 rounded-xl px-3 py-2">
              <div className="text-slate-500 text-xs">{f.label}</div>
              <div className="text-white font-medium mt-0.5">{f.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Plan comparison */}
      <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <Zap size={18} className="text-amber-400" />
          <h2 className="text-white font-semibold">Compare Plans</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-500">
                <th className="text-left pb-3 pr-4">Feature</th>
                <th className="text-center pb-3 px-4 text-cyan-400">Basic</th>
                <th className="text-center pb-3 px-4 text-purple-400">Pro</th>
                <th className="text-center pb-3 px-4 text-amber-400">Enterprise</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {[
                ['Devices', '1', '5', 'Unlimited'],
                ['Appliance Monitoring', '❌', '✅', '✅'],
                ['Anomaly Detection', 'Daily', 'Hourly', 'Real-time'],
                ['Forecasting', '❌', '7 days', '30 days'],
                ['Multi-Building', '❌', '❌', '✅'],
                ['Monthly Fee', 'Free', '₹200', 'Custom'],
              ].map(([feature, ...vals]) => (
                <tr key={feature}>
                  <td className="py-3 pr-4 text-slate-400">{feature}</td>
                  {vals.map((v, i) => (
                    <td key={i} className={`py-3 px-4 text-center ${['text-cyan-300', 'text-purple-300', 'text-amber-300'][i]}`}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
