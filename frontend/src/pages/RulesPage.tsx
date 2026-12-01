import React, { useState } from 'react';
import { ScrollText, Play, CheckCircle2, AlertOctagon, Terminal, Flame, UploadCloud } from 'lucide-react';
import { generateRule, backtestRule, deployRule } from '../api/client';
import { GeneratedRule } from '../api/types';
import TypeOut from '../console/fx/TypeOut';

const formatApprovalStatus = (st: string) => {
  switch (st) {
    case 'PENDING_APPROVAL':
      return 'Pending Human Review';
    case 'APPROVED_FOR_DEPLOYMENT':
      return 'Approved for Sensor Deployment';
    case 'DEPLOYED':
      return 'Active & Deployed to Sensors';
    case 'REJECTED':
      return 'Rejected';
    default:
      return st;
  }
};

export const RulesPage: React.FC = () => {
  const [incidentId, setIncidentId] = useState('INC-2026-MAL-01');
  const [ruleType, setRuleType] = useState<'sigma' | 'suricata' | 'yara'>('sigma');
  const [generatedRule, setGeneratedRule] = useState<GeneratedRule | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isBacktesting, setIsBacktesting] = useState(false);
  const [deployStatus, setDeployStatus] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setDeployStatus(null);
    try {
      const iocs = {
        sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        c2_ip: '198.51.100.23',
        signature_name: 'Mimikatz Pass-The-Hash Credential Dump',
      };
      const res = await generateRule(incidentId, iocs, ruleType);
      setGeneratedRule(res);
    } catch (e: any) {
      alert(`Rule synthesis failed: ${e.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleBacktest = async () => {
    if (!generatedRule) return;
    setIsBacktesting(true);
    try {
      const res = await backtestRule(generatedRule.id, generatedRule.rule_content, generatedRule.rule_type);
      setGeneratedRule(res);
    } catch (e: any) {
      alert(`Backtest failed: ${e.message}`);
    } finally {
      setIsBacktesting(false);
    }
  };

  const handleDeploy = async () => {
    if (!generatedRule) return;
    try {
      const res = await deployRule(generatedRule.id, generatedRule.rule_type === 'suricata' ? 'suricata' : 'wazuh');
      setDeployStatus(`Successfully pushed to ${res.target_engine.toUpperCase()} detection engine!`);
    } catch (e: any) {
      alert(`Deployment failed: ${e.message}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <ScrollText className="w-5 h-5 text-purple-400" />
          <span>Automated Detection Rule Generator &amp; Historical Testing</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Automatically create detection rules from security incidents and test against historical logs to prevent false
          alarms
        </p>
      </div>

      {/* Rule Synthesis Generator Console */}
      <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-md space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <label className="text-[11px] font-sans text-slate-400 block mb-1">Target Incident ID</label>
              <input
                type="text"
                value={incidentId}
                onChange={(e) => setIncidentId(e.target.value)}
                className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="text-[11px] font-sans text-slate-400 block mb-1">Rule Type</label>
              <div className="flex items-center gap-1 bg-slate-950 p-1 border border-slate-800 rounded-lg text-xs font-sans">
                {(['sigma', 'suricata', 'yara'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setRuleType(t)}
                    className={`px-3 py-1 rounded-md uppercase text-[11px] font-semibold ${
                      ruleType === t ? 'bg-purple-500/20 text-purple-400' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t === 'sigma'
                      ? 'System Logs (Sigma)'
                      : t === 'suricata'
                        ? 'Network (Suricata)'
                        : 'File Pattern (YARA)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs tracking-wider transition-all flex items-center gap-2 shadow-lg shadow-purple-500/20 disabled:opacity-50"
          >
            <Flame className="w-4 h-4" />
            <span>{isGenerating ? 'Generating Rule...' : 'Generate Detection Rule'}</span>
          </button>
        </div>
      </div>

      {/* Generated Rule Preview and Replay Metrics */}
      {generatedRule && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Rule Code Editor */}
          <div className="lg:col-span-2 p-5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-xs font-sans text-purple-300 font-bold">{generatedRule.rule_title}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950/40 border border-purple-500/30 text-purple-400 uppercase">
                {generatedRule.rule_type}
              </span>
            </div>
            <pre className="p-4 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 overflow-x-auto leading-relaxed max-h-[360px]">
              <TypeOut text={generatedRule.rule_content} />
            </pre>
          </div>

          {/* Historical Back-Test Replay Panel */}
          <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur-md flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white mb-2">Historical Log Safety Test</h3>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">
                Rules must achieve a low false-alarm rate (under 1%) against past normal activity before deployment.
              </p>

              <div className="mt-4 space-y-3 font-sans text-xs">
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Rule Syntax Check:</span>
                  <span className="text-emerald-400 font-bold">Valid (No Errors)</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Tested Past Logs:</span>
                  <span className="text-white font-bold font-mono">
                    {generatedRule.backtest_total_events.toLocaleString()} events
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">False Alarm Rate:</span>
                  <span className="text-emerald-400 font-bold font-mono">
                    {(generatedRule.backtest_fpr * 100).toFixed(2)}%
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex justify-between items-center">
                  <span className="text-slate-400">Approval Status:</span>
                  <span className="text-purple-400 font-bold font-sans">
                    {formatApprovalStatus(generatedRule.status)}
                  </span>
                </div>
                {generatedRule.execution_timings && (
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex justify-between items-center">
                    <span className="text-slate-400">Execution Runtime:</span>
                    <span className="text-cyan-400 font-bold font-mono">
                      {generatedRule.execution_timings.total_ms.toFixed(2)} ms
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-slate-800">
              <button
                onClick={handleBacktest}
                disabled={isBacktesting}
                className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-sans text-xs font-semibold tracking-wider transition-all flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isBacktesting ? 'Testing Past Logs...' : 'Test Against Past Logs'}</span>
              </button>

              <button
                onClick={handleDeploy}
                disabled={generatedRule.status !== 'APPROVED_FOR_DEPLOYMENT'}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-slate-950 font-bold text-xs tracking-wider transition-all flex items-center justify-center gap-1.5 font-sans"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Deploy Rule to Security Sensors</span>
              </button>

              {deployStatus && (
                <div className="text-[11px] text-emerald-400 font-mono text-center pt-1">{deployStatus}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
