import { useEffect, useState } from 'react';
import { useReducedMotion } from '../../lib/media';

type Props = { text: string; charsPerFrame?: number };

/** Types text out like a generator writing it; a click shows all of it at once. */
export default function TypeOut({ text, charsPerFrame = 4 }: Props) {
  const reduced = useReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduced) {
      setCount(text.length);
      return;
    }
    let frame = 0;
    let shown = 0;
    const step = () => {
      // Speeds up on long rules so none takes more than a few seconds.
      shown = Math.min(text.length, shown + charsPerFrame + Math.floor(shown / 150));
      setCount(shown);
      if (shown < text.length) frame = requestAnimationFrame(step);
    };
    setCount(0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [text, reduced, charsPerFrame]);

  const done = count >= text.length;
  return (
    <span onClick={() => setCount(text.length)} title={done ? undefined : 'Click to show the whole rule'}>
      {text.slice(0, count)}
      {done ? null : (
        <span className="type-caret" aria-hidden="true">
          ▍
        </span>
      )}
    </span>
  );
}
