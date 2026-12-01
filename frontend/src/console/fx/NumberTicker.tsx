import { useEffect, useRef } from 'react';
import { gsap } from '../../lib/gsap';
import { useReducedMotion } from '../../lib/media';

type Props = {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
};

const format = (value: number, decimals: number, suffix: string) =>
  `${value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;

/** A number that counts from what it showed before to the new value whenever the data changes. */
export default function NumberTicker({ value, decimals = 0, suffix = '', className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (reduced) {
      shown.current = value;
      element.textContent = format(value, decimals, suffix);
      return;
    }
    const state = { n: shown.current };
    const tween = gsap.to(state, {
      n: value,
      duration: 1.4,
      ease: 'power3.out',
      onUpdate: () => {
        shown.current = state.n;
        element.textContent = format(state.n, decimals, suffix);
      },
    });
    return () => {
      tween.kill();
    };
  }, [value, decimals, suffix, reduced]);

  return (
    <span className={className}>
      <span className="sr-only">{format(value, decimals, suffix)}</span>
      <span ref={ref} aria-hidden="true">
        {format(0, decimals, suffix)}
      </span>
    </span>
  );
}
