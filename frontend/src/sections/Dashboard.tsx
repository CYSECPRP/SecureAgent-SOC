import { useRef } from 'react';
import { dashboardViews, blob, tabPath, type DashboardView } from '../site/content';
import { pad } from '../lib/format';
import { gsap, useGSAP } from '../lib/gsap';
import { useTilt } from '../lib/interactions';
import { Link } from '../lib/router';
import Button from '../components/ui/Button';
import Chip from '../components/ui/Chip';
import Icon from '../components/ui/Icon';
import MagnifyText from '../components/ui/MagnifyText';
import SectionLabel from '../components/ui/SectionLabel';
import SplitText from '../components/ui/SplitText';
import DashboardCover from '../components/visuals/DashboardCover';
import styles from './Dashboard.module.css';

function ViewCard({ view, index }: { view: DashboardView; index: number }) {
  const tilt = useTilt();

  return (
    <article className={styles.card}>
      <header className={styles.cardHead}>
        <span>
          {pad(index + 1)} / {pad(dashboardViews.length)}
        </span>
        <span>{view.type}</span>
      </header>
      <Link
        ref={tilt}
        to={tabPath(view.tab)}
        className={styles.coverLink}
        // The card's "Open view" button is the accessible route; this one is for pointer users.
        aria-hidden="true"
        tabIndex={-1}
        data-cursor-label="Open"
      >
        <DashboardCover kind={view.cover} />
      </Link>
      <h3 className={styles.cardTitle}>
        <MagnifyText text={view.title} strength={0.3} reach={1.6} />
      </h3>
      <p className={styles.cardText}>{view.summary}</p>
      <div className={styles.tech}>
        <h4 className="sr-only">Built on</h4>
        <ul>
          {view.chips.map((chip) => (
            <li key={chip}>
              <Chip>{chip}</Chip>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.cardActions}>
        <Button to={tabPath(view.tab)} variant="solid">
          Open view
        </Button>
        <Button href={blob(view.code)} external icon="arrow-up-right">
          View code
        </Button>
      </div>
    </article>
  );
}

export default function Dashboard() {
  const section = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const sectionElement = section.current;
      const viewportElement = viewport.current;
      const trackElement = track.current;
      if (!sectionElement || !viewportElement || !trackElement) return;

      gsap.matchMedia().add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const distance = () => Math.max(0, trackElement.scrollWidth - viewportElement.clientWidth);
        gsap.to(trackElement, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: sectionElement,
            start: 'top top',
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });
      });
    },
    { scope: section },
  );

  return (
    <section id="dashboard" ref={section} className={styles.projects} aria-labelledby="dashboard-title">
      <div className={styles.intro}>
        <SectionLabel index="02" label="Dashboard" />
        <SplitText as="h2" id="dashboard-title" text={['The analyst', 'dashboard']} className={styles.title} />
        <p className={styles.text}>
          Six views of the Blue-Team console. Here they replay answers recorded from the real API; connect your own
          backend to watch it work live.
        </p>
        <p className={styles.hint}>
          Scroll <Icon name="arrow-right" />
        </p>
      </div>

      <div ref={viewport} className={styles.viewport}>
        <div ref={track} className={styles.track}>
          {dashboardViews.map((view, index) => (
            <ViewCard key={view.tab} view={view} index={index} />
          ))}
          <Link to="/dashboard" className={styles.all}>
            <span className={styles.allLabel}>All views · {pad(dashboardViews.length)}</span>
            <span className={styles.allTitle}>
              <MagnifyText text="Open the dashboard" strength={0.3} />
            </span>
            <Icon name="arrow-right" className={styles.allIcon} />
          </Link>
        </div>
      </div>
    </section>
  );
}
