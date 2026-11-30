import type { ComponentType } from 'react';
import type { Snapshot } from '../../api/demo';
import type { CoverKind } from '../../site/content';
import { useSnapshot } from '../../lib/useSnapshot';
import styles from './DashboardCover.module.css';

type Body = ComponentType<{ data: Snapshot }>;
type Row = Record<string, any>;

const CHROME: Record<CoverKind, string> = {
  overview: 'dashboard · security overview',
  alerts: 'alerts · triage queue',
  investigation: 'investigation · evidence',
  rules: 'n5 · auto rule generator',
  network: 'n1 · graph check',
  ledger: 'n4 · evidence ledger',
};

const tone = (taint: number) => (taint >= 0.8 ? 'isolate' : taint >= 0.4 ? 'restrict' : 'allow');
const triages = (data: Snapshot): Row[] => Object.values(data.triage ?? {});
const injections = (data: Snapshot): Row[] => (data.ingest ?? []).filter((item: Row) => item.is_injection_detected);

const tierCounts = (data: Snapshot) => {
  const counts: Record<string, number> = {};
  for (const item of triages(data)) {
    const tier = String(item.autonomy_evaluation?.tier ?? '?').slice(0, 2);
    counts[tier] = (counts[tier] ?? 0) + 1;
  }
  return ['L1', 'L2', 'L4'].map((tier) => counts[tier] ?? 0);
};

const shortAction = (action?: string) => {
  if (!action) return 'triaged';
  if (action.includes('AUTO_CLOSE')) return 'auto-closed';
  if (action.includes('APPROVAL')) return 'needs approval';
  if (action.includes('ESCALATE')) return 'to analyst';
  return action.toLowerCase().replace(/_/g, ' ');
};

function OverviewBody({ data }: { data: Snapshot }) {
  const taints = data.alerts.slice(0, 6).map((alert: Row) => Number(alert.taint_score) || 0);
  const [l1, l2, l4] = tierCounts(data);
  const ledger = data.ledger_verify ?? {};
  const controls = Object.values(data.security_controls?.security_controls ?? {}) as Row[];
  const active = controls.filter((control) => control.status === 'ACTIVE').length;
  return (
    <div className={styles.split}>
      <div className={styles.bars}>
        {taints.map((value: number, index: number) => (
          <div key={index} className={styles.barColumn}>
            <span>{value.toFixed(2)}</span>
            <span className={styles.bar} data-tone={tone(value)} style={{ height: `${Math.max(6, value * 72)}%` }} />
            <span>a{index + 1}</span>
          </div>
        ))}
      </div>
      <div className={styles.log}>
        <p className={styles.dim}>metric · value · state</p>
        <p>
          alerts ingested {String(data.alerts.length).padStart(4)} <b data-tone="allow">OK</b>
        </p>
        <p>
          injections caught {String(injections(data).length).padStart(2)} <b data-tone="isolate">CONTAINED</b>
        </p>
        <p>
          tiers L1 {l1} · L2 {l2} · L4 <b data-tone="restrict">{l4}</b>
        </p>
        <p>
          ledger {ledger.total_entries_verified ?? '–'} signed{' '}
          <b data-tone={ledger.is_valid ? 'allow' : 'isolate'}>{ledger.is_valid ? 'VERIFIED' : 'CHECK'}</b>
        </p>
        <p>
          controls sc1–sc3 {active} / {controls.length || 3} <b data-tone="allow">ACTIVE</b>
        </p>
        <p className={styles.formula}>bars = sc1 taint score τ per alert</p>
      </div>
    </div>
  );
}

function AlertsBody({ data }: { data: Snapshot }) {
  const injected = new Set(injections(data).map((item) => item.id));
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>source</th>
          <th>severity</th>
          <th>taint</th>
          <th>agent action</th>
        </tr>
      </thead>
      <tbody>
        {data.alerts.slice(0, 6).map((alert: Row) => {
          const taint = Number(alert.taint_score) || 0;
          const action = data.triage?.[alert.id]?.autonomy_evaluation?.action;
          return (
            <tr key={alert.id} data-tone={taint >= 0.8 || injected.has(alert.id) ? 'allow' : undefined}>
              <td>{alert.source}</td>
              <td>{alert.severity}</td>
              <td>{taint.toFixed(2)}</td>
              <td>{shortAction(action)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function InvestigationBody({ data }: { data: Snapshot }) {
  const item = triages(data).find((entry) => entry.final_verdict?.decision === 'MALICIOUS') ?? triages(data)[0];
  if (!item) return <p className={styles.dim}>no recorded investigation</p>;
  const verdict = item.final_verdict ?? {};
  const autonomy = item.autonomy_evaluation ?? {};
  const hypothesis = String(item.specialist_hypothesis ?? '');
  return (
    <div className={styles.log}>
      <p className={styles.prompt}>$ triage {String(item.alert_id).slice(0, 8)} --explain</p>
      <p>
        specialist {item.assigned_specialist} · incident {item.incident_id}
      </p>
      <p className={styles.dim}>{hypothesis.length > 70 ? `${hypothesis.slice(0, 69)}…` : hypothesis}</p>
      <p>
        critique {item.critique_rounds} {item.critique_rounds === 1 ? 'round' : 'rounds'} · egs{' '}
        <b data-tone="allow">{Number(item.egs_score).toFixed(2)}</b>
      </p>
      <p>
        verdict <b data-tone="isolate">{verdict.decision}</b> · confidence {verdict.confidence}
      </p>
      <p>
        aei {autonomy.aei_score} → <b data-tone="restrict">{String(autonomy.tier)}</b> · {shortAction(autonomy.action)}
      </p>
      <p className={styles.rule}>reasoning signed into the ledger · open the full evidence graph</p>
    </div>
  );
}

function RulesBody({ data }: { data: Snapshot }) {
  const rule = data.rules?.generate?.sigma ?? {};
  const lines = String(rule.rule_content ?? '')
    .split('\n')
    .filter((line) => /^(title|status|logsource|  category|  product|detection|  condition|level)/.test(line))
    .slice(0, 7);
  return (
    <div className={styles.log}>
      <p className={styles.prompt}>$ n5 generate --incident {rule.incident_id ?? 'INC'} --type sigma</p>
      {lines.map((line, index) => (
        <p key={index}>{line}</p>
      ))}
      <p className={styles.rule}>
        syntax {rule.syntax_valid ? 'valid' : 'invalid'} · back-test fpr {Number(rule.backtest_fpr ?? 0).toFixed(2)} ·{' '}
        <b data-tone="restrict">
          {String(rule.status ?? 'pending')
            .toLowerCase()
            .replace(/_/g, ' ')}
        </b>
      </p>
    </div>
  );
}

function NetworkBody({ data }: { data: Snapshot }) {
  const paths = Object.values(data.paths ?? {}).slice(0, 5) as Row[];
  return (
    <div className={styles.log}>
      <p className={styles.prompt}>$ n1 validate-path --claimed-by agent</p>
      <p className={styles.dim}>source → destination · result</p>
      {paths.map((path) => (
        <p key={`${path.source_ip}|${path.destination_ip}`}>
          {`${path.source_host} → ${path.destination_host}`.padEnd(34, ' ')}
          <b data-tone={path.is_valid ? 'allow' : 'isolate'}>{path.is_valid ? 'VERIFIED' : 'REJECTED'}</b>
        </p>
      ))}
      <p className={styles.rule}>impossible hops never reach a verdict</p>
    </div>
  );
}

function LedgerBody({ data }: { data: Snapshot }) {
  const entries = (data.ledger_records?.entries ?? []).slice(-5) as Row[];
  const check = data.ledger_verify ?? {};
  return (
    <div className={styles.log}>
      <p className={styles.dim}># · action · sha-256 · ed25519</p>
      {entries.map((entry) => (
        <p key={entry.index}>
          {String(entry.index).padStart(3, '0')} {String(entry.action).toLowerCase().slice(0, 18).padEnd(19, ' ')}
          {String(entry.current_hash).slice(0, 8)} <b data-tone="allow">signed</b>
        </p>
      ))}
      <p className={styles.rule}>
        chain <b data-tone={check.is_valid ? 'allow' : 'isolate'}>{check.is_valid ? 'verified' : 'broken'}</b> ·{' '}
        {check.total_entries_verified ?? 0} entries · tip {String(check.tip_hash ?? '').slice(0, 8)}
      </p>
    </div>
  );
}

const BODIES: Record<CoverKind, Body> = {
  overview: OverviewBody,
  alerts: AlertsBody,
  investigation: InvestigationBody,
  rules: RulesBody,
  network: NetworkBody,
  ledger: LedgerBody,
};

/** A dashboard view in miniature, drawn from the recorded demo data. */
export default function DashboardCover({ kind, large = false }: { kind: CoverKind; large?: boolean }) {
  const data = useSnapshot();
  const Body = BODIES[kind];
  return (
    <div className={[styles.cover, large ? styles.large : ''].join(' ')} aria-hidden="true">
      <div className={styles.chrome}>
        <span className={styles.lights}>
          <span />
          <span />
          <span />
        </span>
        <span className={styles.title}>{CHROME[kind]}</span>
        <span className={styles.state}>recorded</span>
      </div>
      <div className={styles.body}>
        {data ? (
          <Body data={data} />
        ) : (
          <div className={styles.log}>
            <p className={styles.dim}>loading recorded api data …</p>
          </div>
        )}
      </div>
      <span className={styles.scan} />
    </div>
  );
}
