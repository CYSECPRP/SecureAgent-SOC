import React, { useEffect, useState } from 'react';
import {
  GitGraph,
  CheckCircle,
  XCircle,
  ShieldAlert,
  Terminal,
  Activity,
  ArrowLeft,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { EvidenceDAG } from '../components/EvidenceDAG';
import { AutonomyGateBar } from '../components/AutonomyGateBar';
import { CritiqueDebate } from '../components/CritiqueDebate';
import { TriageResponse } from '../api/types';
import { getCachedTriage, submitAnalystFeedback, triageAlert } from '../api/client';

interface IncidentDetailsPageProps {
  triageData: TriageResponse | null;
  onUpdateIncident?: (updated: TriageResponse) => void;
  onBack: () => void;
}

const formatSpecialistName = (name: string) => {
  if (!name) return 'AI SECURITY SPECIALIST';
  return name
    .replace(/_agent/gi, ' Specialist')
    .replace(/N1\s*Graph\s*Validator/gi, 'Network Path Validator')
    .replace(/_/g, ' ')
    .toUpperCase();
};

export const IncidentDetailsPage: React.FC<IncidentDetailsPageProps> = ({ triageData, onUpdateIncident, onBack }) => {
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fallback poll while background LLM swarm is running in case WebSocket missed a frame
  useEffect(() => {
    if (!triageData || triageData.swarm_status !== 'RUNNING' || !onUpdateIncident) return;
    const poll = setInterval(async () => {
      try {
        const latest = await getCachedTriage(triageData.alert_id);
        if (latest && latest.swarm_status !== 'RUNNING') {
          onUpdateIncident({
            ...triageData,
            swarm_status: latest.swarm_status,
            critique_rounds: latest.critique_rounds,
            critique_history: latest.critique_history,
            swarm_stages: latest.swarm_stages,
            swarm_timings: latest.swarm_timings,
            xai_dag: latest.xai_dag,
          });
        }
      } catch {
        // Ignore transient poll errors while background task runs
      }
    }, 2500);
    return () => clearInterval(poll);
  }, [triageData?.alert_id, triageData?.swarm_status, onUpdateIncident]);

  if (!triageData) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center text-slate-400 gap-3">
        <GitGraph className="w-12 h-12 text-slate-600" />
        <p className="text-sm">No incident currently loaded in investigation console.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white font-medium"
        >
          &larr; Return to Security Alerts
        </button>
      </div>
    );
  }

  const {
    alert_id,
    incident_id,
    assigned_specialist,
    specialist_hypothesis,
    final_verdict,
    egs_score,
    autonomy_evaluation,
    xai_dag,
    critique_history,
    critique_rounds,
    swarm_status,
    cache_hit,
    swarm_timings,
    execution_timings,
  } = triageData;

  const handleForceRefresh = async () => {
    if (!onUpdateIncident) return;
    setIsRefreshing(true);
    try {
      const fresh = await triageAlert(alert_id, true);
      onUpdateIncident(fresh);
    } catch (e: any) {
      alert(`Re-run failed: ${e?.response?.data?.detail || e.message}`);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleAnalystDecision = async (verdict: 'CONFIRM' | 'OVERRIDE', action?: string) => {
    setIsSubmitting(true);
    try {
      const res = await submitAnalystFeedback(incident_id, verdict, action);
      setFeedbackStatus(`Recorded: ${res.verdict} (Agent trust updated: ${res.new_trust_score.toFixed(2)})`);
    } catch (e: any) {
      alert(`Feedback submission failed: ${e.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header with Return Button & Incident ID */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-white font-mono">{incident_id}</h1>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/60 border border-cyan-500/40 text-cyan-400">
                {formatSpecialistName(assigned_specialist)}
              </span>
              {cache_hit && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300">
                  Cached Result
                </span>
              )}
              {swarm_status === 'RUNNING' && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-300 animate-pulse">
                  Background LLM Critique Running...
                </span>
              )}
              {swarm_status === 'COMPLETED' && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-purple-950/60 border border-purple-500/40 text-purple-300">
                  Deep LLM Critique Complete
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Investigation Evidence &bull; Two-Way Critique Review &bull; Factual Grounding Verification
            </p>
          </div>
        </div>

        {/* Verdict Callout Pill + Re-run button */}
        <div className="flex items-center gap-3">
          {onUpdateIncident && (
            <button
              onClick={handleForceRefresh}
              disabled={isRefreshing}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs text-slate-200 font-medium flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Re-run AI Swarm'}</span>
            </button>
          )}
          <div className="verdict-stamp px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-right">
            <span className="text-[10px] text-slate-400 block font-sans uppercase">AI Specialist Conclusion</span>
            <span className="text-sm font-bold text-rose-400 font-mono">
              {final_verdict?.decision || 'INVESTIGATED'} ({final_verdict?.severity || 'HIGH'})
            </span>
          </div>
        </div>
      </div>

      {/* Analyst Action Banner (Human-in-the-Loop Governance Console) */}
      <div className="p-4 rounded-xl border border-cyan-500/30 bg-slate-900/80 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-cyan-400 font-sans tracking-wider block">
            Human Reviewer Action
          </span>
          <span className="text-xs text-slate-300">
            Confirming increases AI trust rating (<span className="text-emerald-400">+0.02</span>). Overriding marks
            false alarm and adjusts learning model (<span className="text-rose-400">-0.20</span>).
          </span>
          {feedbackStatus && <span className="block mt-1 text-xs text-emerald-400 font-mono">{feedbackStatus}</span>}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => handleAnalystDecision('CONFIRM')}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-semibold text-xs tracking-wider transition-all flex items-center gap-1.5"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Confirm Findings</span>
          </button>

          <button
            onClick={() => handleAnalystDecision('OVERRIDE', 'BENIGN_ANALYST_OVERRIDE')}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/40 text-rose-400 font-semibold text-xs tracking-wider transition-all flex items-center gap-1.5"
          >
            <XCircle className="w-4 h-4" />
            <span>Mark as False Alarm (Override)</span>
          </button>
        </div>
      </div>

      {/* Autonomy Gate Bar (Decision Guardrails) */}
      <AutonomyGateBar evaluation={autonomy_evaluation} />

      {/* Interactive Evidence DAG (Workflow View) */}
      <EvidenceDAG xaiDag={xai_dag} />

      {/* Two Column Layout: Specialist Summary & Reviewer Critique */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Specialist Reasoning Trace */}
        <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-md space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-800 text-sm font-semibold text-white">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <span>AI Specialist Summary &amp; Explanation</span>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-950/80 border border-slate-800/80 font-sans text-xs leading-relaxed text-slate-200">
            {specialist_hypothesis || 'Specialist completed analysis.'}
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between font-sans pt-1">
            <span>Assigned Specialist: {formatSpecialistName(assigned_specialist)}</span>
            <span>Evidence Accuracy Score: {egs_score.toFixed(2)} (Verified)</span>
          </div>
        </div>

        {/* Critique Agent Debate Accordion */}
        <CritiqueDebate history={critique_history} critiqueRounds={critique_rounds} />
      </div>

      {/* Stage-by-Stage Execution Runtime Breakdown */}
      {[
        {
          title: 'Fast Triage Execution Runtime (<0.2s Path)',
          timings: execution_timings,
          barColor: 'bg-cyan-500',
          textColor: 'text-cyan-400',
          pillClass: 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300',
        },
        {
          title: 'Background Multi-Agent LLM Swarm Runtime',
          timings: swarm_timings,
          barColor: 'bg-purple-500',
          textColor: 'text-purple-400',
          pillClass: 'bg-purple-950/60 border-purple-500/40 text-purple-300',
        },
      ].map(({ title, timings, barColor, textColor, pillClass }) =>
        timings ? (
          <div
            key={title}
            className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-md space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Clock className={`w-4 h-4 ${textColor}`} />
                <span>{title}</span>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className={`px-2.5 py-1 rounded-full border ${pillClass}`}>
                  Total: {timings.total_ms.toFixed(2)} ms ({timings.total_seconds.toFixed(3)} s)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(timings.stages_ms || {}).map(([stage, ms]) => {
                const pct = timings.total_ms > 0 ? Math.min(100, (ms / timings.total_ms) * 100) : 0;
                return (
                  <div key={stage} className="p-3 rounded-lg bg-slate-950/80 border border-slate-800/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-300">{stage}</span>
                      <span className={`${textColor} font-semibold`}>
                        {ms.toFixed(2)} ms ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full ${barColor} rounded-full`} style={{ width: `${Math.max(2, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null,
      )}
    </div>
  );
};
