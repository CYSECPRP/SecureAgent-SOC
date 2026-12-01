import React, { useEffect, useState } from 'react';
import { BellRing, Filter, Play, Flame, Search, ExternalLink, CheckCircle2, AlertTriangle } from 'lucide-react';
import { getAlerts, triageAlert } from '../api/client';
import { Alert, TriageResponse } from '../api/types';

interface AlertsPageProps {
  onSelectIncident: (triageData: TriageResponse) => void;
}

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

export const AlertsPage: React.FC<AlertsPageProps> = ({ onSelectIncident }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filterSource, setFilterSource] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isTriaging, setIsTriaging] = useState<string | null>(null);

  const fetchAlerts = async () => {
    try {
      const data = await getAlerts(100);
      setAlerts(data);
    } catch (e) {
      console.warn('Failed to fetch alerts', e);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleTriage = async (alertId: string) => {
    setIsTriaging(alertId);
    try {
      const res = await triageAlert(alertId);
      onSelectIncident(res);
    } catch (e: any) {
      alert(`Triage failed: ${e?.response?.data?.detail || e.message}`);
    } finally {
      setIsTriaging(null);
    }
  };

  const filteredAlerts = alerts.filter((a) => {
    const matchesSource = filterSource === 'all' || a.source.toLowerCase() === filterSource.toLowerCase();
    const matchesSearch =
      searchQuery === '' ||
      a.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.source_ip && a.source_ip.includes(searchQuery)) ||
      (a.destination_ip && a.destination_ip.includes(searchQuery)) ||
      (a.hostname && a.hostname.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSource && matchesSearch;
  });

  return (
    <div className="space-y-5">
      {/* Page Title & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <BellRing className="w-5 h-5 text-cyan-400" />
            <span>Security Alerts &amp; Incoming Feeds</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time feed with content isolation and continuous untrusted input risk scoring
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search IP address, computer, alert ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-400 focus:outline-none focus:border-cyan-500/50 w-56 font-sans"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-900 p-1 border border-slate-800 rounded-lg text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
            {[
              { id: 'all', label: 'All Feeds' },
              { id: 'wazuh', label: 'Host Logs' },
              { id: 'suricata', label: 'Network Traffic' },
              { id: 'email', label: 'Email' },
              { id: 'lanl', label: 'Auth Logs' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setFilterSource(item.id)}
                className={`px-2.5 py-1 rounded-md font-sans text-[11px] transition-colors ${
                  filterSource === item.id
                    ? 'bg-cyan-500/20 text-cyan-400 font-bold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Alerts Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/40 backdrop-blur-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-sans">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 text-[11px] uppercase tracking-wider font-mono">
              <tr>
                <th className="py-3 px-4">Alert ID</th>
                <th className="py-3 px-4">Log Source</th>
                <th className="py-3 px-4">Severity Level</th>
                <th className="py-3 px-4">Suspicion Score</th>
                <th className="py-3 px-4">Origin &rarr; Destination</th>
                <th className="py-3 px-4">Received Time</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400 font-sans">
                    No alerts match current search or filters.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-bold font-mono text-slate-200">{alert.id.slice(0, 12)}...</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold text-[10px] font-mono">
                        {formatSource(alert.source)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        data-sev={alert.severity}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                          alert.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                            : alert.severity === 'high'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                              : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {alert.severity.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full ${
                              alert.taint_score >= 0.8
                                ? 'bg-rose-500'
                                : alert.taint_score >= 0.4
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                            }`}
                            style={{ width: `${alert.taint_score * 100}%` }}
                          />
                        </div>
                        <span
                          className={
                            alert.taint_score >= 0.4 ? 'text-amber-400 font-bold font-mono' : 'text-slate-400 font-mono'
                          }
                        >
                          {alert.taint_score.toFixed(2)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {alert.source_ip || 'External Origin'} &rarr;{' '}
                      {alert.destination_ip || alert.hostname || 'Internal Asset'}
                    </td>
                    <td className="py-3 px-4 text-slate-400">{new Date(alert.created_at).toLocaleTimeString()}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleTriage(alert.id)}
                        disabled={isTriaging === alert.id}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 font-semibold text-xs tracking-wider transition-all flex items-center gap-1.5 ml-auto disabled:opacity-50"
                      >
                        <Play className="w-3.5 h-3.5 fill-cyan-400" />
                        <span>{isTriaging === alert.id ? 'Investigating...' : 'Investigate Incident'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
