import React, { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardPage } from './pages/DashboardPage';
import { AlertsPage } from './pages/AlertsPage';
import { IncidentDetailsPage } from './pages/IncidentDetailsPage';
import { RulesPage } from './pages/RulesPage';
import { TopologyPage } from './pages/TopologyPage';
import { LedgerPage } from './pages/LedgerPage';
import { TriageResponse } from './api/types';
import { socWebSocket } from './api/websocket';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [currentIncident, setCurrentIncident] = useState<TriageResponse | null>(null);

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

  const handleSelectIncident = (triageData: TriageResponse) => {
    setCurrentIncident(triageData);
    setCurrentTab('investigation');
  };

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col font-sans">
      <Navbar />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar currentTab={currentTab} onSelectTab={setCurrentTab} />
        <main className="flex-1 p-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
          {currentTab === 'dashboard' && (
            <DashboardPage onNavigateToAlerts={() => setCurrentTab('alerts')} />
          )}
          {currentTab === 'alerts' && (
            <AlertsPage onSelectIncident={handleSelectIncident} />
          )}
          {currentTab === 'investigation' && (
            <IncidentDetailsPage
              triageData={currentIncident}
              onUpdateIncident={setCurrentIncident}
              onBack={() => setCurrentTab('alerts')}
            />
          )}
          {currentTab === 'rules' && <RulesPage />}
          {currentTab === 'topology' && <TopologyPage />}
          {currentTab === 'ledger' && <LedgerPage />}
        </main>
      </div>
    </div>
  );
};

