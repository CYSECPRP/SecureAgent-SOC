import { useRef } from 'react';
import { hero } from '../site/content';
import { useBootPhase } from '../lib/boot';
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap';
import { Link } from '../lib/router';
import Button from '../components/ui/Button';
import Counter from '../components/ui/Counter';
import Icon from '../components/ui/Icon';
import SectionLink from '../components/ui/SectionLink';
import SplitText from '../components/ui/SplitText';
import AgentCore from '../components/visuals/agent-core/AgentCore';
import styles from './Hero.module.css';

export default function Hero() {
  const play = useBootPhase() !== 'booting';
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!play) return;
      // The entrance is CSS (Hero.module.css); these tweens tie the layers to scrolling. They run on
      // wrappers without CSS animations so they never pick up a half-finished entrance as their start.
      gsap.matchMedia().add(MOTION_OK, () => {
        const scrub = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true };
        gsap.fromTo(
          '[data-hero-visual]',
          { yPercent: 0, scale: 1, opacity: 1 },
          { yPercent: 12, scale: 0.9, opacity: 0.35, ease: 'none', scrollTrigger: scrub },
        );
        gsap.fromTo(
          '[data-hero-copy]',
          { y: 0, opacity: 1 },
          { y: -60, opacity: 0.2, ease: 'none', scrollTrigger: { ...scrub } },
        );
      });
    },
    { scope: root, dependencies: [play] },
  );

  return (
    <section id="top" ref={root} className={styles.hero} data-play={play ? '' : undefined} aria-labelledby="hero-title">
      <div className={`${styles.grid} grid-bg`} aria-hidden="true" />
      <div className={`${styles.inner} container`}>
        <div className={styles.copy} data-hero-copy="">
          <Link to="/dashboard" className={styles.pill} data-hero-fade="">
            <span className={styles.pillDot} aria-hidden="true" />
            <span className={styles.pillText}>{hero.status}</span>
            <span className={styles.pillCta}>
              Dashboard <Icon name="arrow-right" />
            </span>
          </Link>
          <SplitText as="h1" id="hero-title" text={hero.headline} className={styles.title} play={play} scroll={false} />
          <p className={styles.lead} data-hero-fade="">
            {hero.lead}
          </p>
          <div className={styles.actions} data-hero-fade="">
            <Button to="/dashboard" variant="solid" icon="arrow-up-right" beam>
              Open dashboard
            </Button>
            <Button section="#how">How it works</Button>
          </div>
          <dl className={styles.stats} data-hero-fade="">
            {hero.stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>
                  <Counter value={stat.value} decimals={stat.decimals} />
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={styles.visual}>
          <div className={styles.parallax} data-hero-visual="">
            <AgentCore variant="hero" />
          </div>
        </div>
      </div>

      <SectionLink to="#how" className={styles.scroll} aria-label="Scroll to how it works">
        <span>Scroll</span>
        <Icon name="arrow-down" />
      </SectionLink>
    </section>
  );
}
