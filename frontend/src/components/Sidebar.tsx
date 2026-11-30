import React from 'react';
import {
  LayoutDashboard,
  BellRing,
  GitGraph,
  ScrollText,
  Network,
  ShieldCheck,
  Flame,
} from 'lucide-react';

export type NavTab = 'dashboard' | 'alerts' | 'investigation' | 'rules' | 'topology' | 'ledger';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeAlertCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, activeAlertCount = 0 }) => {
  const redteamUrl = import.meta.env.VITE_REDTEAM_LAB_URL || 'http://localhost:8501';
  const menuItems = [
    { id: 'dashboard', label: 'Security Overview', icon: LayoutDashboard },
    { id: 'alerts', label: 'Live Security Alerts', icon: BellRing, badge: activeAlertCount > 0 ? activeAlertCount : undefined },
    { id: 'investigation', label: 'Incident Investigation & Flow', icon: GitGraph },
    { id: 'rules', label: 'Automated Detection Rules', icon: ScrollText },
    { id: 'topology', label: 'System Asset & Network Map', icon: Network },
    { id: 'ledger', label: 'Tamper-Proof Audit Log', icon: ShieldCheck },
  ];

  return (
    <aside className="w-64 border-r border-slate-800 bg-[#030712] p-4 flex flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)]">
      <div className="space-y-1">
        <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400 px-3 py-2">
          Monitoring &amp; Incident Response
        </div>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id as NavTab)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Red-Team Link Reminder */}
      <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/30 space-y-2">
        <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold">
          <Flame className="w-4 h-4" />
          <span>Security Attack Simulation Lab</span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Test defense responses against simulated attacks:
        </p>
        <a
          href={redteamUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-block text-xs text-rose-400 hover:underline font-mono"
        >
          {redteamUrl} &rarr;
        </a>
      </div>
    </aside>
  );
};

