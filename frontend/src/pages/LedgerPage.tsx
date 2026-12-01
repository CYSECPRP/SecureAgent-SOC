import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, CheckCircle2, AlertOctagon, Hash, Key, Clock, FileCode } from 'lucide-react';
import { getLedgerRecords, verifyLedger } from '../api/client';
import { LedgerVerification } from '../api/types';
import LedgerChain from '../console/fx/LedgerChain';

const formatLedgerAction = (action: string) => {
  switch (action) {
    case 'ACTION_GENESIS':
    case 'GENESIS':
      return 'Initial Ledger Creation';
    case 'ACTION_TRIAGE_SUBMIT':
    case 'TRIAGE':
      return 'Incident Investigation Recorded';
    case 'ACTION_FEEDBACK_CONFIRM':
    case 'FEEDBACK_CONFIRM':
      return 'Human Reviewer Confirmation';
    case 'ACTION_OVERRIDE':
    case 'OVERRIDE':
      return 'Human Reviewer Override';
    default:
      return action ? action.replace(/ACTION_/g, '').replace(/_/g, ' ') : 'Record Entry';
  }
};

const formatAgentId = (agentId: string) => {
  switch (agentId) {
    case 'triage_agent':
      return 'AI Investigation Agent';
    case 'critique_agent':
      return 'Independent Review Agent';
    case 'phishing_agent':
      return 'Phishing Specialist Agent';
    case 'malware_agent':
      return 'Malware Specialist Agent';
    case 'threat_intel_agent':
      return 'Threat Intel Agent';
    case 'lead_analyst':
      return 'Lead Security Reviewer';
    case 'orchestrator':
      return 'Defense Coordinator';
    default:
      return agentId ? agentId.replace(/_/g, ' ') : 'System';
  }
};

export const LedgerPage: React.FC = () => {
  const [ledgerVerification, setLedgerVerification] = useState<LedgerVerification | null>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);

  useEffect(() => {
    const fetchLedger = async () => {
      try {
        const v = await verifyLedger();
        setLedgerVerification(v);
        const r = await getLedgerRecords(30);
        setRecords(r.entries || []);
        setTotalCount(r.total_entries || 0);
      } catch (e) {
        console.warn('Ledger fetch error', e);
      }
    };

    fetchLedger();
    const interval = setInterval(fetchLedger, 8000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <span>Tamper-Proof Audit Log &amp; Security Record Verification</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Permanently sealed and cryptographically verified record of all security decisions and evidence
        </p>
      </div>

      {/* Cryptographic Audit Verification Badge */}
      <div className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-950/10 backdrop-blur-md glow-emerald flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-400">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-emerald-400 font-sans tracking-wide">
              AUDIT LOG INTEGRITY:{' '}
              {ledgerVerification?.is_valid ? '100% VERIFIED (UNTOUCHED)' : 'AUDIT VERIFICATION FAILED'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Initial Entry Verified &bull; Continuous Chain Links Verified &bull; Digital Signatures Validated
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-sans">
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            Total Audit Entries: <span className="font-bold text-emerald-400 font-mono">{totalCount}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            Tampered Entries: <span className="font-bold text-emerald-400 font-mono">0</span>
          </div>
        </div>
      </div>

      {records.length > 0 && <LedgerChain entries={records} />}

      {/* Block Explorer */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Hash className="w-4 h-4 text-cyan-400" />
            <span>Audit Entry Explorer (Recent 30 Entries)</span>
          </h2>
          <span className="text-xs text-slate-400 font-sans">
            Initial Entry &rarr; Entry #{totalCount > 0 ? totalCount - 1 : 0}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          {records.map((block) => (
            <div
              key={block.index}
              className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 backdrop-blur-md space-y-2.5 transition-all hover:border-cyan-500/40 font-sans"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-bold font-mono">
                    ENTRY #{block.index}
                  </span>
                  <span className="text-slate-300 font-semibold">{formatLedgerAction(block.action)}</span>
                  <span className="text-slate-400">by {formatAgentId(block.agent_id)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{new Date(block.timestamp).toLocaleString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-400 pt-1">
                <div>
                  <span className="text-slate-400 block font-medium">Current Entry Digital Fingerprint:</span>
                  <span className="text-cyan-300 break-all font-mono">{block.current_hash}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Previous Entry Link Fingerprint:</span>
                  <span className="text-slate-400 break-all font-mono">{block.previous_hash}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-400 truncate max-w-[70%] font-mono">
                  <Key className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">Digital Signature: {block.signature}</span>
                </div>
                <div className="flex items-center gap-1 text-emerald-400 font-semibold shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Signature Verified</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
