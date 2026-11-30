import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, Lock, Mail, Network, Server, ShieldAlert, Syringe } from 'lucide-react';
import { loadSnapshot, Snapshot } from '../api/demo';
import { Link } from '../lib/router';

const sourceLabel: Record<string, { label: string; icon: React.ElementType }> = {
  email: { label: 'Email', icon: Mail },
  lanl: { label: 'Auth log', icon: Network },
  suricata: { label: 'Network IDS', icon: ShieldAlert },
  wazuh: { label: 'Host log', icon: Server },
};

const severityStyle: Record<string, string> = {
  critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  high: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  medium: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  low: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
};

const actionLabel = (action?: string) => {
  if (!action) return 'Triaged';
  if (action.includes('AUTO_CLOSE')) return 'Auto-closed';
  if (action.includes('APPROVAL')) return 'Needs approval';
  if (action.includes('ESCALATE')) return 'Sent to analyst';
  return action.replace(/_/g, ' ').toLowerCase();
};

/** Hero card: a few recorded alerts and what SecureAgent-SOC decided, straight from the demo data. */
export const DemoPreview: React.FC = () => {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadSnapshot()
      .then(setSnapshot)
      .catch(() => setFailed(true));
  }, []);

  if (failed) return null;

  const injections = new Set<string>(
    (snapshot?.ingest ?? []).filter((item: any) => item.is_injection_detected).map((item: any) => item.id),
  );
  const alerts = (snapshot?.alerts ?? []).slice(0, 5);
  const ledger = snapshot?.ledger_verify;

  return (
    <div className="relative rounded-2xl border border-slate-800 bg-slate-950/80 shadow-2xl shadow-cyan-500/10 backdrop-blur overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/60">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
          <span className="ml-2 text-[11px] font-mono text-slate-400">secureagent-soc / alerts</span>
        </div>
        <span className="flex items-center gap-1 text-[10px] font-mono text-amber-300">
          <Database className="w-3 h-3" /> recorded from the real API
        </span>
      </div>

      <ul className="divide-y divide-slate-800/80" aria-label="Sample alerts and verdicts">
        {snapshot === null
          ? Array.from({ length: 5 }).map((_, index) => (
              <li key={index} className="h-14 px-4 flex items-center">
                <div className="h-3 w-full rounded bg-slate-800/70 motion-safe:animate-pulse" />
              </li>
            ))
          : alerts.map((alert: any) => {
              const source = sourceLabel[alert.source] ?? {
                label: alert.source,
                icon: Server,
              };
              const SourceIcon = source.icon;
              const triage = snapshot.triage[alert.id];
              const taint = Number(alert.taint_score) || 0;
              return (
                <li key={alert.id} className="px-4 py-2.5 flex items-center gap-3">
                  <SourceIcon className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-200">{source.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded border font-mono uppercase ${severityStyle[alert.severity] ?? severityStyle.low}`}
                      >
                        {alert.severity}
                      </span>
                      {injections.has(alert.id) && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded border font-mono bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/40 flex items-center gap-1">
                          <Syringe className="w-3 h-3" /> injection contained
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div
                        className="h-1.5 w-24 rounded-full bg-slate-800 overflow-hidden"
                        title={`Taint score ${taint.toFixed(2)}`}
                      >
                        <div
                          className={`h-full ${taint >= 0.6 ? 'bg-rose-400' : taint >= 0.4 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                          style={{ width: `${Math.max(4, taint * 100)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">taint {taint.toFixed(2)}</span>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-300 text-right shrink-0">
                    {actionLabel(triage?.autonomy_evaluation?.action)}
                  </span>
                </li>
              );
            })}
      </ul>

      <div className="grid grid-cols-3 border-t border-slate-800 text-center">
        <div className="py-3">
          <div className="text-lg font-bold text-white">{snapshot ? snapshot.alerts.length : '–'}</div>
          <div className="text-[10px] text-slate-400">alerts triaged</div>
        </div>
        <div className="py-3 border-x border-slate-800">
          <div className="text-lg font-bold text-fuchsia-300">{snapshot ? injections.size : '–'}</div>
          <div className="text-[10px] text-slate-400">
            {injections.size === 1 ? 'injection caught' : 'injections caught'}
          </div>
        </div>
        <div className="py-3">
          <div className="text-lg font-bold text-emerald-300 flex items-center justify-center gap-1">
            {ledger ? (
              <>
                {ledger.is_valid ? <CheckCircle2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                {ledger.total_entries_verified}
              </>
            ) : (
              '–'
            )}
          </div>
          <div className="text-[10px] text-slate-400">signed log entries verified</div>
        </div>
      </div>

      <Link
        to="/dashboard"
        className="block text-center text-xs font-semibold py-2.5 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 border-t border-slate-800"
      >
        Open the full dashboard &rarr;
      </Link>
    </div>
  );
};
