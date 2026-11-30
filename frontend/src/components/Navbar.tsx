import React, { useEffect, useState } from 'react';
import { Shield, Server, Lock, CheckCircle2, AlertCircle, Database, Radio, Settings2, ArrowLeft } from 'lucide-react';
import { getHealth, verifyLedger } from '../api/client';
import { HealthCheckResponse, LedgerVerification } from '../api/types';
import { describeBackend, useConnection } from '../api/connection';
import { Link } from '../lib/router';

const serviceNames: Record<string, string> = {
  postgresql: 'Database',
  redis: 'Cache & queues',
  qdrant: 'Vector memory',
};

const dotColor = (status?: string) =>
  status === 'healthy' ? 'bg-emerald-400' : status === 'degraded' ? 'bg-amber-400' : 'bg-rose-400';

interface NavbarProps {
  onOpenConnection: () => void;
  /** Called with false when the live backend cannot be reached. */
  onReachable?: (reachable: boolean) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenConnection, onReachable }) => {
  const connection = useConnection();
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [ledgerStatus, setLedgerStatus] = useState<LedgerVerification | null>(null);

  useEffect(() => {
    let active = true;
    setHealth(null);
    setLedgerStatus(null);
    const fetchStatuses = async () => {
      try {
        const h = await getHealth();
        if (!active) return;
        setHealth(h);
        onReachable?.(true);
      } catch {
        if (!active) return;
        setHealth(null);
        onReachable?.(false);
      }
      try {
        const l = await verifyLedger();
        if (active) setLedgerStatus(l);
      } catch {
        if (active) setLedgerStatus(null);
      }
    };

    fetchStatuses();
    const interval = setInterval(fetchStatuses, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [connection]);

  const isDemo = connection.mode === 'demo';

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md px-4 md:px-6 flex items-center justify-between gap-3 sticky top-0 z-50">
      {/* Brand: back to the project website */}
      <Link to="/" className="flex items-center gap-3 group min-w-0" title="Back to the project website">
        <div className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded-lg text-cyan-400">
          <Shield className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-base tracking-wider bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              SECUREAGENT-SOC
            </span>
            <span className="hidden lg:inline text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-400">
              Security Defense Console
            </span>
          </div>
          <p className="text-[11px] text-slate-400 flex items-center gap-1 group-hover:text-cyan-300 transition-colors">
            <ArrowLeft className="w-3 h-3" /> Project website
          </p>
        </div>
      </Link>

      <div className="flex items-center gap-2 md:gap-3 text-xs">
        {/* Service health from /api/v1/health */}
        {health &&
          Object.entries(health.services).map(([name, service]) => (
            <div
              key={name}
              title={service.details || `${name}: ${service.status}`}
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300"
            >
              <Server className="w-3.5 h-3.5 text-cyan-400" />
              <span>{serviceNames[name] || name}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${dotColor(service.status)}`} />
            </div>
          ))}

        {/* Cryptographic ledger badge from /api/v1/ledger/verify */}
        {ledgerStatus && (
          <div
            className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono text-[11px] ${
              ledgerStatus.is_valid
                ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-400 glow-emerald'
                : 'bg-rose-950/30 border-rose-500/40 text-rose-400'
            }`}
          >
            <Lock className="w-3 h-3" />
            <span>Audit log: {ledgerStatus.is_valid ? 'verified' : 'check failed'}</span>
            {ledgerStatus.is_valid ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
          </div>
        )}

        {/* Data source: recorded demo or live backend */}
        <button
          onClick={onOpenConnection}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-colors ${
            isDemo
              ? 'border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-900/40'
              : health
                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-900/40'
                : 'border-rose-500/40 bg-rose-950/30 text-rose-300 hover:bg-rose-900/40'
          }`}
          title="Choose the data source"
        >
          {isDemo ? <Database className="w-3.5 h-3.5" /> : <Radio className="w-3.5 h-3.5" />}
          <span>{isDemo ? 'Demo data' : health ? `Live · ${describeBackend(connection)}` : 'Live · offline'}</span>
          <Settings2 className="w-3.5 h-3.5 opacity-70" />
        </button>
      </div>
    </header>
  );
};
