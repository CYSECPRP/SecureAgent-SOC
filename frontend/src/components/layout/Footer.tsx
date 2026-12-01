import { dashboardViews, docs, footer, run, site, tabPath } from '../../site/content';
import { Link } from '../../lib/router';
import { scrollToTarget } from '../../lib/scroll';
import { openTerminal } from '../../lib/terminal';
import Icon from '../ui/Icon';
import { BrandMark } from './Header';
import styles from './Footer.module.css';

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.grid} container`}>
        <div className={styles.brand}>
          <p className={styles.name}>
            <BrandMark className={styles.mark} />
            {site.shortName}
          </p>
          <p className={styles.text}>{footer.text}</p>
          <button type="button" className={styles.terminal} onClick={() => openTerminal('help')}>
            <Icon name="terminal" /> Open the terminal
          </button>
        </div>

        <nav className={styles.column} aria-label="Dashboard">
          <h2 className={styles.heading}>Dashboard</h2>
          <ul>
            {dashboardViews.map((view) => (
              <li key={view.tab}>
                <Link to={tabPath(view.tab)}>{view.short}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className={styles.column} aria-label="Project">
          <h2 className={styles.heading}>Project</h2>
          <ul>
            <li>
              <a href={site.repo} target="_blank" rel="noopener noreferrer">
                Source code
              </a>
            </li>
            {docs.slice(0, 4).map((doc) => (
              <li key={doc.href}>
                <a href={doc.href} target="_blank" rel="noopener noreferrer">
                  {doc.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav className={styles.column} aria-label="Run it">
          <h2 className={styles.heading}>Run it</h2>
          <ul>
            {run.options.map((option) => (
              <li key={option.label}>
                <a href={option.href} target="_blank" rel="noopener noreferrer">
                  {option.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <p className={styles.wordmark} aria-hidden="true">
        {site.shortName}
      </p>

      <div className={`${styles.bar} container`}>
        <p>
          © {YEAR} {site.name} · Group 12 · MIT License
        </p>
        <p>
          Site design by{' '}
          <a className={styles.credit} href={site.portfolio} target="_blank" rel="noopener noreferrer">
            Prajwal R P
          </a>
        </p>
        <button type="button" className={styles.top} onClick={() => scrollToTarget(0)}>
          Back to top <Icon name="arrow-up" />
        </button>
      </div>
    </footer>
  );
}
