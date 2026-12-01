import { useConnection } from '../api/connection';
import { dashboardViews, site, tabPath, type DashboardView } from '../site/content';
import { pad } from '../lib/format';
import { Link } from '../lib/router';
import Icon from '../components/ui/Icon';
import styles from './Console.module.css';

export type NavTab = DashboardView['tab'];
export const TABS: NavTab[] = dashboardViews.map((view) => view.tab);

/** The lab runs on :8501 locally and on lab.<domain> behind the production Caddy server. */
const defaultLabUrl = () => {
  const { protocol, hostname, host } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:8501';
  return `${protocol}//lab.${host}`;
};

/** Numbered index of the dashboard views, styled like the project site's hero index. */
export function ConsoleNav({ currentTab }: { currentTab: NavTab }) {
  const connection = useConnection();
  const labUrl = import.meta.env.VITE_REDTEAM_LAB_URL || defaultLabUrl();
  const labAvailable = connection.mode === 'live' && connection.apiBase.startsWith('/');

  return (
    <aside className={styles.sidebar}>
      <nav aria-label="Dashboard">
        <p className={styles.indexHead}>
          <span>Index</span>
          <span>{pad(dashboardViews.length)} views</span>
        </p>
        <ul>
          {dashboardViews.map((view, index) => (
            <li key={view.tab}>
              <Link
                to={tabPath(view.tab)}
                className={styles.navLink}
                aria-current={currentTab === view.tab ? 'page' : undefined}
              >
                <span>
                  <span className={styles.navNum}>{pad(index + 1)}</span>
                  {view.short}
                </span>
                <Icon name="arrow-right" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.labBox}>
        <span className={styles.plus} data-pos="tl" aria-hidden="true">
          +
        </span>
        <span className={styles.plus} data-pos="br" aria-hidden="true">
          +
        </span>
        <p className={styles.labTitle}>Red-team lab</p>
        {labAvailable ? (
          <>
            <p className={styles.labText}>Fire simulated attacks at this backend and watch the guardrails respond.</p>
            <a className={styles.labLink} href={labUrl} target="_blank" rel="noopener noreferrer">
              Open the lab ↗
            </a>
          </>
        ) : (
          <>
            <p className={styles.labText}>
              Prompt injections, phishing, impossible hops and alert floods against a running backend. It starts with
              the project in Codespaces (port 8501).
            </p>
            <a
              className={styles.labLink}
              href={`${site.repo}/blob/main/redteam_lab/app.py`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Lab source ↗
            </a>
          </>
        )}
      </div>
    </aside>
  );
}

/** Tab strip shown instead of the index on small screens. */
export function ConsoleTabs({ currentTab }: { currentTab: NavTab }) {
  return (
    <nav className={styles.tabs} aria-label="Dashboard">
      {dashboardViews.map((view, index) => (
        <Link
          key={view.tab}
          to={tabPath(view.tab)}
          className={styles.tab}
          aria-current={currentTab === view.tab ? 'page' : undefined}
        >
          <span className={styles.navNum}>{pad(index + 1)}</span>
          {view.short}
        </Link>
      ))}
    </nav>
  );
}
