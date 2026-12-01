import React, { useEffect, useState } from 'react';
import { ShieldAlert, Flame, CheckCircle2, Clock, Terminal, Activity, Layers, Lock } from 'lucide-react';
import { MetricCard } from '../components/MetricCard';
import { getAlerts, getAlertsCount, verifyLedger } from '../api/client';
import { Alert, LedgerVerification } from '../api/types';
import { socWebSocket } from '../api/websocket';
import { useConnection } from '../api/connection';

const formatSource = (source: string) => {
  switch (source?.toLowerCase()) {
    case 'wazuh':
      return 'Host Logs';
    case 'suricata':
      return 'Network Traffic';
    case 'email':
      return 'Email';
    case 'lanl':
      return 'Auth Logs';
    default:
      return source ? source.toUpperCase() : 'Security Log';
  }
};

export const DashboardPage: React.FC<{ onNavigateToAlerts: () => void }> = ({ onNavigateToAlerts }) => {
  const [totalAlerts, setTotalAlerts] = useState<number>(0);
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
  const [ledgerStatus, setLedgerStatus] = useState<LedgerVerification | null>(null);
  const [liveEvents, setLiveEvents] = useState<string[]>([]);
  const connection = useConnection();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const count = await getAlertsCount();
        setTotalAlerts(count);
        const alerts = await getAlerts(10);
        setRecentAlerts(alerts);
        const l = await verifyLedger();
        setLedgerStatus(l);
      } catch (e) {
        console.warn('Dashboard fetch error', e);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 6000);

    const unsubscribe = socWebSocket.subscribe((event) => {
      const timestamp = new Date().toLocaleTimeString();
      setLiveEvents((prev) => [
        `[${timestamp}] ${event.type}: ${JSON.stringify(event.data || event.payload || {}).slice(0, 90)}...`,
        ...prev.slice(0, 19),
      ]);
    });

    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, []);

  const highTaintCount = recentAlerts.filter((a) => a.taint_score >= 0.4).length;

  return (
    <div className="space-y-6">
      {/* Top Welcome & Mission Banner */}
      <div className="p-6 rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-slate-900 via-slate-900/80 to-cyan-950/20 backdrop-blur-md flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Security Operations Center</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              Automated Defense Active
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            AI Defense Agent Team protected by 5 Core Defense Safeguards: Network Asset Verification, Two-Way Critique
            Review, Real-Time Guardrail Watchdog, Tamper-Proof Audit Log, and Automated Detection Rules.
          </p>
        </div>
        <button
          onClick={onNavigateToAlerts}
          className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs tracking-wider transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20 shrink-0"
        >
          <Activity className="w-4 h-4" />
          <span>View Security Alerts</span>
        </button>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Monitored Security Events"
          value={totalAlerts.toLocaleString()}
          subtext="Host Logs, Network Traffic, Email & Auth"
          icon={Layers}
          variant="cyan"
        />
        <MetricCard
          title="Suspicious Untrusted Inputs"
          value={`${highTaintCount} Active`}
          subtext="Filtered by Input Security Policies"
          icon={Flame}
          variant="amber"
          badge="INPUT SHIELD ACTIVE"
        />
        <MetricCard
          title="Evidence Grounding Target"
          value="1.00"
          subtext="Verdicts may cite only verified evidence; each incident shows its own score"
          icon={CheckCircle2}
          variant="emerald"
          badge="N1 + N2 CHECKS"
        />
        <MetricCard
          title="Tamper-Proof Audit Records"
          value={ledgerStatus?.total_entries_verified || 0}
          subtext={ledgerStatus?.is_valid ? 'Cryptographically Sealed & Verified' : 'Verifying...'}
          icon={Lock}
          variant="purple"
          badge={ledgerStatus?.is_valid ? 'AUDIT VERIFIED' : 'CHECKING'}
        />
      </div>

      {/* Two-Column Lower View: Recent Alerts & Live Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Ingested Alerts */}
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/40 backdrop-blur-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-cyan-400" />
                <span>Recent Security Event Feed</span>
              </h2>
              <span className="text-xs text-slate-400 font-mono">Latest 5 Events</span>
            </div>
            <div className="divide-y divide-slate-800/60 mt-2">
              {recentAlerts.slice(0, 5).map((alert) => (
                <div key={alert.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-cyan-300 font-bold">
                        {formatSource(alert.source)}
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-mono ${
                          alert.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-400'
                            : alert.severity === 'high'
                              ? 'bg-amber-500/20 text-amber-400'
                              : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {alert.severity.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-slate-400 font-mono text-[11px]">
                      {alert.source_ip || 'External Origin'} &rarr;{' '}
                      {alert.destination_ip || alert.hostname || 'Internal Asset'}
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-xs text-amber-400">Risk Score: {alert.taint_score.toFixed(2)}</div>
                    <div className="text-[10px] text-slate-400">{new Date(alert.created_at).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={onNavigateToAlerts}
            className="w-full mt-4 py-2 text-center text-xs text-cyan-400 hover:text-cyan-300 bg-cyan-950/30 hover:bg-cyan-950/60 border border-cyan-500/20 rounded-lg font-mono transition-colors"
          >
            View All Security Alerts &rarr;
          </button>
        </div>

        {/* Real-Time Telemetry & Agent Stream */}
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/40 backdrop-blur-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>Live Real-Time Activity Feed</span>
              </h2>
              {connection.mode === 'demo' ? (
                <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>RECORDED DEMO</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>LIVE CONNECTED</span>
                </div>
              )}
            </div>
            <div className="mt-3 bg-slate-950/80 p-3 rounded-lg border border-slate-800/80 font-mono text-[11px] h-[220px] overflow-y-auto space-y-1.5 text-slate-300">
              {liveEvents.length === 0 ? (
                <div className="text-slate-400 text-center py-12">
                  {connection.mode === 'demo'
                    ? 'Live events stream here when a live backend is connected.'
                    : 'Waiting for real-time security events...'}
                </div>
              ) : (
                liveEvents.map((ev, i) => (
                  <div key={i} className="leading-snug text-slate-300 border-l-2 border-cyan-500/40 pl-2">
                    {ev}
                  </div>
                ))
              )}
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mt-3 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Automatic fallback to background polling enabled if live stream disconnects.</span>
          </p>
        </div>
      </div>
    </div>
  );
};
