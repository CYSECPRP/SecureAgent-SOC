import { useEffect, useState } from 'react';
import { getHealth, verifyLedger } from '../api/client';
import { describeBackend, useConnection } from '../api/connection';
import type { HealthCheckResponse, LedgerVerification } from '../api/types';
import { site } from '../site/content';
import { Link } from '../lib/router';
import Icon from '../components/ui/Icon';
import ScrambleText from '../components/ui/ScrambleText';
import styles from './Console.module.css';

const SERVICE_NAMES: Record<string, string> = {
  postgresql: 'Database',
  redis: 'Queues',
  qdrant: 'Memory',
};

type Props = {
  onOpenConnection: () => void;
  /** Called with false when the live backend cannot be reached. */
  onReachable?: (reachable: boolean) => void;
};

/** Top bar of the dashboard: back to the site, backend health, audit-log status and the data source. */
export default function ConsoleHeader({ onOpenConnection, onReachable }: Props) {
  const connection = useConnection();
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [ledger, setLedger] = useState<LedgerVerification | null>(null);

  useEffect(() => {
    let active = true;
    setHealth(null);
    setLedger(null);
    const refresh = async () => {
      try {
        const result = await getHealth();
        if (!active) return;
        setHealth(result);
        onReachable?.(true);
      } catch {
        if (!active) return;
        setHealth(null);
        onReachable?.(false);
      }
      try {
        const result = await verifyLedger();
        if (active) setLedger(result);
      } catch {
        if (active) setLedger(null);
      }
    };

    refresh();
    const interval = window.setInterval(refresh, 10000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [connection]);

  const demo = connection.mode === 'demo';
  const sourceLabel = demo ? 'Recorded demo' : health ? `Live · ${describeBackend(connection)}` : 'Live · offline';

  return (
    <header className={styles.header}>
      <Link to="/" className={styles.brand} title="Back to the project site">
        <span className={styles.mark}>{site.monogram}</span>
        <span className={styles.brandText}>
          <ScrambleText text={site.brand} highlight="." />
          <span className={styles.back}>
            <Icon name="arrow-left" /> Project site
          </span>
        </span>
      </Link>

      <div className={styles.status}>
        {health
          ? Object.entries(health.services).map(([name, service]) => (
              <span key={name} className={styles.service} title={service.details || `${name}: ${service.status}`}>
                <span
                  className={styles.dot}
                  data-state={
                    service.status === 'healthy' ? 'healthy' : service.status === 'degraded' ? 'degraded' : 'down'
                  }
                />
                {SERVICE_NAMES[name] ?? name}
              </span>
            ))
          : null}
        {ledger ? (
          <span className={styles.ledger} data-valid={ledger.is_valid ? 'true' : 'false'}>
            <Icon name={ledger.is_valid ? 'lock' : 'alert'} />
            Audit log {ledger.is_valid ? `verified · ${ledger.total_entries_verified}` : 'check failed'}
          </span>
        ) : null}
        <button
          type="button"
          className={styles.source}
          data-mode={demo ? 'demo' : health ? 'live' : 'offline'}
          onClick={onOpenConnection}
          title="Choose the data source"
        >
          <span className={styles.sourceDot} aria-hidden="true" />
          <span className={styles.sourceLabel}>{sourceLabel}</span>
          <Icon name="settings" />
        </button>
      </div>
    </header>
  );
}
