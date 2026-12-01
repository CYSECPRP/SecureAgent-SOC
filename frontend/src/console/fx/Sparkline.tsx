import { useId, useMemo } from 'react';
import styles from './fx.module.css';

type Props = {
  values: number[];
  /** Top of the scale; defaults to the largest value. */
  max?: number;
  className?: string;
};

/** A line that draws itself in, over a soft fill; the values are scaled to the box. */
export default function Sparkline({ values, max, className }: Props) {
  const gradient = `spark-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const paths = useMemo(() => {
    if (values.length < 2) return null;
    const top = max ?? Math.max(...values, 0.0001);
    const line = values
      .map((value, index) => {
        const x = (index / (values.length - 1)) * 100;
        const y = 30 - (Math.min(value, top) / top) * 26;
        return `${index ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(' ');
    return { line, area: `${line} L100 32 L0 32 Z` };
  }, [values, max]);

  if (!paths) return null;
  return (
    <svg
      className={[styles.spark, className].filter(Boolean).join(' ')}
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={paths.area} fill={`url(#${gradient})`} className={styles.sparkArea} />
      <path d={paths.line} pathLength={1} className={styles.sparkLine} />
    </svg>
  );
}
