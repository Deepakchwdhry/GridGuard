import React from 'react';
import { useInView } from '../../hooks/useInView';
import { AnimatedNumber } from '../../components/ui/AnimatedNumber';
import { Link } from 'react-router-dom';
import { Zap, Shield, TrendingUp, Cpu, Bell, Building2, BarChart3, ChevronRight, CheckCircle, Star, PhoneCall, Send, Radar, DoorOpen } from 'lucide-react';

const Reveal: React.FC<{ delay?: number; className?: string; children: React.ReactNode }> = ({ delay = 0, className = '', children }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${inView ? 'in-view' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
};

const PowerWave: React.FC = () => (
  <svg viewBox="0 0 1200 120" preserveAspectRatio="none" className="w-full h-24 opacity-80" aria-hidden="true">
    <defs>
      <linearGradient id="waveGrad" x1="0" x2="1">
        <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
        <stop offset="30%" stopColor="#06b6d4" />
        <stop offset="70%" stopColor="#8b5cf6" />
        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d="M0 60 L180 60 L210 60 L230 15 L260 105 L285 30 L305 60 L520 60 L550 60 L570 20 L600 100 L625 35 L645 60 L860 60 L890 60 L910 18 L940 102 L965 32 L985 60 L1200 60"
      fill="none" stroke="url(#waveGrad)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      strokeDasharray="60 40" style={{ animation: 'dashFlow 3s linear infinite', filter: 'drop-shadow(0 0 6px #22d3ee)' }} />
    <path d="M0 60 L180 60 L210 60 L230 15 L260 105 L285 30 L305 60 L520 60 L550 60 L570 20 L600 100 L625 35 L645 60 L860 60 L890 60 L910 18 L940 102 L965 32 L985 60 L1200 60"
      fill="none" stroke="url(#waveGrad)" strokeWidth="1" opacity="0.35" />
  </svg>
);

const StatCounter: React.FC<{ end: number; decimals?: number; prefix?: string; suffix: string; label: string }> = ({ end, decimals = 0, prefix = '', suffix, label }) => {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  return (
    <div ref={ref} className="text-center">
      <div className="text-3xl font-black text-gradient-animated">
        <AnimatedNumber value={inView ? end : 0} decimals={decimals} prefix={prefix} suffix={suffix} duration={1600} />
      </div>
      <div className="text-slate-500 text-sm mt-1">{label}</div>
    </div>
  );
};

const Feature = ({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) => (
  <div className="group hover-lift bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-cyan-500/30 rounded-2xl p-6 transition-all duration-300">
    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
      <span className="text-cyan-400">{icon}</span>
    </div>
    <h3 className="text-white font-semibold mb-2">{title}</h3>
    <p className="text-slate-400 text-sm leading-relaxed">{desc}</p>
  </div>
);

const PlanCard = ({ name, price, desc, features, color, cta }: any) => (
  <div className={`relative rounded-2xl border p-6 flex flex-col ${color === 'pro' ? 'bg-gradient-to-b from-purple-500/15 to-blue-500/10 border-purple-500/40 scale-105' : 'bg-white/[0.03] border-white/10'}`}>
    {color === 'pro' && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-500 to-blue-500 text-white text-xs font-bold px-4 py-1 rounded-full">MOST POPULAR</div>}
    <div className="mb-4">
      <div className="text-white font-bold text-xl">{name}</div>
      <div className="text-slate-400 text-sm mt-1">{desc}</div>
    </div>
    <div className="mb-6">
      <div className="text-4xl font-bold text-white">{price}</div>
      {price !== 'Free' && price !== 'Custom' && <div className="text-slate-500 text-sm">/month</div>}
    </div>
    <ul className="space-y-3 flex-1 mb-6">
      {features.map((f: string) => (
        <li key={f} className="flex items-start gap-2 text-sm text-slate-300">
          <CheckCircle size={16} className="text-emerald-400 flex-shrink-0 mt-0.5" /> {f}
        </li>
      ))}
    </ul>
    <Link to="/register" className={`w-full text-center py-3 rounded-xl font-semibold text-sm transition-all
      ${color === 'pro' ? 'bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-400 hover:to-blue-400 text-white shadow-lg shadow-purple-500/25'
        : 'bg-white/10 hover:bg-white/20 text-white border border-white/10'}`}>
      {cta}
    </Link>
  </div>
);

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-white relative overflow-x-hidden">
      {/* Background effects */}
      <div className="aurora-bg">
        <div className="aurora-blob w-[36rem] h-[36rem] bg-cyan-500 -top-32 left-1/4" />
        <div className="aurora-blob w-[34rem] h-[34rem] bg-blue-600 top-1/3 right-0" style={{ animationDelay: '-6s' }} />
        <div className="aurora-blob w-[28rem] h-[28rem] bg-purple-600 bottom-0 left-1/3" style={{ animationDelay: '-12s' }} />
      </div>

      {/* Nav */}
      <nav className="border-b border-white/5 backdrop-blur-xl bg-slate-950/80 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center animate-glow-pulse">
              <Zap size={18} className="text-white" />
            </div>
            <div>
              <span className="text-white font-bold text-lg">GridGuard</span>
              <div className="text-cyan-400 text-xs leading-none">Monitor. Analyse. Save.</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-slate-300 hover:text-white text-sm font-medium transition-colors px-4 py-2">Sign In</Link>
            <Link to="/register" className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-cyan-500/25">
              Get Started →
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative max-w-7xl mx-auto px-6 pt-20 pb-16 text-center">
        {/* Floating glowing orbs */}
        <div className="absolute top-10 left-[8%] w-24 h-24 rounded-full bg-gradient-to-br from-cyan-400/60 to-blue-600/10 blur-xl animate-float pointer-events-none" />
        <div className="absolute top-40 right-[10%] w-32 h-32 rounded-full bg-gradient-to-br from-purple-500/50 to-blue-500/10 blur-xl animate-float-slow pointer-events-none" />
        <div className="absolute bottom-24 left-[18%] w-16 h-16 rounded-full bg-gradient-to-br from-emerald-400/50 to-cyan-500/10 blur-lg animate-float pointer-events-none" style={{ animationDelay: '-3s' }} />
        <div className="absolute top-1/2 right-[22%] w-48 h-48 rounded-full border border-cyan-500/20 animate-spin-slow pointer-events-none" style={{ borderTopColor: 'rgba(34,211,238,0.7)' }} />
        <div className="relative inline-flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/30 rounded-full px-4 py-2 text-cyan-400 text-sm font-medium mb-8 animate-fade-in-up">
          <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"/><span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"/></span>
          AI-Powered Energy Intelligence Platform
        </div>
        <h1 className="relative text-5xl sm:text-7xl font-black mb-6 leading-tight animate-fade-in-up delay-2">
          Stop Wasting
          <span className="text-gradient-animated"> Electricity.</span>
          <br />Start Saving.
        </h1>
        <p className="relative text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed animate-fade-in-up delay-4">
          GridGuard combines IoT sensors, AI anomaly detection and consumption forecasting to help households, offices and enterprises cut electricity bills by up to 30%.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10 animate-fade-in-up delay-5">
          <Link to="/register" className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold px-8 py-4 rounded-2xl text-lg transition-all shadow-2xl shadow-cyan-500/30 hover:scale-105 animate-glow-pulse">
            Start Monitoring Free <ChevronRight size={20} />
          </Link>
          <Link to="/login" className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold px-8 py-4 rounded-2xl text-lg transition-all">
            View Demo
          </Link>
        </div>

        {/* Power wave */}
        <div className="relative max-w-4xl mx-auto mb-10 animate-fade-in delay-6"><PowerWave /></div>

        {/* Stats */}
        <div className="relative grid grid-cols-3 gap-6 max-w-2xl mx-auto">
          <StatCounter end={30} suffix="%" label="Average Bill Savings" />
          <StatCounter end={1} prefix="< " suffix="s" label="Anomaly Detection" />
          <StatCounter end={24} suffix="/7" label="AI Monitoring" />
        </div>
      </section>

      {/* Headline features */}
      <section className="relative max-w-7xl mx-auto px-6 py-16">
        <Reveal className="text-center mb-12">
          <div className="inline-block text-xs font-bold tracking-widest text-cyan-400 mb-3">TWO THINGS GRIDGUARD DOES BEST</div>
          <h2 className="text-3xl sm:text-4xl font-bold">Catch waste <span className="text-gradient-animated">before the bill does</span></h2>
        </Reveal>
        <div className="grid lg:grid-cols-2 gap-6">
          <Reveal>
            <div className="gradient-border h-full bg-white/[0.04] backdrop-blur-xl rounded-2xl p-8 hover-lift">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/30 to-red-500/20 flex items-center justify-center mb-5 animate-glow-pulse">
                <TrendingUp size={26} className="text-amber-400" />
              </div>
              <h3 className="text-2xl font-bold mb-3">AI detects unusual high-usage days</h3>
              <p className="text-slate-400 leading-relaxed">
                An Isolation Forest model learns your normal daily pattern and flags days that spike far above it, so a faulty appliance or a forgotten load shows up the same day, not on next month's bill.
              </p>
              <div className="mt-6 flex items-end gap-1.5 h-16">
                {[30, 38, 34, 42, 36, 95, 40, 35, 44].map((h, i) => (
                  <div key={i} className={`flex-1 rounded-t ${h > 90 ? 'bg-gradient-to-t from-red-500 to-amber-400 animate-pulse' : 'bg-gradient-to-t from-cyan-600/60 to-cyan-400/60'}`} style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={150}>
            <div className="gradient-border h-full bg-white/[0.04] backdrop-blur-xl rounded-2xl p-8 hover-lift">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500/30 to-cyan-500/20 flex items-center justify-center mb-5 animate-glow-pulse">
                <Radar size={26} className="text-purple-300" />
              </div>
              <h3 className="text-2xl font-bold mb-3">Room empty but AC / appliance ON? You hear about it instantly.</h3>
              <p className="text-slate-400 leading-relaxed">
                The HLK-LD2410C presence sensor tells GridGuard when nobody is in the room. If the AC or another appliance is still drawing power, you get an instant Telegram alert and a voice call.
              </p>
              <div className="mt-6 flex items-center gap-3 text-sm flex-wrap">
                <span className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2"><DoorOpen size={16} className="text-slate-300" /> Room empty</span>
                <ChevronRight size={16} className="text-cyan-400 animate-pulse" />
                <span className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2"><Zap size={16} className="text-amber-400" /> AC ON</span>
                <ChevronRight size={16} className="text-cyan-400 animate-pulse" />
                <span className="flex items-center gap-2 bg-sky-500/10 border border-sky-500/30 rounded-xl px-3 py-2 text-sky-300"><Send size={16} /> Telegram</span>
                <span className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 text-emerald-300"><PhoneCall size={16} /> Voice call</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section className="relative max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">Everything you need to master your energy</h2>
          <p className="text-slate-400">From real-time monitoring to AI-powered forecasting</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <Reveal delay={0}><Feature icon={<Cpu size={22} />} title="IoT Device Integration" desc="Connect ESP32 / ESP8266 devices with SCT-013 current sensors and HLK-LD2410 presence sensors via our REST API." /></Reveal>
          <Reveal delay={100}><Feature icon={<Bell size={22} />} title="Real-Time Anomaly Detection" desc="Isolation Forest AI detects unusual consumption spikes and fires instant alerts before they become costly problems." /></Reveal>
          <Reveal delay={200}><Feature icon={<TrendingUp size={22} />} title="7–30 Day Forecasting" desc="Random Forest model predicts next month's consumption and cost so you can plan and budget with confidence." /></Reveal>
          <Reveal delay={300}><Feature icon={<BarChart3 size={22} />} title="Appliance-Level Analytics" desc="Know exactly how much each AC, fridge, or washing machine costs. Identify the top energy hogs instantly." /></Reveal>
          <Reveal delay={400}><Feature icon={<Building2 size={22} />} title="Multi-Building Management" desc="Enterprise-grade dashboard for colleges, hospitals and offices. Monitor floors, zones and departments from one screen." /></Reveal>
          <Reveal delay={500}><Feature icon={<Shield size={22} />} title="Occupancy Correlation" desc="Detect energy waste in unoccupied rooms. Cross-reference HLK-LD2410 presence data with consumption readings." /></Reveal>
        </div>
      </section>

      {/* Plans */}
      <section className="relative max-w-6xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">Choose the right plan</h2>
          <p className="text-slate-400">Scale from a single home to an entire campus</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 items-start">
          <PlanCard name="Basic" price="Free" desc="Perfect for households" color="basic" cta="Get Started Free"
            features={['1 IoT device', 'Daily kWh & cost tracking', 'Bill spike detection', 'Basic AI recommendations', 'Historical reports', 'Weekly trends']} />
          <PlanCard name="Pro" price="₹200" desc="Appliance-level intelligence" color="pro" cta="Start Pro Trial"
            features={['Up to 5 devices', 'Per-appliance monitoring', 'Hourly anomaly detection', '7-day consumption forecast', 'Occupancy correlation', 'Advanced recommendations', 'Wastage estimation']} />
          <PlanCard name="Enterprise" price="Custom" desc="For organizations" color="enterprise" cta="Contact Sales"
            features={['Unlimited buildings & devices', 'Real-time anomaly detection', '30-day forecasting', 'Role-based access control', 'Multi-building dashboard', 'Custom automated reports', 'API access']} />
        </div>
      </section>

      {/* CTA */}
      <section className="relative max-w-4xl mx-auto px-6 py-16 text-center">
        <div className="bg-gradient-to-r from-cyan-500/10 via-blue-600/10 to-purple-500/10 border border-white/10 rounded-3xl p-12">
          <Zap size={48} className="text-cyan-400 mx-auto mb-6" />
          <h2 className="text-4xl font-bold mb-4">Ready to cut your electricity bill?</h2>
          <p className="text-slate-400 mb-8 text-lg">Join households and enterprises saving up to 30% on electricity costs with GridGuard's AI monitoring.</p>
          <Link to="/register" className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold px-10 py-4 rounded-2xl text-lg transition-all shadow-2xl shadow-cyan-500/30 hover:scale-105">
            Start for Free → <ChevronRight size={20} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-white/5 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-cyan-400" />
            <span className="text-slate-400 text-sm">GridGuard © 2026 · Monitor. Analyse. Save.</span>
          </div>
          <div className="flex gap-6 text-slate-500 text-sm">
            <Link to="/login" className="hover:text-white transition-colors">Login</Link>
            <Link to="/register" className="hover:text-white transition-colors">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
