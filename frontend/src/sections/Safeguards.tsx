import type { ComponentType, SVGProps } from 'react';
import { Activity, BrainCircuit, FileCode2, KeyRound, Link2, MessagesSquare, ScanLine, Waypoints } from 'lucide-react';
import { blob, safeguards, stack } from '../site/content';
import { trackSpotlight } from '../lib/interactions';
import Reveal from '../components/ui/Reveal';
import SectionLabel from '../components/ui/SectionLabel';
import SplitText from '../components/ui/SplitText';
import styles from './Safeguards.module.css';

const ICONS: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  N1: Waypoints,
  N2: MessagesSquare,
  N3: Activity,
  N4: Link2,
  N5: FileCode2,
  SC1: ScanLine,
  SC2: KeyRound,
  SC3: BrainCircuit,
};

const TECH = stack.flatMap((group) => group.items);

export default function Safeguards() {
  return (
    <section id="safeguards" className={styles.section} aria-labelledby="safeguards-title">
      <div className="container">
        <header className={styles.head}>
          <SectionLabel index="02" label="Safeguards" />
          <SplitText as="h2" id="safeguards-title" text="Checks the agents cannot skip" className={styles.title} />
          <p className={styles.lead}>
            Five verification methods and three security controls wrap every agent. Each one is a module you can read.
          </p>
        </header>

        <ul className={styles.grid}>
          {safeguards.map((item, index) => {
            const IconComponent = ICONS[item.id] ?? ScanLine;
            return (
              <li key={item.id} className={styles.cell}>
                <Reveal delay={(index % 4) * 0.08} className={styles.reveal}>
                  <article className={`${styles.card} glow-card`} onPointerMove={trackSpotlight}>
                    <div className={styles.cardHead}>
                      <span className={styles.icon} aria-hidden="true">
                        <IconComponent strokeWidth={1.5} />
                      </span>
                      <span className={styles.id}>{item.id}</span>
                    </div>
                    <h3 className={styles.cardTitle}>{item.title}</h3>
                    <p className={styles.cardText}>{item.text}</p>
                    <div className={styles.cardFoot}>
                      <span>{item.kind}</span>
                      <a href={blob(item.code)} target="_blank" rel="noopener noreferrer" className={styles.code}>
                        Code ↗<span className="sr-only"> for {item.title}</span>
                      </a>
                    </div>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={styles.ticker} aria-label="Built with">
        <ul className={styles.tickerTrack}>
          {[...TECH, ...TECH].map((item, index) => (
            <li key={`${item}-${index}`} aria-hidden={index >= TECH.length ? 'true' : undefined}>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
