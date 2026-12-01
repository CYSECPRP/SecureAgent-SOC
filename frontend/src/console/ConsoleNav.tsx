import { useLayoutEffect, useRef } from 'react';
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

/** Numbered index of the dashboard views; a marker slides to the open one. */
export function ConsoleNav({ currentTab }: { currentTab: NavTab }) {
  const connection = useConnection();
  const labUrl = import.meta.env.VITE_REDTEAM_LAB_URL || defaultLabUrl();
  const labAvailable = connection.mode === 'live' && connection.apiBase.startsWith('/');
  const listRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const marker = markerRef.current;
    if (!list || !marker) return;
    const place = () => {
      const active = list.querySelector<HTMLElement>('[aria-current="page"]');
      marker.style.opacity = active ? '1' : '0';
      if (!active) return;
      marker.style.transform = `translateY(${active.offsetTop}px)`;
      marker.style.height = `${active.offsetHeight}px`;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [currentTab]);

  return (
    <aside className={styles.sidebar}>
      <nav aria-label="Dashboard">
        <p className={styles.indexHead}>
          <span>Views</span>
          <span>{pad(dashboardViews.length)}</span>
        </p>
        <div ref={listRef} className={styles.navList}>
          <span ref={markerRef} className={styles.marker} aria-hidden="true" />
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
        </div>
      </nav>

      <div className={styles.labBox}>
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
