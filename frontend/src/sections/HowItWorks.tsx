import { useEffect, useRef, useState } from 'react';
import { howItWorks } from '../site/content';
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap';
import { useReducedMotion } from '../lib/media';
import SectionLabel from '../components/ui/SectionLabel';
import SplitText from '../components/ui/SplitText';
import Pipeline from '../components/visuals/Pipeline';
import styles from './HowItWorks.module.css';

const PINNED = '(min-width: 961px) and (prefers-reduced-motion: no-preference)';

export default function HowItWorks() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const reduced = useReducedMotion();
  const { steps } = howItWorks;

  // On wide screens the section pins and scrolling walks through the four steps.
  useGSAP(
    () => {
      const element = stage.current;
      if (!element) return;
      gsap.matchMedia().add(PINNED, () => {
        setPinned(true);
        const trigger = ScrollTrigger.create({
          trigger: element,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * 2.2)}`,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => setActive(Math.min(steps.length - 1, Math.floor(self.progress * steps.length))),
        });
        return () => {
          trigger.kill();
          setPinned(false);
        };
      });
    },
    { scope: section },
  );

  // Without the pinned scroll, the steps play on their own.
  useEffect(() => {
    if (pinned || reduced) return;
    const id = window.setInterval(() => setActive((value) => (value + 1) % steps.length), 3400);
    return () => window.clearInterval(id);
  }, [pinned, reduced, steps.length]);

  return (
    <section id="how" ref={section} className={styles.section} aria-labelledby="how-title">
      <div ref={stage} className={styles.stage}>
        <div className={`${styles.inner} container`}>
          <div className={styles.head}>
            <SectionLabel index="01" label="How it works" />
            <SplitText as="h2" id="how-title" text={howItWorks.heading} className={styles.title} />
            <p className={styles.lead}>{howItWorks.lead}</p>
          </div>
          <div className={styles.diagram}>
            <Pipeline active={reduced ? 'all' : steps[active].stage} />
          </div>
          <ol className={styles.steps}>
            {steps.map((step, index) => (
              <li
                key={step.id}
                className={styles.step}
                data-active={index === active ? 'true' : undefined}
                aria-current={index === active ? 'step' : undefined}
              >
                <button type="button" className={styles.stepHead} onClick={() => setActive(index)}>
                  <span className={styles.stepNum}>{step.id}</span>
                  <span className={styles.stepTitle}>{step.title}</span>
                  <span className={styles.guards}>{step.guards.join(' · ')}</span>
                </button>
                <p className={styles.stepText}>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
