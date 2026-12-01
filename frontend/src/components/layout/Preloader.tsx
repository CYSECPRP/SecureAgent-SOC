import { useRef } from 'react';
import { bootLines, site } from '../../site/content';
import { finishBoot, revealBoot, useBootPhase } from '../../lib/boot';
import { gsap, useGSAP } from '../../lib/gsap';
import { BrandMark } from './Header';
import styles from './Preloader.module.css';

export default function Preloader() {
  const phase = useBootPhase();
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const element = root.current;
      if (!element || phase !== 'booting') return;
      const progress = { value: 0 };
      const timeline = gsap.timeline({ onComplete: finishBoot });

      timeline.to(
        progress,
        {
          value: 100,
          duration: 2.2,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (counter.current)
              counter.current.textContent = `${String(Math.round(progress.value)).padStart(3, '0')}%`;
            if (bar.current) bar.current.style.transform = `scaleX(${progress.value / 100})`;
          },
        },
        0,
      );
      // Lines type in with CSS; a GSAP tween would read their styles and force an early full-page layout.
      gsap.utils.toArray<HTMLElement>('[data-line]', element).forEach((line, index) => {
        const at = 0.1 + index * 0.4;
        timeline.set(line, { attr: { 'data-shown': 'true' } }, at);
        timeline.set(line, { attr: { 'data-done': 'true' } }, at + 0.3);
      });
      timeline.call(revealBoot, undefined, '+=0.15');
      timeline.to(element, { autoAlpha: 0, scale: 1.04, duration: 0.7, ease: 'power2.inOut' }, '<');
    },
    { scope: root },
  );

  if (phase === 'ready') return null;

  return (
    <div ref={root} className={styles.preloader} role="status" aria-label={`Loading ${site.name}`}>
      <div className={styles.center}>
        <p className={styles.brand}>
          <BrandMark className={styles.mark} />
          {site.name}
        </p>
        <ol className={styles.lines}>
          {bootLines.map((line) => (
            <li key={line} className={styles.line} data-line="">
              <span>{line}</span>
              <span className={styles.ok}>ok</span>
            </li>
          ))}
        </ol>
        <div className={styles.progress}>
          <span className={styles.track}>
            <span ref={bar} className={styles.fill} />
          </span>
          <span ref={counter} className={styles.counter}>
            000%
          </span>
        </div>
      </div>
    </div>
  );
}
