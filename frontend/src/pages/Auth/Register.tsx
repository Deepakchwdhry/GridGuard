import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, Mail, Lock, User, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { authApi } from '../../api';
import { useAuthStore } from '../../store/authStore';

const PLANS = [
  { id: 'basic', label: 'Basic', price: 'Free', desc: '1 device, daily analytics' },
  { id: 'pro', label: 'Pro', price: '₹200/mo', desc: 'Multi-appliance, AI anomaly detection' },
  { id: 'enterprise', label: 'Enterprise', price: 'Custom', desc: 'Multi-building, advanced AI' },
];

export const Register: React.FC = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '', plan: 'basic' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const data = await authApi.register(form.name, form.email, form.password, form.plan);
      setAuth(data.access_token, data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative">
      <div className="aurora-bg">
        <div className="aurora-blob w-[32rem] h-[32rem] bg-cyan-500 top-0 left-1/4" />
        <div className="aurora-blob w-[28rem] h-[28rem] bg-purple-600 bottom-0 right-1/4" style={{ animationDelay: '-8s' }} />
      </div>
      <div className="w-full max-w-md relative z-10 animate-fade-in-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 mb-4 shadow-lg shadow-cyan-500/25 animate-glow-pulse">
            <Zap size={28} className="text-white" />
          </div>
          <h1 className="text-white text-2xl font-bold">Create Account</h1>
          <p className="text-slate-400 text-sm mt-1">Start monitoring your energy today</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 gradient-border bg-white/[0.05] border border-white/10 rounded-2xl p-6 backdrop-blur-2xl shadow-2xl shadow-black/40 animate-fade-in-up delay-3">
          {/* Plan selector */}
          <div>
            <label className="text-slate-400 text-sm font-medium mb-2 block">Choose Plan</label>
            <div className="grid grid-cols-3 gap-2">
              {PLANS.map(p => (
                <button key={p.id} type="button"
                  onClick={() => setForm(f => ({ ...f, plan: p.id }))}
                  className={`p-3 rounded-xl border text-center transition-all
                    ${form.plan === p.id
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'}`}>
                  <div className="font-semibold text-sm">{p.label}</div>
                  <div className="text-xs mt-0.5 opacity-75">{p.price}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="text-slate-400 text-sm font-medium mb-2 block">Full Name</label>
            <div className="relative">
              <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input type="text" placeholder="Rahul Sharma" required
                value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white placeholder-slate-600 glow-input" />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="text-slate-400 text-sm font-medium mb-2 block">Email</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input type="email" placeholder="you@example.com" required
                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white placeholder-slate-600 glow-input" />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="text-slate-400 text-sm font-medium mb-2 block">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input type={showPass ? 'text' : 'password'} placeholder="Min 8 characters" required minLength={6}
                value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-10 py-3 text-white placeholder-slate-600 glow-input" />
              <button type="button" onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>}

          <button type="submit" disabled={loading}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:-translate-y-0.5 active:translate-y-0">
            {loading ? <Loader2 size={18} className="animate-spin" /> : <>Create Account <ArrowRight size={18} /></>}
          </button>
        </form>

        <p className="text-center text-slate-500 text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-cyan-400 hover:text-cyan-300 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  );
};
