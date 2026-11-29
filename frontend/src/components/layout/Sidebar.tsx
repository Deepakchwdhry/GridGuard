import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import {
  LayoutDashboard, Zap, Bell, Settings, LogOut, ChevronLeft,
  ChevronRight, Plug, TrendingUp, AlertTriangle, Building2,
  BarChart3, Lightbulb, Cpu, Menu, X, Activity, Play
} from 'lucide-react';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  plans?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: <LayoutDashboard size={18} /> },
  { label: 'Live Monitor', to: '/live', icon: <Activity size={18} /> },
  { label: 'Simulation', to: '/simulation', icon: <Play size={18} /> },
  { label: 'Devices', to: '/devices', icon: <Cpu size={18} /> },
  { label: 'Appliances', to: '/appliances', icon: <Plug size={18} />, plans: ['pro', 'enterprise'] },
  { label: 'Analytics', to: '/analytics', icon: <BarChart3 size={18} /> },
  { label: 'Forecast', to: '/forecast', icon: <TrendingUp size={18} />, plans: ['pro', 'enterprise'] },
  { label: 'Alerts', to: '/alerts', icon: <AlertTriangle size={18} /> },
  { label: 'Buildings', to: '/buildings', icon: <Building2 size={18} />, plans: ['enterprise'] },
  { label: 'Recommendations', to: '/recommendations', icon: <Lightbulb size={18} /> },
  { label: 'Notifications', to: '/notifications', icon: <Bell size={18} /> },
  { label: 'Settings', to: '/settings', icon: <Settings size={18} /> },
];

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const plan = user?.plan || 'basic';

  const filteredNav = NAV_ITEMS.filter(item => !item.plans || item.plans.includes(plan));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={`flex items-center gap-3 p-6 border-b border-white/10 ${collapsed ? 'justify-center px-4' : ''}`}>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center flex-shrink-0 animate-glow-pulse">
          <Zap size={18} className="text-white drop-shadow" />
        </div>
        {!collapsed && (
          <div>
            <span className="text-white font-bold text-lg tracking-tight">GridGuard</span>
            <div className="text-cyan-400 text-xs capitalize">{plan} Plan</div>
          </div>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {filteredNav.map((item, idx) => {
          const active = location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              style={{ animationDelay: `${idx * 40}ms` }}
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group animate-slide-in hover:translate-x-0.5
                ${active
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 shadow-[0_0_18px_rgba(6,182,212,0.25)]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
                }
                ${collapsed ? 'justify-center' : ''}
              `}
            >
              {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-cyan-400 shadow-[0_0_10px_#22d3ee] animate-fade-in" />}
              <span className={`flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${active ? 'text-cyan-400' : 'group-hover:text-cyan-400 transition-colors'}`}>
                {item.icon}
              </span>
              {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User + logout */}
      <div className={`p-4 border-t border-white/10 ${collapsed ? 'flex justify-center' : ''}`}>
        {!collapsed && (
          <div className="mb-3">
            <div className="text-white text-sm font-medium truncate">{user?.name}</div>
            <div className="text-slate-500 text-xs truncate">{user?.email}</div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`flex items-center gap-2 text-slate-400 hover:text-red-400 transition-colors text-sm
            ${collapsed ? '' : 'w-full px-2 py-1.5 rounded-lg hover:bg-red-500/10'}`}
        >
          <LogOut size={16} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 rounded-full bg-slate-700 border border-slate-600 items-center justify-center text-slate-400 hover:text-white transition-colors"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 w-10 h-10 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center text-white"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/60 z-40" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile sidebar */}
      <aside className={`lg:hidden fixed left-0 top-0 bottom-0 z-40 w-64 bg-slate-900 border-r border-white/10 relative transition-transform duration-300
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </aside>

      {/* Desktop sidebar */}
      <aside className={`hidden lg:flex flex-col flex-shrink-0 relative bg-slate-900/80 backdrop-blur-xl border-r border-white/10 transition-all duration-300
        ${collapsed ? 'w-16' : 'w-64'}`}>
        <SidebarContent />
      </aside>
    </>
  );
};
