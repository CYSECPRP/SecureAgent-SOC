import { CODESPACES, run, site } from '../site/content';
import Icon, { type IconName } from '../components/ui/Icon';
import SectionLabel from '../components/ui/SectionLabel';
import SplitText from '../components/ui/SplitText';
import DotGlobe from '../components/visuals/DotGlobe';
import ConnectForm from './ConnectForm';
import styles from './Run.module.css';

const OPTION_ICONS: Record<string, IconName> = { Browser: 'rocket', Laptop: 'terminal', Server: 'shield' };

export default function Run() {
  return (
    <section id="run" className={styles.contact} aria-labelledby="run-title">
      <div className={styles.globe} aria-hidden="true">
        <DotGlobe variant="ambient" />
      </div>

      <div className={styles.inner}>
        <SectionLabel index="04" label="Run it" />
        <SplitText as="h2" id="run-title" text={run.heading} className={styles.title} />
        <a className={styles.email} href={site.repo} target="_blank" rel="noopener noreferrer" data-cursor-label="Code">
          <span>{site.repoLabel}</span>
          <Icon name="arrow-up-right" className={styles.emailIcon} />
        </a>

        <div className={styles.grid}>
          <div className={styles.details}>
            <h3 className={styles.detailsTitle}>{run.title}</h3>
            <p className={styles.detailsText}>{run.text}</p>
            <ul className={styles.channels}>
              {run.options.map((option) => (
                <li key={option.label}>
                  <a href={option.href} className={styles.channel} target="_blank" rel="noopener noreferrer">
                    <span className={styles.channelLabel}>{option.label}</span>
                    <Icon name={OPTION_ICONS[option.label] ?? 'arrow-right'} />
                    <span className={styles.channelValue}>{option.value}</span>
                    <Icon name="arrow-up-right" />
                  </a>
                </li>
              ))}
            </ul>
            <div className={styles.socials}>
              <a href={site.repo} className={styles.social} target="_blank" rel="noopener noreferrer">
                <Icon name="github" />
                <span>GitHub</span>
              </a>
              <a href={CODESPACES} className={styles.social} target="_blank" rel="noopener noreferrer">
                <Icon name="rocket" />
                <span>Codespaces</span>
              </a>
            </div>
          </div>
          <ConnectForm />
        </div>
      </div>
    </section>
  );
}
