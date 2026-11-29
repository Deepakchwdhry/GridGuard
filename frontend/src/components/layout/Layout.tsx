import React from 'react';
import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';

interface LayoutProps { children: React.ReactNode; }

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();
  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden relative">
      {/* Animated aurora + grid background */}
      <div className="aurora-bg">
        <div className="aurora-blob w-[40rem] h-[40rem] bg-cyan-500 -top-40 -left-40" />
        <div className="aurora-blob w-[36rem] h-[36rem] bg-purple-600 top-1/3 -right-40" style={{ animationDelay: '-6s' }} />
        <div className="aurora-blob w-[30rem] h-[30rem] bg-blue-600 -bottom-40 left-1/3" style={{ animationDelay: '-12s' }} />
      </div>
      <Sidebar />
      <main className="flex-1 overflow-y-auto relative z-10">
        <div key={location.pathname} className="animate-page">
          {children}
        </div>
      </main>
    </div>
  );
};
