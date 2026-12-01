import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Lock,
  ShieldAlert,
  Terminal,
  type LucideIcon,
} from 'lucide-react';
import { getAlerts, getAlertsCount, verifyLedger } from '../api/client';
import { Alert, LedgerVerification } from '../api/types';
import { socWebSocket } from '../api/websocket';
import { useConnection } from '../api/connection';
import AgentCore from '../components/visuals/agent-core/AgentCore';
import type { CoreHandle } from '../components/visuals/agent-core/agents';
import NumberTicker from '../console/fx/NumberTicker';
import Sparkline from '../console/fx/Sparkline';
import { useDemoReplay, type FeedEvent } from '../console/fx/useDemoReplay';
import styles from '../console/Overview.module.css';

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

const FEED_LABELS: Record<FeedEvent['kind'], string> = {
  ingest: 'Ingest',
  shield: 'SC1',
  verdict: 'Verdict',
  ledger: 'Ledger',
  live: 'Event',
};

const riskLevel = (taint: number) => (taint >= 0.8 ? 'critical' : taint >= 0.4 ? 'high' : 'low');

type KpiProps = {
  label: string;
  icon: LucideIcon;
  value: number;
  decimals?: number;
  badge?: string;
  note: string;
  children?: React.ReactNode;
};

function Kpi({ label, icon: Icon, value, decimals, badge, note, children }: KpiProps) {
  return (
    <article className={styles.kpi} data-spot="">
      <header className={styles.kpiHead}>
        <span>{label}</span>
        <span className={styles.kpiIcon}>
          <Icon />
        </span>
      </header>
      <div className={styles.kpiRow}>
        <NumberTicker value={value} decimals={decimals} className={styles.kpiValue} />
        {badge ? <span className={styles.kpiBadge}>{badge}</span> : null}
      </div>
      <div className={styles.kpiVisual}>{children}</div>
      <p className={styles.kpiNote}>{note}</p>
    </article>
  );
}

const cssVars = (vars: Record<string, string | number>) => vars as React.CSSProperties;

export const DashboardPage: React.FC<{ onNavigateToAlerts: () => void }> = ({ onNavigateToAlerts }) => {
  const [totalAlerts, setTotalAlerts] = useState<number>(0);
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
  const [ledgerStatus, setLedgerStatus] = useState<LedgerVerification | null>(null);
  const [liveEvents, setLiveEvents] = useState<FeedEvent[]>([]);
  const connection = useConnection();
  const demo = connection.mode === 'demo';
  const core = useRef<CoreHandle>(null);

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

    let id = 0;
    const unsubscribe = socWebSocket.subscribe((event) => {
      id += 1;
      const detail = JSON.stringify(event.data || event.payload || {}).slice(0, 90);
      setLiveEvents((prev) => [
        { id, kind: 'live' as const, time: new Date().toLocaleTimeString('en-GB'), text: `${event.type}: ${detail}` },
        ...prev.slice(0, 19),
      ]);
      core.current?.spawn(/BLOCK|TAINT|REJECT|QUARANTIN/i.test(event.type) ? 'tainted' : 'clean');
    });

    return () => {
      clearInterval(interval);
      unsubscribe();
    };
  }, []);

  // In demo mode the recorded run replays as a stream and drives the agent core.
  const onReplay = useCallback((event: FeedEvent) => {
    if (event.kind === 'shield') core.current?.spawn('tainted');
    else if (event.kind === 'verdict') core.current?.spawn('clean');
  }, []);
  const replay = useDemoReplay(demo, onReplay);
  const feed = demo ? replay : liveEvents;

  const taints = useMemo(
    () =>
      [...recentAlerts]
        .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
        .map((alert) => alert.taint_score),
    [recentAlerts],
  );
  const highTaintCount = recentAlerts.filter((a) => a.taint_score >= 0.4).length;
  const ledgerTotal = ledgerStatus?.total_entries_verified || 0;

  return (
    <div className={styles.overview}>
      <section className={styles.hero} data-spot="">
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>
            <span className={styles.liveDot} aria-hidden="true" />
            Automated defense active
          </p>
          <h1 className={`${styles.title} text-gradient`}>Security Operations Center</h1>
          <p className={styles.lead}>
            Specialist agents triage every alert while five verification methods and three security controls keep each
            verdict grounded, contained and signed into the audit log.
          </p>
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={onNavigateToAlerts}>
              View security alerts
              <ArrowRight />
            </button>
            <span className={styles.mode}>{demo ? 'Replaying the recorded run' : 'Live backend'}</span>
          </div>
        </div>
        <div className={styles.core}>
          <AgentCore ref={core} variant="compact" autoSpawn={false} />
        </div>
      </section>

      <div className={styles.kpis}>
        <Kpi
          label="Monitored security events"
          icon={Layers}
          value={totalAlerts}
          note="Host logs, network traffic, email and authentication"
        >
          <Sparkline values={taints} max={1} />
        </Kpi>
        <Kpi
          label="Untrusted inputs isolated"
          icon={Flame}
          value={highTaintCount}
          badge="SC1"
          note="Alerts with taint τ ≥ 0.40, contained by the input shield"
        >
          <div className={styles.bars} aria-hidden="true">
            {taints.map((taint, index) => (
              <span
                key={index}
                className={styles.bar}
                data-hot={taint >= 0.4 ? '' : undefined}
                style={cssVars({ height: `${Math.max(8, taint * 100)}%`, '--i': index })}
              />
            ))}
          </div>
        </Kpi>
        <Kpi
          label="Evidence grounding target"
          icon={CheckCircle2}
          value={1}
          decimals={2}
          badge="N1 + N2"
          note="Verdicts may cite only verified evidence"
        >
          <div className={styles.ringWrap}>
            <svg className={styles.ring} viewBox="0 0 44 44" aria-hidden="true">
              <circle cx="22" cy="22" r="18" pathLength={1} className={styles.ringTrack} />
              <circle
                cx="22"
                cy="22"
                r="18"
                pathLength={1}
                className={styles.ringValue}
                style={cssVars({ '--value': 1 })}
              />
            </svg>
            Every claim checked
          </div>
        </Kpi>
        <Kpi
          label="Signed audit records"
          icon={Lock}
          value={ledgerTotal}
          badge={ledgerStatus?.is_valid ? 'Verified' : 'Checking'}
          note={ledgerStatus?.is_valid ? 'Hash-chained and Ed25519-signed' : 'Verifying the chain…'}
        >
          <div className={styles.chain} aria-hidden="true">
            {Array.from({ length: Math.min(ledgerTotal, 18) }, (_, index) => (
              <span key={index} className={styles.link} style={cssVars({ '--i': index })} />
            ))}
          </div>
        </Kpi>
      </div>

      <div className={styles.columns}>
        <section className={styles.panel} data-spot="">
          <div className={styles.panelHead}>
            <h2>
              <ShieldAlert />
              Recent security events
            </h2>
            <span className={styles.panelMeta}>Latest {Math.min(5, recentAlerts.length)}</span>
          </div>
          <ul className={styles.events} data-stagger="">
            {recentAlerts.slice(0, 5).map((alert) => (
              <li key={alert.id} className={styles.event}>
                <div>
                  <p className={styles.eventSource}>
                    {formatSource(alert.source)}
                    <span className={styles.sev} data-sev={alert.severity}>
                      {alert.severity}
                    </span>
                  </p>
                  <p className={styles.eventRoute}>
                    {alert.source_ip || 'External origin'} →{' '}
                    {alert.destination_ip || alert.hostname || 'Internal asset'}
                  </p>
                </div>
                <div className={styles.risk}>
                  <span>τ {alert.taint_score.toFixed(2)}</span>
                  <span className={styles.riskBar}>
                    <span
                      className={styles.riskFill}
                      data-level={riskLevel(alert.taint_score)}
                      style={{ width: `${Math.max(4, alert.taint_score * 100)}%` }}
                    />
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className={styles.more} onClick={onNavigateToAlerts}>
            View all security alerts <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>

        <section className={styles.panel} data-spot="">
          <div className={styles.panelHead}>
            <h2>
              <Terminal />
              Activity feed
            </h2>
            <span className={styles.panelMeta}>
              <span className={styles.metaDot} data-live={demo ? undefined : ''} />
              {demo ? 'Replay · recorded run' : 'Live'}
            </span>
          </div>
          <ol className={styles.feed}>
            {feed.length === 0 ? (
              <li className={styles.feedEmpty}>
                {demo ? 'Starting the replay…' : 'Waiting for real-time security events…'}
              </li>
            ) : (
              feed.map((event) => (
                <li key={event.id} className={styles.feedItem} data-kind={event.kind}>
                  <span className={styles.feedTime}>{event.time}</span>
                  <span className={styles.feedKind}>{FEED_LABELS[event.kind]}</span>
                  <span className={styles.feedText}>{event.text}</span>
                </li>
              ))
            )}
          </ol>
          <p className={styles.feedFoot}>
            <Clock />
            {demo
              ? 'A loop of the recorded run. Connect a live backend for the real stream.'
              : 'Falls back to polling if the live stream disconnects.'}
          </p>
        </section>
      </div>
    </div>
  );
};
