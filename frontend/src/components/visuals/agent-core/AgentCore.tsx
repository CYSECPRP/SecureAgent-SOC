import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type PointerEvent } from 'react';
import { useFinePointer, useReducedMotion } from '../../../lib/media';
import Icon from '../../ui/Icon';
import AgentCorePoster from './AgentCorePoster';
import { AGENTS, type AlertKind, type CoreHandle } from './agents';
import type { CoreScene } from './scene';
import styles from './AgentCore.module.css';

type Props = {
  variant?: 'hero' | 'compact';
  className?: string;
  /** A simulated alert stream; the dashboard turns it off and feeds recorded events through the handle. */
  autoSpawn?: boolean;
  showLabels?: boolean;
  showStats?: boolean;
};

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * The agent swarm core: alerts cross the SC1 shield, clean ones are triaged by an orbiting specialist
 * and signed by the core, tainted ones are stopped at the shield. three.js loads in its own chunk.
 */
const AgentCore = forwardRef<CoreHandle, Props>(function AgentCore(
  { variant = 'hero', className, autoSpawn = true, showLabels = variant === 'hero', showStats = variant === 'hero' },
  ref,
) {
  const reduced = useReducedMotion();
  const fine = useFinePointer();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const sceneRef = useRef<CoreScene | null>(null);
  const queue = useRef<AlertKind[]>([]);
  const counts = useRef({ verdict: 0, blocked: 0 });
  const triagedRef = useRef<HTMLSpanElement>(null);
  const blockedRef = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      spawn(kind = 'clean') {
        if (sceneRef.current) sceneRef.current.spawn(kind);
        else if (queue.current.length < 8) queue.current.push(kind);
      },
    }),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !webglAvailable()) {
      setFailed(true);
      return;
    }
    let disposed = false;
    let scene: CoreScene | null = null;
    import('./scene')
      .then(({ createAgentCoreScene }) => {
        if (disposed) return;
        scene = createAgentCoreScene(canvas, {
          compact: variant === 'compact',
          reducedMotion: reduced,
          autoSpawn,
          labels: labelRefs.current,
          onEvent: (event) => {
            const key = event.type === 'verdict' ? 'verdict' : 'blocked';
            counts.current[key] += 1;
            const target = key === 'verdict' ? triagedRef.current : blockedRef.current;
            if (target) target.textContent = String(counts.current[key]);
          },
          onLost: () => setFailed(true),
        });
        sceneRef.current = scene;
        for (const kind of queue.current.splice(0)) scene.spawn(kind);
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      scene?.dispose();
      sceneRef.current = null;
      setReady(false);
    };
  }, [variant, reduced, autoSpawn]);

  useEffect(() => {
    sceneRef.current?.setPaused(paused);
  }, [paused, ready]);

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!fine || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    sceneRef.current?.setPointer(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -(((event.clientY - rect.top) / rect.height) * 2 - 1),
    );
  };

  const live = ready && !failed;

  return (
    <div
      className={[styles.core, styles[variant], className].filter(Boolean).join(' ')}
      data-ready={live ? 'true' : 'false'}
      onPointerMove={onPointerMove}
      onPointerLeave={() => sceneRef.current?.setPointer(0, 0)}
    >
      <AgentCorePoster className={styles.poster} />
      {failed ? null : <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />}
      {showLabels && !failed ? (
        <div className={styles.labels} aria-hidden="true">
          {AGENTS.map((agent, index) => (
            <span
              key={agent.id}
              ref={(element) => {
                labelRefs.current[index] = element;
              }}
              className={styles.label}
            >
              <span className={styles.labelName}>{agent.name}</span>
              <span className={styles.labelRole}>{agent.role}</span>
            </span>
          ))}
        </div>
      ) : null}
      {showStats && live && !reduced ? (
        <p className={styles.stats} aria-hidden="true">
          <span className={styles.statsDot} />
          Simulated stream · <span ref={triagedRef}>{counts.current.verdict}</span> triaged ·{' '}
          <span ref={blockedRef}>{counts.current.blocked}</span> stopped at the shield
        </p>
      ) : null}
      {live && !reduced && variant === 'hero' ? (
        <button
          type="button"
          className={styles.pause}
          onClick={() => setPaused((value) => !value)}
          aria-pressed={paused}
          aria-label={paused ? 'Play the animation' : 'Pause the animation'}
        >
          <Icon name={paused ? 'play' : 'pause'} />
        </button>
      ) : null}
    </div>
  );
});

export default AgentCore;
