import { useEffect, useState, useSyncExternalStore } from 'react';
import { site } from '../../site/content';
import { Link, useLocation } from '../../lib/router';
import { setScrollLocked } from '../../lib/scroll';
import { useActiveSection } from '../../lib/useActiveSection';
import Icon from '../ui/Icon';
import SectionLink from '../ui/SectionLink';
import styles from './Header.module.css';

type NavItem = { label: string; hash: string };

const NAV: NavItem[] = [
  { label: 'How it works', hash: '#how' },
  { label: 'Safeguards', hash: '#safeguards' },
  { label: 'Results', hash: '#results' },
  { label: 'Dashboard', hash: '#dashboard' },
  { label: 'Run it', hash: '#run' },
];

const SECTION_IDS = ['top', 'how', 'safeguards', 'results', 'dashboard', 'run'];

function subscribeScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
}

const useScrolled = () =>
  useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > 12,
    () => false,
  );

/** The project mark: agents orbiting a protected core. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="1.5 2.5" />
      <ellipse
        cx="16"
        cy="16"
        rx="10"
        ry="4.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.6"
        transform="rotate(-30 16 16)"
      />
      <circle cx="16" cy="16" r="3.2" fill="currentColor" />
      <circle cx="24.2" cy="11.2" r="1.6" fill="currentColor" />
      <circle cx="7.8" cy="20.8" r="1.6" fill="currentColor" fillOpacity="0.6" />
    </svg>
  );
}

export default function Header() {
  const { pathname } = useLocation();
  const active = useActiveSection(SECTION_IDS, pathname === '/');
  const scrolled = useScrolled();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return;
    setScrollLocked(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      setScrollLocked(false);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <>
      <header className={styles.header} data-scrolled={scrolled || menuOpen ? '' : undefined}>
        <nav className={`${styles.nav} container`} aria-label="Primary">
          <SectionLink to="#top" className={styles.brand} onNavigate={closeMenu} aria-label={`${site.name} — home`}>
            <BrandMark className={styles.mark} />
            <span>{site.shortName}</span>
          </SectionLink>

          <ul className={styles.list}>
            {NAV.map((item) => (
              <li key={item.hash}>
                <SectionLink
                  to={item.hash}
                  className={styles.link}
                  aria-current={active === item.hash.slice(1) ? 'true' : undefined}
                >
                  {item.label}
                </SectionLink>
              </li>
            ))}
          </ul>

          <div className={styles.end}>
            <a
              href={site.repo}
              className={styles.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Source code on GitHub"
            >
              <Icon name="github" />
            </a>
            <Link to="/dashboard" className={styles.cta}>
              Open dashboard
            </Link>
            <button
              type="button"
              className={styles.menuButton}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name={menuOpen ? 'close' : 'menu'} />
            </button>
          </div>
        </nav>
      </header>

      {/* Outside the header: its backdrop blur would otherwise trap this fixed overlay inside it. */}
      {menuOpen ? (
        <div id="site-menu" className={styles.menu}>
          <ul className={styles.menuList}>
            {NAV.map((item, index) => (
              <li key={item.hash} style={{ animationDelay: `${index * 0.04}s` }}>
                <SectionLink
                  to={item.hash}
                  className={styles.menuLink}
                  aria-current={active === item.hash.slice(1) ? 'true' : undefined}
                  onNavigate={closeMenu}
                >
                  {item.label}
                </SectionLink>
              </li>
            ))}
          </ul>
          <div className={styles.menuFoot}>
            <Link to="/dashboard" className={styles.cta} onClick={closeMenu}>
              Open dashboard
            </Link>
            <a href={site.repo} target="_blank" rel="noopener noreferrer">
              {site.repoLabel}
            </a>
          </div>
        </div>
      ) : null}
    </>
  );
}
