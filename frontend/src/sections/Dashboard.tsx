import { useEffect, useRef, useState } from 'react';
import { blob, dashboardViews, site, tabPath } from '../site/content';
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap';
import { useReducedMotion } from '../lib/media';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import SectionLabel from '../components/ui/SectionLabel';
import SplitText from '../components/ui/SplitText';
import DashboardCover from '../components/visuals/DashboardCover';
import styles from './Dashboard.module.css';

const CYCLE_MS = 4500;
const tabId = (index: number) => `dashboard-tab-${dashboardViews[index].tab}`;

export default function Dashboard() {
  const section = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const view = dashboardViews[active];
  const cycling = !held && !reduced;

  // Walk through the six views until the visitor points at or focuses the player.
  useEffect(() => {
    if (!cycling) return;
    const id = window.setTimeout(() => setActive((value) => (value + 1) % dashboardViews.length), CYCLE_MS);
    return () => window.clearTimeout(id);
  }, [cycling, active]);

  // The window starts tilted back and straightens as it scrolls in.
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo(
          '[data-dashboard-window]',
          { rotateX: 24, scale: 0.88, opacity: 0.4 },
          {
            rotateX: 0,
            scale: 1,
            opacity: 1,
            ease: 'none',
            scrollTrigger: { trigger: '[data-dashboard-stage]', start: 'top 92%', end: 'top 30%', scrub: 0.6 },
          },
        );
      });
    },
    { scope: section },
  );

  const select = (index: number, focus = false) => {
    setActive(index);
    if (focus) document.getElementById(tabId(index))?.focus();
  };

  return (
    <section id="dashboard" ref={section} className={styles.section} aria-labelledby="dashboard-title">
      <div className="container">
        <header className={styles.head}>
          <SectionLabel index="04" label="Dashboard" />
          <SplitText as="h2" id="dashboard-title" text="The analyst console" className={styles.title} />
          <p className={styles.lead}>
            Six views of the Blue-Team dashboard. Here they replay answers recorded from the real API; connect your own
            backend to watch it work live.
          </p>
        </header>

        <div
          className={styles.player}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHeld(false);
          }}
        >
          <div className={styles.tabs} role="tablist" aria-label="Dashboard views">
            {dashboardViews.map((item, index) => (
              <button
                key={item.tab}
                type="button"
                role="tab"
                id={tabId(index)}
                aria-selected={index === active}
                aria-controls="dashboard-panel"
                tabIndex={index === active ? 0 : -1}
                className={styles.tab}
                onClick={() => select(index)}
                onKeyDown={(event) => {
                  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
                  if (!step) return;
                  event.preventDefault();
                  select((index + step + dashboardViews.length) % dashboardViews.length, true);
                }}
              >
                {item.short}
                {index === active && cycling ? (
                  <span key={active} className={styles.progress} aria-hidden="true" />
                ) : null}
              </button>
            ))}
          </div>

          <div className={styles.stage} data-dashboard-stage="" aria-hidden="true">
            <div className={styles.window} data-dashboard-window="">
              <div className={styles.bar}>
                <span className={styles.dots}>
                  <i />
                  <i />
                  <i />
                </span>
                <span className={styles.url}>cysecprp.github.io/SecureAgent-SOC{tabPath(view.tab)}</span>
                <span className={styles.badge}>Recorded demo</span>
              </div>
              <div className={styles.app}>
                <div className={styles.side}>
                  <p className={styles.brand}>{site.shortName}</p>
                  {dashboardViews.map((item, index) => (
                    <span key={item.tab} className={styles.sideItem} data-active={index === active ? '' : undefined}>
                      {item.short}
                    </span>
                  ))}
                </div>
                <div className={styles.screen}>
                  <div key={view.tab} className={styles.page}>
                    <div className={styles.pageHead}>
                      <p className={styles.pageTitle}>{view.title}</p>
                      <span className={styles.pageType}>{view.type}</span>
                    </div>
                    <div className={styles.panel}>
                      <DashboardCover kind={view.cover} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            key={view.tab}
            id="dashboard-panel"
            role="tabpanel"
            aria-labelledby={tabId(active)}
            className={styles.details}
          >
            <div>
              <h3 className={styles.viewTitle}>{view.title}</h3>
              <p className={styles.summary}>{view.summary}</p>
              <ul className={styles.chips}>
                {view.chips.map((chip) => (
                  <li key={chip}>
                    <Chip>{chip}</Chip>
                  </li>
                ))}
              </ul>
            </div>
            <div className={styles.actions}>
              <Button to={tabPath(view.tab)} variant="solid" icon="arrow-up-right">
                Open {view.short.toLowerCase()}
              </Button>
              <Button href={blob(view.code)} external>
                View code
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
