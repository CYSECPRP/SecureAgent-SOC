import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../../lib/media';
import type { MapHost, MapResult, NetworkScene } from './networkScene';
import styles from './NetworkMap3D.module.css';

type Props = {
  hosts: MapHost[];
  /** Host-to-host routes, as IP pairs. */
  links: [string, string][];
  result: MapResult | null;
  source?: string;
  destination?: string;
  onPick?: (ip: string) => void;
};

// Names for the recorded asset inventory's subnets; any other subnet shows its CIDR only.
const ZONE_NAMES: Record<string, string> = {
  '10.0.1.0/24': 'Public web',
  '10.0.2.0/24': 'Corporate',
  '10.0.3.0/24': 'Isolated databases',
  '10.0.4.0/24': 'Admin & identity',
};

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/** The asset inventory in 3D (three.js loads in its own chunk); renders nothing without WebGL. */
export default function NetworkMap3D({ hosts, links, result, source, destination, onPick }: Props) {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostLabels = useRef(new Map<string, HTMLElement>());
  const zoneLabels = useRef(new Map<string, HTMLElement>());
  const statusRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<NetworkScene | null>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const subnets = [...new Set(hosts.map((host) => host.subnet))].sort();
  const shape = `${hosts.map((host) => host.ip).join(',')}|${links.map((link) => link.join('-')).join(',')}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hosts.length) return;
    if (!webglAvailable()) {
      setFailed(true);
      return;
    }
    let disposed = false;
    let scene: NetworkScene | null = null;
    import('./networkScene')
      .then(({ createNetworkScene }) => {
        if (disposed) return;
        scene = createNetworkScene(canvas, {
          hosts,
          links,
          reducedMotion: reduced,
          hostLabels: hostLabels.current,
          zoneLabels: zoneLabels.current,
          statusLabel: statusRef.current,
          onPick: (ip) => pickRef.current?.(ip),
        });
        sceneRef.current = scene;
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      scene?.dispose();
      sceneRef.current = null;
      setReady(false);
    };
    // `shape` stands for hosts and links, which callers may rebuild on every render.
  }, [shape, reduced]);

  useEffect(() => {
    sceneRef.current?.setSelected(source, destination);
  }, [source, destination, ready]);

  useEffect(() => {
    sceneRef.current?.showResult(result);
  }, [result, ready]);

  if (failed || !hosts.length) return null;
  return (
    <div className={styles.map} data-ready={ready ? 'true' : 'false'}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label={`3D map of ${hosts.length} hosts in ${subnets.length} network zones`}
      />
      <div className={styles.labels} aria-hidden="true">
        {subnets.map((subnet) => (
          <span
            key={subnet}
            ref={(element) => {
              if (element) zoneLabels.current.set(subnet, element);
              else zoneLabels.current.delete(subnet);
            }}
            className={styles.zone}
          >
            <b>{ZONE_NAMES[subnet] ?? 'Subnet'}</b>
            {subnet}
          </span>
        ))}
        {hosts.map((host) => (
          <span
            key={host.ip}
            ref={(element) => {
              if (element) hostLabels.current.set(host.ip, element);
              else hostLabels.current.delete(host.ip);
            }}
            className={styles.host}
          >
            {host.hostname}
          </span>
        ))}
        <span ref={statusRef} className={styles.status} />
      </div>
      <p className={styles.hint}>Drag to turn · click a host to pick it</p>
    </div>
  );
}
