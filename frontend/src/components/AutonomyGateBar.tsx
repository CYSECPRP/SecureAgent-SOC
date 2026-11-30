import React from 'react';
import { ShieldAlert, ShieldCheck, UserCheck, AlertTriangle } from 'lucide-react';
import { AutonomyEvaluation } from '../api/types';

interface AutonomyGateBarProps {
  evaluation?: AutonomyEvaluation;
}

export const AutonomyGateBar: React.FC<AutonomyGateBarProps> = ({ evaluation }) => {
  if (!evaluation) {
    return (
      <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 text-slate-400 text-xs text-center">
        No active decision guardrail evaluation for this incident.
      </div>
    );
  }

  const { aei_score, tier, action, rationale, requires_human_approval, breakdown } = evaluation;

  const getTierInfo = (t: string) => {
    switch (t) {
      case 'L0':
      case 'L1':
      case 'L1_LOW_RISK_AUTO':
        return {
          badge: 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 glow-emerald',
          icon: ShieldCheck,
          text: 'Level 1: Safe for Automatic Action',
        };
      case 'L2':
      case 'L3':
      case 'L2_AUGMENTED_TRIAGE':
      case 'L3_COLLABORATIVE':
        return {
          badge: 'bg-amber-500/10 border-amber-500/40 text-amber-400 glow-amber',
          icon: AlertTriangle,
          text: 'Level 2: Assisted Analysis (Human Review Required)',
        };
      case 'L4':
      case 'L4_MANDATORY_GATE':
        return {
          badge: 'bg-rose-500/10 border-rose-500/40 text-rose-400 glow-rose',
          icon: ShieldAlert,
          text: 'Level 4: High-Risk Action (Human Approval Required)',
        };
      default:
        return {
          badge: 'bg-slate-800 border-slate-700 text-slate-300',
          icon: UserCheck,
          text: t.startsWith('L') ? `Level ${t.slice(1)}: Human Review Required` : t,
        };
    }
  };

  const formatAction = (act: string) => {
    switch (act) {
      case 'AUTO_CLOSE':
      case 'AUTO_CLOSE_AND_LOG':
        return 'Safe for Automatic Incident Resolution';
      case 'ESCALATE_TO_ANALYST':
        return 'Escalate for Human Analyst Investigation';
      case 'REQUIRE_EXPLICIT_APPROVAL':
        return 'Explicit Human Sign-Off Mandatory Before Any Defense Action';
      default:
        return act;
    }
  };

  const tierInfo = getTierInfo(tier);
  const TierIcon = tierInfo.icon;

  return (
    <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-md space-y-4">
      {/* Header and Tier Badge */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <span>AI Decision Safety &amp; Approval Rating</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Evaluation Factors: Agent Trust (40%) + Decision Certainty (35%) + Asset Protection (25%)
          </p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-sans ${tierInfo.badge}`}>
          <TierIcon className="w-4 h-4" />
          <span>{tierInfo.text}</span>
        </div>
      </div>

      {/* Decision Safety Progress Bar */}
      <div>
        <div className="flex justify-between items-center text-xs mb-1.5 font-sans">
          <span className="text-slate-400">Safety Confidence Score:</span>
          <span className="text-lg font-bold text-cyan-400 font-mono">{aei_score.toFixed(3)}</span>
        </div>
        <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden flex">
          <div
            className={`h-full transition-all duration-500 ${
              aei_score >= 0.85 ? 'bg-emerald-500' : aei_score >= 0.6 ? 'bg-amber-500' : 'bg-rose-500'
            }`}
            style={{ width: `${Math.min(Math.max(aei_score * 100, 5), 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-slate-400 font-sans mt-1">
          <span>0.0 (High Risk / Requires Human)</span>
          <span>0.60 (Needs Review)</span>
          <span>0.85 (Safe to Automate)</span>
          <span>1.0 (Highest Confidence)</span>
        </div>
      </div>

      {/* Mathematical Factor Breakdown */}
      <div className="grid grid-cols-3 gap-3 text-xs font-sans pt-2 border-t border-slate-800/80">
        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <div className="text-slate-400 text-[11px]">AI Reliability Rating</div>
          <div className="text-sm font-bold text-white mt-0.5 font-mono">
            {(breakdown.raw_trust).toFixed(2)}{' '}
            <span className="text-[10px] text-slate-400 font-normal font-sans">(40% Weight)</span>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <div className="text-slate-400 text-[11px]">Decision Certainty &amp; Consistency</div>
          <div className="text-sm font-bold text-white mt-0.5 font-mono">
            {(1 - breakdown.raw_entropy).toFixed(2)}{' '}
            <span className="text-[10px] text-slate-400 font-normal font-sans">(35% Weight)</span>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <div className="text-slate-400 text-[11px]">System Asset Protection Level</div>
          <div className="text-sm font-bold text-white mt-0.5 font-mono">
            {(1 - breakdown.raw_criticality).toFixed(2)}{' '}
            <span className="text-[10px] text-slate-400 font-normal font-sans">(25% Weight)</span>
          </div>
        </div>
      </div>

      {/* Rationale and Human Requirement */}
      <div className="space-y-2">
        <div className="text-xs bg-slate-950/40 p-3 rounded-lg border border-slate-800 text-slate-300 flex items-start gap-2">
          <span className="text-cyan-400 font-semibold shrink-0">Decision Reason:</span>
          <span className="leading-relaxed">{rationale}</span>
        </div>
        {action && (
          <div className="text-xs bg-slate-950/40 px-3 py-2 rounded-lg border border-slate-800 text-slate-300 flex items-center justify-between">
            <span className="text-slate-400 font-medium">Recommended Action:</span>
            <span className="font-semibold text-emerald-400">{formatAction(action)}</span>
          </div>
        )}
      </div>
    </div>
  );
};

