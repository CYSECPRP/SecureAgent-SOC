import styles from './SectionLabel.module.css';

type Props = {
  index: string;
  label: string;
  className?: string;
};

export default function SectionLabel({ index, label, className }: Props) {
  return (
    <p className={[styles.label, className].filter(Boolean).join(' ')}>
      <span className={styles.index}>{index}</span>
      <span className={styles.rule} aria-hidden="true" />
      <span>{label}</span>
    </p>
  );
}
