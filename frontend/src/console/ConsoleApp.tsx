import React, { useEffect, useRef, useState } from 'react';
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
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { dashboardViews, site } from '../site/content';
import ConnectionDialog from './ConnectionDialog';
import ConsoleHeader from './ConsoleHeader';
import { ConsoleNav, ConsoleTabs, TABS, type NavTab } from './ConsoleNav';
import { useConsoleMotion } from './fx/useConsoleMotion';
import styles from './Console.module.css';

/** "/dashboard/investigation/<alert id>" -> tab "investigation" and the alert id. */
function parseConsolePath(path: string): { tab: NavTab; alertId?: string } {
  const [, tab, alertId] = path.split('/').filter(Boolean);
  if (!tab || !TABS.includes(tab as NavTab)) return { tab: 'dashboard' };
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
  const [needsKey, setNeedsKey] = useState(false);
  const [recordedAt, setRecordedAt] = useState<string | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  useConsoleMotion(mainRef);

  const label = dashboardViews.find((view) => view.tab === tab)?.short ?? 'Dashboard';
  useDocumentTitle(`${label} — ${site.name} dashboard`);

  // A new data source means new data: forget the open incident and recheck reachability.
  useEffect(() => {
    setCurrentIncident(null);
    setReachable(true);
    setNeedsKey(false);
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
    <div className={styles.console}>
      <ConsoleHeader onOpenConnection={() => setDialogOpen(true)} onReachable={setReachable} onNeedsKey={setNeedsKey} />
      <ConsoleTabs currentTab={tab} />
      <div className={styles.layout}>
        <ConsoleNav currentTab={tab} />
        <main id="main" ref={mainRef} tabIndex={-1} className={`${styles.main} console-main`}>
          {connection.mode === 'demo' ? (
            <div className={styles.banner}>
              <p className={styles.bannerText}>
                <span className={styles.bannerMark}>Rec</span>
                <span>
                  Recorded demo · real API answers for ten synthetic alerts
                  {recordedAt
                    ? ` · ${new Date(recordedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
                    : ''}
                </span>
              </p>
              <button type="button" className={styles.bannerButton} onClick={() => setDialogOpen(true)}>
                Connect a live backend →
              </button>
            </div>
          ) : null}
          {connection.mode === 'live' && !reachable ? (
            <div className={styles.banner} data-kind="offline">
              <p className={styles.bannerText}>
                <span className={styles.bannerMark}>Off</span>
                <span>
                  Cannot reach the backend at {describeBackend(connection)}. Start it (Codespaces, make dev or the
                  production stack) or use the recorded demo.
                </span>
              </p>
              <div className={styles.bannerActions}>
                <button type="button" className={styles.bannerButton} onClick={() => setConnection({ mode: 'demo' })}>
                  Use demo data
                </button>
                <button type="button" className={styles.bannerButton} onClick={() => setDialogOpen(true)}>
                  Settings
                </button>
              </div>
            </div>
          ) : null}
          {connection.mode === 'live' && reachable && needsKey ? (
            <div className={styles.banner} data-kind="offline">
              <p className={styles.bannerText}>
                <span className={styles.bannerMark}>Key</span>
                <span>
                  The backend at {describeBackend(connection)} needs an API key. Keys are not saved, so enter it again
                  after a reload.
                </span>
              </p>
              <button type="button" className={styles.bannerButton} onClick={() => setDialogOpen(true)}>
                Enter API key →
              </button>
            </div>
          ) : null}

          <div
            key={`${tab}|${connection.mode}|${connection.apiBase}|${connection.apiKey ? 'key' : ''}`}
            className={styles.page}
            data-page=""
          >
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
