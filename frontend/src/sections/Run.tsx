import { guidance, lab, run, team } from '../site/content';
import { openTerminal } from '../lib/terminal';
import Icon, { type IconName } from '../components/ui/Icon';
import SectionLabel from '../components/ui/SectionLabel';
import SplitText from '../components/ui/SplitText';
import ConnectForm from './ConnectForm';
import styles from './Run.module.css';

const OPTION_ICONS: Record<string, IconName> = { Browser: 'rocket', Laptop: 'terminal', Server: 'shield' };

export default function Run() {
  return (
    <section id="run" className={styles.section} aria-labelledby="run-title">
      <div className="container">
        <header className={styles.head}>
          <SectionLabel index="05" label="Run it" />
          <SplitText as="h2" id="run-title" text={run.heading} className={styles.title} />
          <p className={styles.lead}>{run.text}</p>
        </header>

        <div className={styles.grid}>
          <div className={styles.column}>
            <ul className={styles.options}>
              {run.options.map((option) => (
                <li key={option.label}>
                  <a href={option.href} className={styles.option} target="_blank" rel="noopener noreferrer">
                    <span className={styles.optionIcon} aria-hidden="true">
                      <Icon name={OPTION_ICONS[option.label] ?? 'arrow-right'} />
                    </span>
                    <span className={styles.optionText}>
                      <span className={styles.optionLabel}>{option.label}</span>
                      <span className={styles.optionValue}>{option.value}</span>
                    </span>
                    <Icon name="arrow-up-right" className={styles.optionArrow} />
                  </a>
                </li>
              ))}
            </ul>

            <div className={styles.lab}>
              <div className={styles.labHead}>
                <h3 className={styles.labTitle}>Red-team lab</h3>
                <p className={styles.labText}>{lab.text}</p>
              </div>
              <ul className={styles.attacks}>
                {lab.items.map((item) => (
                  <li key={item.command}>
                    <button type="button" className={styles.attack} onClick={() => openTerminal(item.command)}>
                      <span className={styles.attackName}>{item.name}</span>
                      <span className={styles.attackTag}>{item.tag}</span>
                      <span className={styles.attackRun}>
                        <Icon name="terminal" /> {item.command}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <ConnectForm />
        </div>

        <div className={styles.team}>
          <h3 className={styles.teamTitle}>Built by Group 12 · Dayananda Sagar University</h3>
          <ul className={styles.people}>
            {team.map((person) => (
              <li key={person.title}>
                <a href={person.href} target="_blank" rel="noopener noreferrer" className={styles.person}>
                  <span className={styles.avatar} aria-hidden="true">
                    {person.title
                      .split(' ')
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join('')}
                  </span>
                  <span>
                    <span className={styles.personName}>{person.title}</span>
                    <span className={styles.personMeta}>{person.meta}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className={styles.guides}>
            Guided by{' '}
            {guidance
              .filter((person) => person.meta !== 'University')
              .map((person) => `${person.title} (${person.meta.toLowerCase()})`)
              .join(' and ')}
            , Department of CSE (Cyber Security).
          </p>
        </div>
      </div>
    </section>
  );
}
