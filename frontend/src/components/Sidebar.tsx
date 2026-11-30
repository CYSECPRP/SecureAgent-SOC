import React from 'react';
import { LayoutDashboard, BellRing, GitGraph, ScrollText, Network, ShieldCheck, Flame } from 'lucide-react';
import { Link } from '../lib/router';
import { useConnection } from '../api/connection';

export type NavTab = 'dashboard' | 'alerts' | 'investigation' | 'rules' | 'topology' | 'ledger';

export const menuItems: { id: NavTab; label: string; short: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Security Overview', short: 'Overview', icon: LayoutDashboard },
  { id: 'alerts', label: 'Live Security Alerts', short: 'Alerts', icon: BellRing },
  { id: 'investigation', label: 'Incident Investigation & Flow', short: 'Investigation', icon: GitGraph },
  { id: 'rules', label: 'Automated Detection Rules', short: 'Rules', icon: ScrollText },
  { id: 'topology', label: 'System Asset & Network Map', short: 'Network map', icon: Network },
  { id: 'ledger', label: 'Tamper-Proof Audit Log', short: 'Audit log', icon: ShieldCheck },
];

export const tabPath = (tab: NavTab) => (tab === 'dashboard' ? '/dashboard' : `/dashboard/${tab}`);

/** The lab runs on :8501 locally and on lab.<domain> behind the production Caddy server. */
const defaultLabUrl = () => {
  const { protocol, hostname, host } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:8501';
  return `${protocol}//lab.${host}`;
};

interface SidebarProps {
  currentTab: NavTab;
  activeAlertCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, activeAlertCount = 0 }) => {
  const connection = useConnection();
  const redteamUrl = import.meta.env.VITE_REDTEAM_LAB_URL || defaultLabUrl();
  const labAvailable = connection.mode === 'live' && connection.apiBase.startsWith('/');

  return (
    <aside className="hidden md:flex w-64 border-r border-slate-800 bg-[#030712] p-4 flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)]">
      <nav className="space-y-1" aria-label="Dashboard">
        <div className="text-[10px] uppercase font-mono tracking-wider text-slate-400 px-3 py-2">
          Monitoring &amp; Incident Response
        </div>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          const badge = item.id === 'alerts' && activeAlertCount > 0 ? activeAlertCount : undefined;
          return (
            <Link
              key={item.id}
              to={tabPath(item.id)}
              aria-current={isActive ? 'page' : undefined}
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
              {badge !== undefined && (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Red-Team Lab */}
      <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/30 space-y-2">
        <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold">
          <Flame className="w-4 h-4" />
          <span>Security Attack Simulation Lab</span>
        </div>
        {labAvailable ? (
          <>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Test defense responses against simulated attacks:
            </p>
            <a
              href={redteamUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block text-xs text-rose-400 hover:underline font-mono break-all"
            >
              {redteamUrl} &rarr;
            </a>
          </>
        ) : (
          <p className="text-[11px] text-slate-400 leading-relaxed">
            The Streamlit lab fires prompt injections, phishing, impossible network hops and alert floods at a running
            backend. It starts with the project in{' '}
            <a
              href="https://codespaces.new/CYSECPRP/SecureAgent-SOC?quickstart=1"
              target="_blank"
              rel="noreferrer"
              className="text-rose-400 hover:underline"
            >
              GitHub Codespaces
            </a>{' '}
            (port 8501).
          </p>
        )}
      </div>
    </aside>
  );
};

/** Tab strip shown instead of the sidebar on small screens. */
export const MobileTabs: React.FC<{ currentTab: NavTab }> = ({ currentTab }) => (
  <nav
    className="md:hidden flex gap-1 overflow-x-auto px-3 py-2 border-b border-slate-800 bg-slate-950/80"
    aria-label="Dashboard"
  >
    {menuItems.map((item) => {
      const Icon = item.icon;
      const isActive = currentTab === item.id;
      return (
        <Link
          key={item.id}
          to={tabPath(item.id)}
          aria-current={isActive ? 'page' : undefined}
          className={`flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium ${
            isActive
              ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
              : 'text-slate-400 border border-transparent'
          }`}
        >
          <Icon className="w-3.5 h-3.5" />
          {item.short}
        </Link>
      );
    })}
  </nav>
);
