import React from 'react';
import { MessageSquareCode, ShieldAlert, CheckCircle2, ChevronRight } from 'lucide-react';

interface DebateTurn {
  round: number;
  agent: string;
  role: string;
  content: string;
}

interface CritiqueDebateProps {
  history?: DebateTurn[];
  critiqueRounds?: number;
}

const toHumanWords = (text: string): string => {
  if (!text) return text;
  return text
    .replace(/\bEGS\s*=\s*/gi, 'Evidence Accuracy: ')
    .replace(/\bEGS\b/gi, 'Evidence Accuracy')
    .replace(/\bTCR\b/gi, 'Input Containment Rate')
    .replace(/\bASR\b/gi, 'Attack Success Rate')
    .replace(/\bAEI\b/gi, 'Decision Safety Rating')
    .replace(/\bCMDB\b/gi, 'System Asset Inventory')
    .replace(/\bDAG\b/gi, 'Investigation Flow')
    .replace(/\bN1\b/gi, 'Network Asset Map')
    .replace(/\bN2\b/gi, 'Critique Review')
    .replace(/\bN3\b/gi, 'Safety Watchdog')
    .replace(/\bN4\b/gi, 'Audit Log')
    .replace(/\bN5\b/gi, 'Automated Detection Rules')
    .replace(/\bSC1\b/gi, 'Input Security Shield')
    .replace(/\bSC2\b/gi, 'Security Policy Engine')
    .replace(/\btau\s*=\s*/gi, 'Risk Score: ')
    .replace(/\b\u03c4\s*=\s*/g, 'Risk Score: ')
    .replace(/\bSystem-2 Critique Agent\b/gi, 'Independent Reviewer')
    .replace(/\bSystem-2 Critique\b/gi, 'Independent Review');
};

export const CritiqueDebate: React.FC<CritiqueDebateProps> = ({ history = [], critiqueRounds = 0 }) => {
  if (history.length === 0) {
    return (
      <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 text-slate-400 text-xs text-center">
        No review debate turns recorded for this investigation.
      </div>
    );
  }

  return (
    <div className="p-5 rounded-xl border border-purple-500/20 bg-slate-900/60 backdrop-blur-md space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded-lg text-purple-400">
            <MessageSquareCode className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Self-Checking Review &amp; Critical Debate</h3>
            <p className="text-xs text-slate-400">
              Structured deliberation between Investigating Specialist and Independent Reviewer
            </p>
          </div>
        </div>
        <span className="text-xs font-sans px-2.5 py-1 rounded-full bg-purple-950/40 border border-purple-500/40 text-purple-300">
          Review Rounds: {critiqueRounds} of 2
        </span>
      </div>

      <div className="space-y-3 pt-2">
        {history.map((turn, idx) => {
          const isCritique = turn.role.toLowerCase().includes('critique');
          return (
            <div
              key={idx}
              className={`p-3.5 rounded-lg border text-xs leading-relaxed space-y-1.5 transition-all ${
                isCritique
                  ? 'bg-purple-950/20 border-purple-500/30 text-purple-200 ml-4'
                  : 'bg-cyan-950/20 border-cyan-500/30 text-cyan-200 mr-4'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px] pb-1 border-b border-white/5">
                <div className="flex items-center gap-1.5 font-semibold">
                  {isCritique ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                  <span>
                    {toHumanWords(turn.agent).toUpperCase()} ({turn.role})
                  </span>
                </div>
                <span className="text-slate-400">Round {turn.round}</span>
              </div>
              <div className="whitespace-pre-wrap font-sans">{toHumanWords(turn.content)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
