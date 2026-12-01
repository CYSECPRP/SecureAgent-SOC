import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '../../lib/media';
import styles from './LedgerChain.module.css';

type Entry = { index: number; current_hash: string; previous_hash: string };

/**
 * The loaded ledger entries as a chain. Checking walks it block by block and confirms that each entry's
 * previous_hash is the hash of the entry before it; the backend verifies the signatures.
 */
export default function LedgerChain({ entries }: { entries: Entry[] }) {
  const reduced = useReducedMotion();
  const blocks = useMemo(() => [...entries].sort((a, b) => a.index - b.index), [entries]);
  const broken = useMemo(
    () => blocks.map((block, i) => i > 0 && block.previous_hash !== blocks[i - 1].current_hash),
    [blocks],
  );
  const [checked, setChecked] = useState(-1);
  const [running, setRunning] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const verify = () => {
    if (!blocks.length) return;
    if (reduced) {
      setChecked(blocks.length - 1);
      return;
    }
    setChecked(-1);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    if (checked >= blocks.length - 1) {
      setRunning(false);
      return;
    }
    const timer = window.setTimeout(() => setChecked((value) => value + 1), 110);
    return () => window.clearTimeout(timer);
  }, [running, checked, blocks.length]);

  useEffect(() => {
    const container = track.current;
    const current = container?.children[Math.max(0, checked)] as HTMLElement | undefined;
    if (!container || !current || !running) return;
    container.scrollTo({ left: current.offsetLeft - container.clientWidth / 2, behavior: 'smooth' });
  }, [checked, running]);

  // The first walk starts as soon as the entries arrive.
  useEffect(() => {
    if (started.current || !blocks.length) return;
    started.current = true;
    verify();
  }, [blocks.length]);

  const done = !running && blocks.length > 0 && checked >= blocks.length - 1;
  const brokenCount = broken.filter(Boolean).length;
  const status = done
    ? brokenCount
      ? `${brokenCount} broken link${brokenCount === 1 ? '' : 's'}`
      : `${Math.max(0, blocks.length - 1)} links verified`
    : running
      ? `Checking ${checked + 1} / ${blocks.length}`
      : 'Not checked yet';

  return (
    <section className={styles.chain} data-spot="">
      <header className={styles.head}>
        <div>
          <h2>Hash chain</h2>
          <p className={styles.sub}>
            Every entry stores the hash of the one before it, so changing any entry breaks every link after it.
          </p>
        </div>
        <div className={styles.actions}>
          <span className={styles.status} data-state={done ? (brokenCount ? 'broken' : 'ok') : 'idle'}>
            {status}
          </span>
          <button type="button" className={styles.button} onClick={verify} disabled={running}>
            Verify links
          </button>
        </div>
      </header>
      <div ref={track} className={styles.track}>
        {blocks.map((block, i) => (
          <div
            key={block.index}
            className={styles.block}
            data-state={i <= checked ? (broken[i] ? 'broken' : 'ok') : 'idle'}
            data-current={running && i === checked ? '' : undefined}
          >
            <span className={styles.index}>#{block.index}</span>
            <span className={styles.hash}>{block.current_hash.slice(0, 8)}</span>
            <span className={styles.prev}>← {block.previous_hash.slice(0, 6)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
