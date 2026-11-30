import React, { useEffect, useState } from 'react';
import { Shield, Activity, Lock, Cpu, Server, CheckCircle2, AlertCircle } from 'lucide-react';
import { getHealth, verifyLedger } from '../api/client';
import { HealthCheckResponse, LedgerVerification } from '../api/types';

export const Navbar: React.FC = () => {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [ledgerStatus, setLedgerStatus] = useState<LedgerVerification | null>(null);

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const h = await getHealth();
        setHealth(h);
      } catch (e) {
        console.warn('Health check failed', e);
      }

      try {
        const l = await verifyLedger();
        setLedgerStatus(l);
      } catch (e) {
        console.warn('Ledger verify failed', e);
      }
    };

    fetchStatuses();
    const interval = setInterval(fetchStatuses, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-50">
      {/* Brand & Project */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded-lg text-cyan-400">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-base tracking-wider bg-gradient-to-r from-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              SECUREAGENT-SOC
            </span>
            <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-400">
              Security Defense Console
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Security Governance &amp; Multi-Agent Investigation</p>
        </div>
      </div>

      {/* Live System Health Pills */}
      <div className="flex items-center gap-3 text-xs">
        {/* PostgreSQL Pill */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
          <Server className="w-3.5 h-3.5 text-cyan-400" />
          <span>Primary Database</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </div>

        {/* Qwen2.5:7B LLM Pill */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
          <Cpu className="w-3.5 h-3.5 text-purple-400" />
          <span>AI Reasoning Engine</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </div>

        {/* OPA Policy Pill */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
          <Activity className="w-3.5 h-3.5 text-amber-400" />
          <span>Security Policy Engine</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        </div>

        {/* Cryptographic Ledger Badge */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono text-[11px] ${
            ledgerStatus?.is_valid
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-400 glow-emerald'
              : 'bg-rose-950/30 border-rose-500/40 text-rose-400'
          }`}
        >
          <Lock className="w-3 h-3" />
          <span>Tamper-Proof Audit Log: {ledgerStatus?.is_valid ? 'Verified' : 'Checking'}</span>
          {ledgerStatus?.is_valid ? (
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          ) : (
            <AlertCircle className="w-3 h-3 text-rose-400" />
          )}
        </div>
      </div>
    </header>
  );
};

