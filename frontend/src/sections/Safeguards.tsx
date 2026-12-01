import { blob, guidance, safeguards, team, tree, type Person } from '../site/content';
import Chip from '../components/ui/Chip';
import MagnifyText from '../components/ui/MagnifyText';
import Reveal from '../components/ui/Reveal';
import SplitText from '../components/ui/SplitText';
import styles from './Safeguards.module.css';

const codeHref = (path: string) => (/\.[a-z]+$/.test(path) ? blob(path) : tree(path));

function People({ title, people }: { title: string; people: Person[] }) {
  return (
    <div>
      <h4 className={styles.subhead}>{title}</h4>
      <ul className={styles.entries}>
        {people.map((person) => (
          <li key={person.title} className={styles.entry}>
            <p className={styles.entryPeriod}>
              {person.href ? (
                <a href={person.href} target="_blank" rel="noopener noreferrer">
                  {person.meta} ↗
                </a>
              ) : (
                person.meta
              )}
            </p>
            <p className={styles.entryTitle}>{person.title}</p>
            <p className={styles.entryOrg}>{person.org}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Safeguards() {
  return (
    <div className={styles.experience}>
      <header className={styles.head}>
        <SplitText as="h3" text="How every verdict is checked" className={styles.title} />
        <p className={styles.tag}>N1–N5 · SC1–SC3</p>
      </header>

      <ol className={styles.list}>
        {safeguards.map((item) => (
          <li key={item.id}>
            <Reveal className={styles.row}>
              <p className={styles.when}>
                <span className={styles.number}>#{item.id}</span> · {item.kind}
              </p>
              <div className={styles.who}>
                <h4 className={styles.role}>
                  <MagnifyText text={item.title} strength={0.3} reach={1.6} />
                </h4>
                <p className={styles.company}>{item.where}</p>
                <a className={styles.meta} href={codeHref(item.code)} target="_blank" rel="noopener noreferrer">
                  {item.code.replace('backend/src/', 'src/')} ↗
                </a>
              </div>
              <div className={styles.what}>
                <p>{item.text}</p>
                <ul className={styles.tags}>
                  {item.tags.map((tag) => (
                    <li key={tag}>
                      <Chip>{tag}</Chip>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>

      <div className={styles.lower}>
        <People title="Team · Group 12" people={team} />
        <People title="Guidance" people={guidance} />
      </div>
    </div>
  );
}
