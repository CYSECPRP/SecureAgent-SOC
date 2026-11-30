import { useRef } from 'react';
import { dashboardViews, docs, footer, run, site, tabPath } from '../../site/content';
import { FLAG_IDS, useFlags } from '../../lib/flags';
import { gsap, MOTION_OK, useGSAP } from '../../lib/gsap';
import { Link } from '../../lib/router';
import { scrollToTarget } from '../../lib/scroll';
import { openTerminal } from '../../lib/terminal';
import Icon from '../ui/Icon';
import MagnifyText from '../ui/MagnifyText';
import Ridges from '../visuals/Ridges';
import styles from './Footer.module.css';

const YEAR = new Date().getFullYear();

export default function Footer() {
  const flags = useFlags();
  const stage = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const element = stage.current;
      if (!element) return;
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from(element.querySelectorAll('[data-char]'), {
          yPercent: 110,
          duration: 1.3,
          ease: 'power4.out',
          stagger: 0.045,
          scrollTrigger: {
            trigger: element,
            start: 'top 85%',
            once: true,
            // The footer outlives page changes, so refresh it after each page's own pins.
            refreshPriority: -1,
          },
        });
      });
    },
    { scope: stage },
  );

  return (
    <footer className={styles.footer}>
      <div ref={stage} className={styles.stage}>
        <Ridges variant="footer" className={styles.ridges} />
        <p className={styles.giant} aria-hidden="true">
          <MagnifyText text={site.shortName} decorative strength={0.18} reach={0.7} />
        </p>
      </div>

      <div className={styles.grid}>
        <div className={styles.brand}>
          <span className={styles.mark}>{site.monogram}</span>
          <p className={styles.line}>{footer.line}</p>
          <p className={styles.text}>{footer.text}</p>
        </div>

        <nav className={styles.column} aria-label="Dashboard">
          <p className={styles.index}>01</p>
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
          <p className={styles.index}>02</p>
          <h2 className={styles.heading}>Project</h2>
          <ul>
            <li>
              <a href={site.repo} target="_blank" rel="noopener noreferrer">
                Source code ↗
              </a>
            </li>
            {docs.slice(0, 4).map((doc) => (
              <li key={doc.href}>
                <a href={doc.href} target="_blank" rel="noopener noreferrer">
                  {doc.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <nav className={styles.column} aria-label="Run it">
          <p className={styles.index}>03</p>
          <h2 className={styles.heading}>Run it</h2>
          <ul>
            {run.options.map((option) => (
              <li key={option.label}>
                <a href={option.href} target="_blank" rel="noopener noreferrer">
                  {option.label} ↗
                </a>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => openTerminal('help')}>
                Open terminal
              </button>
            </li>
          </ul>
        </nav>

        <div className={styles.column}>
          <p className={styles.index}>04</p>
          <h2 className={styles.heading}>{site.location.city}</h2>
          <p>{site.location.university}</p>
          <p className={styles.coords}>{site.location.coords}</p>
        </div>
      </div>

      <div className={styles.bar}>
        <div className={styles.legal}>
          <p>
            © {YEAR} {site.name} · Group 12 · MIT License
          </p>
          <p>
            Site design —{' '}
            <a className={styles.credit} href={site.portfolio} target="_blank" rel="noopener noreferrer">
              Prajwal R P
            </a>{' '}
            · Big Shoulders Display, Geist · React, GSAP, WebGL
          </p>
        </div>
        <p className={styles.flags}>
          <Icon name="flag" /> {flags.length} / {FLAG_IDS.length} flags captured
        </p>
        <p className={styles.privacy}>No cookies · No trackers</p>
        <button type="button" className={styles.top} onClick={() => scrollToTarget(0)}>
          Back to top <Icon name="arrow-up" />
        </button>
      </div>
    </footer>
  );
}
