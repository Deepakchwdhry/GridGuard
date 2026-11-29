import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';
import { authApi } from '../../api';
import { useAuthStore } from '../../store/authStore';

const DEMO_USERS = [
  { label: 'Basic Demo', email: 'basic@gridguard.demo', plan: 'basic', color: 'text-cyan-400' },
  { label: 'Pro Demo', email: 'pro@gridguard.demo', plan: 'pro', color: 'text-purple-400' },
  { label: 'Enterprise Demo', email: 'enterprise@gridguard.demo', plan: 'enterprise', color: 'text-amber-400' },
];

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const data = await authApi.login(email, password);
      setAuth(data.access_token, data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('demo1234');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      {/* Background glow */}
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
          <h1 className="text-white text-3xl font-bold">GridGuard</h1>
          <p className="text-slate-400 text-sm mt-1">Monitor. Analyse. Save.</p>
        </div>

        {/* Demo shortcuts */}
        <div className="mb-6">
          <p className="text-slate-500 text-xs text-center mb-3">Quick access with demo accounts:</p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_USERS.map(d => (
              <button key={d.email} onClick={() => fillDemo(d.email)}
                className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl p-2.5 transition-all text-center hover:-translate-y-0.5 hover:shadow-lg hover:shadow-cyan-500/10">
                <div className={`text-xs font-semibold ${d.color}`}>{d.label}</div>
                <div className="text-slate-600 text-xs mt-0.5 capitalize">{d.plan}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="gradient-border bg-white/[0.05] border border-white/10 rounded-2xl p-6 backdrop-blur-2xl shadow-2xl shadow-black/40 animate-fade-in-up delay-3">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-slate-400 text-sm font-medium mb-2 block">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="email" placeholder="you@example.com" required
                  value={email} onChange={e => setEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-white placeholder-slate-600 glow-input" />
              </div>
            </div>

            <div>
              <label className="text-slate-400 text-sm font-medium mb-2 block">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type={showPass ? 'text' : 'password'} placeholder="••••••••" required
                  value={password} onChange={e => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-10 py-3 text-white placeholder-slate-600 glow-input" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>}

            <button type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:-translate-y-0.5 active:translate-y-0 animate-gradient-shift">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <>Sign In <ArrowRight size={18} /></>}
            </button>
          </form>
        </div>

        <p className="text-center text-slate-500 text-sm mt-5">
          No account?{' '}
          <Link to="/register" className="text-cyan-400 hover:text-cyan-300 font-medium">Create one free</Link>
        </p>
      </div>
    </div>
  );
};
