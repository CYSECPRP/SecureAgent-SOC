import React, { useMemo } from 'react';
import { ReactFlow, Background, Controls, Node, Edge, MarkerType } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { CheckCircle2, AlertOctagon, GitCommit } from 'lucide-react';
import { XAIDAG } from '../api/types';

interface EvidenceDAGProps {
  xaiDag?: XAIDAG;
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
    .replace(/\bCasset\s*=\s*/gi, 'Asset Importance: ')
    .replace(/\bL1_LOW_RISK_AUTO\b/g, 'Level 1: Safe for Automatic Action')
    .replace(/\bL2_AUGMENTED_TRIAGE\b/g, 'Level 2: Assisted Analysis')
    .replace(/\bL4_MANDATORY_GATE\b/g, 'Level 4: High-Risk Action (Human Sign-off)')
    .replace(/\(L([0-4])\)/g, '(Level $1)')
    .replace(/\bSystem-2 Critique\b/gi, 'Independent Review');
};

export const EvidenceDAG: React.FC<EvidenceDAGProps> = ({ xaiDag }) => {
  if (!xaiDag || !xaiDag.nodes || xaiDag.nodes.length === 0) {
    return (
      <div className="h-[480px] rounded-xl border border-slate-800 bg-slate-900/30 flex flex-col items-center justify-center text-slate-400 text-sm gap-2">
        <GitCommit className="w-8 h-8 text-slate-600 animate-pulse" />
        <span>
          No visual investigation workflow generated yet. Select or investigate an incident to display the flow.
        </span>
      </div>
    );
  }

  const { nodes: rawNodes, edges: rawEdges, egs_score, is_grounded, verdict } = xaiDag;

  // Transform backend ReactFlow nodes to styled React Flow nodes
  const flowNodes: Node[] = useMemo(() => {
    return rawNodes.map((n, index) => {
      const isEvidence = n.data?.nodeType === 'evidence' || n.id.startsWith('E');
      const isCritique = n.data?.nodeType === 'critique' || n.id.startsWith('CR');
      const isClaim = (n.data?.nodeType === 'claim' || n.id.startsWith('C')) && !isCritique;
      const isVerdict = n.data?.nodeType === 'verdict' || n.id.startsWith('V');

      let borderColor = 'border-slate-700 bg-slate-900/90 text-slate-200';
      let nodeLabel = 'ITEM';
      let displayId = n.id;
      if (isEvidence) {
        borderColor = 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200 glow-emerald';
        nodeLabel = 'VERIFIED EVIDENCE';
        displayId = n.id.replace(/^E/, 'EVIDENCE ');
      } else if (isCritique) {
        borderColor = 'border-purple-500/60 bg-purple-950/40 text-purple-200 glow-purple';
        nodeLabel = 'INDEPENDENT REVIEW';
        displayId = n.id.replace(/^CR/, 'REVIEW ');
      } else if (isClaim) {
        borderColor = 'border-cyan-500/60 bg-cyan-950/40 text-cyan-200 glow-cyan';
        nodeLabel = 'AGENT FINDING';
        displayId = n.id.replace(/^C/, 'FINDING ');
      } else if (isVerdict) {
        borderColor = 'border-rose-500/60 bg-rose-950/40 text-rose-200 glow-rose';
        nodeLabel = 'DECISION VERDICT';
        displayId = 'FINAL VERDICT';
      }

      return {
        id: n.id,
        position: n.position || { x: 100, y: 100 },
        data: {
          label: (
            <div className="p-3 max-w-[280px] text-left">
              <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-white/10 font-mono text-[10px]">
                <span className="font-bold uppercase tracking-wider">{displayId}</span>
                <span className="opacity-80 font-sans">{nodeLabel}</span>
              </div>
              <div className="text-xs font-sans leading-snug line-clamp-3">{toHumanWords(n.data?.label || '')}</div>
              {n.data?.confidence !== undefined && (
                <div className="mt-2 text-[10px] font-sans text-cyan-300">
                  Confidence: {(n.data.confidence * 100).toFixed(0)}%
                </div>
              )}
            </div>
          ),
        },
        style: {
          padding: 0,
          borderRadius: '12px',
          borderWidth: '1px',
          backdropFilter: 'blur(8px)',
          animationDelay: `${index * 140}ms`,
        },
        className: `${borderColor} dag-node`,
      };
    });
  }, [rawNodes]);

  const flowEdges: Edge[] = useMemo(() => {
    return rawEdges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      animated: true,
      style: { stroke: 'rgba(255, 255, 255, 0.5)', strokeWidth: 1.5 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: 'rgba(255, 255, 255, 0.6)',
      },
    }));
  }, [rawEdges]);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/40 backdrop-blur-md overflow-hidden flex flex-col">
      {/* Evidence Grounding Score (EGS) Bar */}
      <div className="px-5 py-3 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="text-xs font-semibold text-slate-300">Evidence &amp; Findings Verification Flow</div>
          <span className="text-[10px] font-sans text-slate-400">
            Verification Check: Every finding must cite verified proof
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-sans border ${
              is_grounded
                ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-400 glow-emerald'
                : 'bg-rose-950/40 border-rose-500/50 text-rose-400 glow-rose'
            }`}
          >
            {is_grounded ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertOctagon className="w-3.5 h-3.5" />}
            <span className="font-mono">Evidence Score: {egs_score.toFixed(2)}</span>
            <span className="text-[10px] opacity-80">
              ({is_grounded ? 'Verified by Real Evidence' : 'Warning: Missing Supporting Evidence'})
            </span>
          </div>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="h-[460px] w-full">
        <ReactFlow nodes={flowNodes} edges={flowEdges} fitView attributionPosition="bottom-right">
          <Background color="#2a2a28" gap={20} size={1} />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
};
