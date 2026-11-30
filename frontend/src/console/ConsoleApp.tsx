import React, { useEffect, useState } from 'react';
import { AlertTriangle, Database, Settings2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { MobileTabs, NavTab, Sidebar, menuItems } from '../components/Sidebar';
import { ConnectionDialog } from '../components/ConnectionDialog';
import { DashboardPage } from '../pages/DashboardPage';
import { AlertsPage } from '../pages/AlertsPage';
import { IncidentDetailsPage } from '../pages/IncidentDetailsPage';
import { RulesPage } from '../pages/RulesPage';
import { TopologyPage } from '../pages/TopologyPage';
import { LedgerPage } from '../pages/LedgerPage';
import { TriageResponse } from '../api/types';
import { socWebSocket } from '../api/websocket';
import { getCachedTriage, triageAlert } from '../api/client';
import { describeBackend, setConnection, useConnection } from '../api/connection';
import { loadSnapshot } from '../api/demo';
import { navigate } from '../lib/router';

const TABS = menuItems.map((item) => item.id);

/** "/dashboard/investigation/<alert id>" -> tab "investigation" and the alert id. */
function parseConsolePath(path: string): { tab: NavTab; alertId?: string } {
  const [, tab, alertId] = path.split('/').filter(Boolean);
  if (!tab) return { tab: 'dashboard' };
  if (!TABS.includes(tab as NavTab)) return { tab: 'dashboard' };
  return {
    tab: tab as NavTab,
    alertId: tab === 'investigation' && alertId ? decodeURIComponent(alertId) : undefined,
  };
}

/** The analyst dashboard (the team's Blue-Team console) under /dashboard. */
export const ConsoleApp: React.FC<{ path: string }> = ({ path }) => {
  const { tab, alertId } = parseConsolePath(path);
  const connection = useConnection();
  const [currentIncident, setCurrentIncident] = useState<TriageResponse | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reachable, setReachable] = useState(true);
  const [recordedAt, setRecordedAt] = useState<string | null>(null);

  useEffect(() => {
    const label = menuItems.find((item) => item.id === tab)?.short ?? 'Dashboard';
    document.title = `${label} | SecureAgent-SOC dashboard`;
  }, [tab]);

  // A new data source means new data: forget the open incident and recheck reachability.
  useEffect(() => {
    setCurrentIncident(null);
    setReachable(true);
    if (connection.mode === 'demo') {
      loadSnapshot()
        .then((snapshot) => setRecordedAt(snapshot.meta?.generated_at ?? null))
        .catch(() => setRecordedAt(null));
    }
  }, [connection]);

  useEffect(() => {
    const unsubscribe = socWebSocket.subscribe((event) => {
      if (event.type === 'TRIAGE_SWARM_UPDATED' && event.data?.alert_id) {
        setCurrentIncident((prev) => {
          if (!prev || prev.alert_id !== event.data.alert_id) return prev;
          return {
            ...prev,
            swarm_status: event.data.swarm_status || 'COMPLETED',
            critique_rounds: event.data.critique_rounds ?? prev.critique_rounds,
            critique_history: event.data.critique_history ?? prev.critique_history,
            swarm_stages: event.data.swarm_stages ?? prev.swarm_stages,
            swarm_timings: event.data.swarm_timings ?? prev.swarm_timings,
            xai_dag: event.data.xai_dag ?? prev.xai_dag,
          };
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // Shared links such as /dashboard/investigation/<alert id> open that incident.
  useEffect(() => {
    if (tab !== 'investigation' || !alertId || currentIncident?.alert_id === alertId) return;
    let active = true;
    getCachedTriage(alertId)
      .catch(() => triageAlert(alertId))
      .then((result) => {
        if (active) setCurrentIncident(result);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [tab, alertId, connection]);

  const handleSelectIncident = (triageData: TriageResponse) => {
    setCurrentIncident(triageData);
    navigate(`/dashboard/investigation/${encodeURIComponent(triageData.alert_id)}`);
  };

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col font-sans">
      <Navbar onOpenConnection={() => setDialogOpen(true)} onReachable={setReachable} />
      <MobileTabs currentTab={tab} />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar currentTab={tab} />
        <main className="flex-1 p-4 md:p-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
          {connection.mode === 'demo' && (
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
              <div className="flex items-start gap-2">
                <Database className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                <span>
                  <b>Recorded demo.</b> Every screen shows real answers from the SecureAgent-SOC API for ten synthetic
                  sample alerts
                  {recordedAt ? ` (recorded ${new Date(recordedAt).toLocaleDateString()})` : ''}. Nothing here changes
                  any data.
                </span>
              </div>
              <button
                onClick={() => setDialogOpen(true)}
                className="shrink-0 px-3 py-1.5 rounded-lg border border-amber-500/40 hover:bg-amber-900/40 font-semibold"
              >
                Connect a live backend
              </button>
            </div>
          )}
          {connection.mode === 'live' && !reachable && (
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-xs text-rose-200">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                <span>
                  Cannot reach the backend at <b>{describeBackend(connection)}</b>. Start it (Codespaces,{' '}
                  <code>make dev</code> or the production stack) or look at the recorded demo.
                </span>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => setConnection({ mode: 'demo' })}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 hover:bg-rose-500/30 font-semibold"
                >
                  Use demo data
                </button>
                <button
                  onClick={() => setDialogOpen(true)}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 flex items-center gap-1"
                >
                  <Settings2 className="w-3.5 h-3.5" /> Settings
                </button>
              </div>
            </div>
          )}

          <div key={`${connection.mode}|${connection.apiBase}|${connection.apiKey ? 'key' : ''}`}>
            {tab === 'dashboard' && <DashboardPage onNavigateToAlerts={() => navigate('/dashboard/alerts')} />}
            {tab === 'alerts' && <AlertsPage onSelectIncident={handleSelectIncident} />}
            {tab === 'investigation' && (
              <IncidentDetailsPage
                triageData={currentIncident}
                onUpdateIncident={setCurrentIncident}
                onBack={() => navigate('/dashboard/alerts')}
              />
            )}
            {tab === 'rules' && <RulesPage />}
            {tab === 'topology' && <TopologyPage />}
            {tab === 'ledger' && <LedgerPage />}
          </div>
        </main>
      </div>
      <ConnectionDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </div>
  );
};
