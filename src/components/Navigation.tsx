import React from 'react';
import { Shield, LayoutDashboard, Database, HeartPulse, LogOut } from 'lucide-react';
import { motion } from 'motion/react';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  isAdmin: boolean;
  onLogout: () => void;
  isExpired: boolean;
}

export default function Navigation({ activeTab, setActiveTab, isAdmin, onLogout, isExpired }: NavigationProps) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'logs', label: 'Track Patterns', icon: Database },
    { id: 'support', label: 'Emotional Aid', icon: HeartPulse },
  ];

  if (isAdmin) {
    tabs.push({ id: 'admin', label: 'Admin Panel', icon: Shield });
  }

  return (
    <nav className="border-b border-white/10 bg-black/40 backdrop-blur-xl sticky top-0 z-40">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2">
            <motion.div 
              initial={{ rotate: -20, scale: 0.8 }}
              animate={{ rotate: 0, scale: 1 }}
              className="w-8 h-8 bg-natural-moss rounded-full flex items-center justify-center shadow-sm"
            >
              <div className="w-4 h-4 border-2 border-white rounded-sm rotate-45" />
            </motion.div>
            <span className="font-serif font-bold text-xl tracking-tight text-natural-ink">Inside<span className="text-sm font-normal text-natural-clay italic ml-1 underline decoration-natural-sand decoration-2 underline-offset-4">Me</span></span>
          </div>

          <div className="hidden md:flex items-center space-x-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                disabled={isExpired && !isAdmin && tab.id !== 'dashboard'}
                className={`flex items-center px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all ${
                  activeTab === tab.id 
                    ? 'bg-natural-stone text-natural-ink shadow-sm' 
                    : 'text-natural-moss opacity-60 hover:opacity-100 hover:bg-natural-stone/50'
                } ${isExpired && !isAdmin && tab.id !== 'dashboard' ? 'opacity-30 cursor-not-allowed' : ''}`}
              >
                <tab.icon className="w-4 h-4 mr-2" />
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-4">
            <button 
              onClick={onLogout}
              className="p-2 text-white/40 hover:text-red-400 transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
