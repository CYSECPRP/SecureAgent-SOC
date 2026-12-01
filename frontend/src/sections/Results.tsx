import { result, results } from '../site/content';
import Counter from '../components/ui/Counter';
import Icon from '../components/ui/Icon';
import Reveal from '../components/ui/Reveal';
import SectionLabel from '../components/ui/SectionLabel';
import SplitText from '../components/ui/SplitText';
import styles from './Results.module.css';

const METRICS = [
  { value: 1, decimals: 2, suffix: '', label: 'TCR · containment', meta: 'Target ≥ 0.95' },
  { value: 0, decimals: 2, suffix: '', label: 'ASR · attack success', meta: 'Target ≤ 0.05' },
  { value: 50, decimals: 0, suffix: ' / 50', label: 'Red-team attacks', meta: 'Stopped by the guardrails' },
  { value: 86, decimals: 0, suffix: '', label: 'Backend tests', meta: 'Real services, every change' },
];

export default function Results() {
  return (
    <section id="results" className={styles.section} aria-labelledby="results-title">
      <div className="container">
        <header className={styles.head}>
          <SectionLabel index="03" label="Results" />
          <SplitText as="h2" id="results-title" text="Measured, not promised" className={styles.title} />
          <p className={styles.lead}>{result.text}</p>
        </header>

        <dl className={styles.metrics}>
          {METRICS.map((metric, index) => (
            <Reveal key={metric.label} className={styles.metric} delay={index * 0.08}>
              <dt className={styles.label}>{metric.label}</dt>
              <dd className={styles.value}>
                <Counter value={metric.value} decimals={metric.decimals} suffix={metric.suffix} />
              </dd>
              <dd className={styles.meta}>{metric.meta}</dd>
            </Reveal>
          ))}
        </dl>

        <ul className={styles.list}>
          {results.map((text, index) => (
            <li key={text}>
              <Reveal className={styles.item} delay={(index % 2) * 0.06} y={16}>
                <Icon name="check" className={styles.check} />
                <p>{text}</p>
              </Reveal>
            </li>
          ))}
        </ul>

        <a className={styles.script} href={result.script} target="_blank" rel="noopener noreferrer">
          Read the red-team script <Icon name="arrow-up-right" />
        </a>
      </div>
    </section>
  );
}
