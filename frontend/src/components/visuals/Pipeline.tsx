import type { PipelineStage } from '../../site/content';
import styles from './Pipeline.module.css';

type Node = { id: string; label: string; x: number; y: number; w: number; stages: PipelineStage[] };
type Wire = { id: string; d: string; stages: PipelineStage[] };

const H = 34;
const COLUMNS = [70, 190, 330, 450];

const node = (id: string, label: string, x: number, y: number, w: number, stages: PipelineStage[]): Node => ({
  id,
  label,
  x,
  y,
  w,
  stages,
});

const NODES: Node[] = [
  ...['Wazuh', 'Suricata', 'Email', 'Auth logs'].map((label, index) =>
    node(`source-${index}`, label, COLUMNS[index], 40, 104, ['ingest']),
  ),
  node('sc1', 'SC1 · sanitizer · τ', 260, 140, 200, ['ingest', 'agents']),
  node('manager', 'Manager · LangGraph', 260, 240, 200, ['agents']),
  ...['Phishing', 'Triage', 'Malware', 'Threat intel'].map((label, index) =>
    node(`agent-${index}`, label, COLUMNS[index], 340, 104, ['agents', 'verify']),
  ),
  ...['N1 graph', 'N2 critic', 'N3 watchdog', 'SC3 memory'].map((label, index) =>
    node(`check-${index}`, label, COLUMNS[index], 440, 104, ['verify', 'govern']),
  ),
  node('verdict', 'Verdict · AEI', 130, 550, 200, ['govern']),
  node('ledger', 'Ledger · N4', 330, 550, 104, ['govern']),
  node('rules', 'Rules · N5', 450, 550, 104, ['govern']),
];

const curve = (x1: number, y1: number, x2: number, y2: number) =>
  `M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`;

const WIRES: Wire[] = [
  ...COLUMNS.map((x, index) => ({
    id: `in-${index}`,
    d: curve(x, 40 + H / 2, 260, 140 - H / 2),
    stages: ['ingest'] as PipelineStage[],
  })),
  { id: 'sc1-manager', d: curve(260, 140 + H / 2, 260, 240 - H / 2), stages: ['agents'] },
  ...COLUMNS.map((x, index) => ({
    id: `route-${index}`,
    d: curve(260, 240 + H / 2, x, 340 - H / 2),
    stages: ['agents'] as PipelineStage[],
  })),
  ...COLUMNS.map((x, index) => ({
    id: `check-${index}`,
    d: curve(x, 340 + H / 2, x, 440 - H / 2),
    stages: ['verify'] as PipelineStage[],
  })),
  ...COLUMNS.map((x, index) => ({
    id: `decide-${index}`,
    d: curve(x, 440 + H / 2, 130, 550 - H / 2),
    stages: ['govern'] as PipelineStage[],
  })),
  { id: 'sign', d: `M 230 550 L ${330 - 52} 550`, stages: ['govern'] },
  { id: 'learn', d: `M ${330 + 52} 550 L ${450 - 52} 550`, stages: ['govern'] },
];

/** The alert pipeline; wires and nodes of the active stage light up and carry moving pulses. */
export default function Pipeline({ active }: { active: PipelineStage | 'all' }) {
  return (
    <svg
      className={styles.pipeline}
      viewBox="0 0 520 590"
      data-active={active}
      role="img"
      aria-labelledby="pipeline-title"
    >
      <title id="pipeline-title">
        Alert pipeline: sources pass the SC1 sanitizer, the manager routes them to specialist agents, N1 to N3 and SC3
        check the work, and the verdict is signed into the ledger and turned into rules.
      </title>
      {WIRES.map((wire, index) => (
        <g key={wire.id} data-stages={wire.stages.join(' ')}>
          <path d={wire.d} className={styles.wire} pathLength={1} />
          <path
            d={wire.d}
            className={styles.pulse}
            pathLength={1}
            style={{ animationDelay: `${-(index % 5) * 0.45}s` }}
          />
        </g>
      ))}
      {NODES.map((item) => (
        <g key={item.id} data-stages={item.stages.join(' ')} className={styles.node}>
          <rect x={item.x - item.w / 2} y={item.y - H / 2} width={item.w} height={H} rx={9} />
          <text x={item.x} y={item.y + 4} textAnchor="middle">
            {item.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
