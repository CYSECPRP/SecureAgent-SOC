import { useEffect, useRef, useState } from 'react';
import { loadSnapshot, type Snapshot } from '../../api/demo';

export type FeedKind = 'ingest' | 'shield' | 'verdict' | 'ledger' | 'live';

export type FeedEvent = {
  id: number;
  time: string;
  kind: FeedKind;
  text: string;
};

type Step = Pick<FeedEvent, 'kind' | 'text'>;

/** The recorded run as a timeline: each alert is ingested, screened by SC1, triaged, then signed into the ledger. */
function buildScript(snapshot: Snapshot): Step[] {
  const alerts = [...(snapshot.alerts ?? [])].sort(
    (a, b) => Date.parse(a.created_at ?? '') - Date.parse(b.created_at ?? ''),
  );
  const ledger: any[] = snapshot.ledger_records?.entries ?? [];
  const steps: Step[] = [];
  alerts.forEach((alert, index) => {
    const taint = Number(alert.taint_score ?? 0);
    const route = `${alert.source_ip || 'external'} → ${alert.destination_ip || alert.hostname || 'internal'}`;
    steps.push({
      kind: 'ingest',
      text: `${String(alert.source ?? 'log').toLowerCase()} · ${route} · τ ${taint.toFixed(2)}`,
    });
    if (taint >= 0.4)
      steps.push({ kind: 'shield', text: `untrusted text isolated before triage · τ ${taint.toFixed(2)}` });
    const triage = snapshot.triage?.[alert.id];
    if (triage) {
      const agent = String(triage.assigned_specialist ?? 'triage_agent').replace(/_agent$/i, '');
      const verdict = triage.final_verdict?.decision ?? 'INVESTIGATED';
      const tier = String(triage.autonomy_evaluation?.tier ?? '').split('_')[0];
      steps.push({ kind: 'verdict', text: `${agent} → ${verdict}${tier ? ` · ${tier}` : ''}` });
    }
    const entry = ledger[index];
    if (entry)
      steps.push({
        kind: 'ledger',
        text: `entry #${entry.index} signed · ${String(entry.current_hash).slice(0, 12)}…`,
      });
  });
  return steps;
}

/**
 * Replays the recorded demo as a live-looking event stream (newest first). Labelled as a replay wherever it is shown.
 */
export function useDemoReplay(enabled: boolean, onEvent?: (event: FeedEvent) => void, every = 1500) {
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const callback = useRef(onEvent);
  callback.current = onEvent;

  useEffect(() => {
    setEvents([]);
    if (!enabled) return;
    let active = true;
    let timer = 0;
    let cursor = 0;
    loadSnapshot()
      .then((snapshot) => {
        const script = buildScript(snapshot);
        if (!active || !script.length) return;
        const step = () => {
          cursor += 1;
          const event: FeedEvent = {
            ...script[(cursor - 1) % script.length],
            id: cursor,
            time: new Date().toLocaleTimeString('en-GB'),
          };
          setEvents((previous) => [event, ...previous].slice(0, 12));
          callback.current?.(event);
          timer = window.setTimeout(step, every * (0.7 + Math.random() * 0.6));
        };
        timer = window.setTimeout(step, 400);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [enabled, every]);

  return events;
}
