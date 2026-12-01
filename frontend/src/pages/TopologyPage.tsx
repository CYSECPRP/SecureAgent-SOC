import React, { useEffect, useState } from 'react';
import { Network, ShieldCheck, AlertOctagon, ArrowRight, Play, CheckCircle2 } from 'lucide-react';
import { getCMDBTopology, validateSSEPath } from '../api/client';

const statusLabels: Record<string, string> = {
  VERIFIED: 'Connection Allowed & Verified',
  REJECTED_POLICY_VIOLATION: 'Blocked by Network Security Policy',
  REJECTED_UNREACHABLE: 'Blocked: No Physical Network Route',
  REJECTED_UNKNOWN_HOST: 'Blocked: Unknown Device',
};

const violationLabels: Record<string, string> = {
  DMZ_TO_ISOLATED_DB_PROHIBITED: 'Direct Public-to-Database Connection Forbidden',
  UNKNOWN_SOURCE_HOST: 'Origin Device Unknown',
  UNKNOWN_DESTINATION_HOST: 'Target Device Unknown',
  NO_ROUTABLE_PATH: 'No Network Route Exists',
};

export const TopologyPage: React.FC = () => {
  const [topology, setTopology] = useState<any>(null);
  const [srcIp, setSrcIp] = useState('10.0.1.10');
  const [dstIp, setDstIp] = useState('10.0.3.50');
  const [validationResult, setValidationResult] = useState<any>(null);
  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => {
    const fetchTop = async () => {
      try {
        const data = await getCMDBTopology();
        setTopology(data);
      } catch (e) {
        console.warn('Topology fetch error', e);
      }
    };
    fetchTop();
  }, []);

  const handleValidate = async () => {
    setIsValidating(true);
    try {
      const res = await validateSSEPath(srcIp, dstIp);
      setValidationResult(res);
    } catch (e: any) {
      alert(`Validation failed: ${e.message}`);
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Network className="w-5 h-5 text-cyan-400" />
          <span>Network Asset Map &amp; Attack Path Checker</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Verifies whether network connections between computers are physically possible according to network
          architecture
        </p>
      </div>

      {/* Interactive Path Validator Testing Console */}
      <div className="p-5 rounded-xl border border-cyan-500/30 bg-slate-900/60 backdrop-blur-md space-y-4">
        <h2 className="text-sm font-semibold text-white">Network Connection Path Tester</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="text-[11px] font-sans text-slate-400 block mb-1">Origin Computer / IP Address</label>
            <select
              value={srcIp}
              onChange={(e) => setSrcIp(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="10.0.1.10">10.0.1.10 (web-prod-01 - Public Web Zone)</option>
              <option value="10.0.2.101">10.0.2.101 (ws-fin-alice - Corporate Workstation)</option>
              <option value="10.0.2.102">10.0.2.102 (ws-eng-bob - Corporate Workstation)</option>
              <option value="10.0.4.50">10.0.4.50 (bastion-admin-01 - Secure Jump Host)</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-sans text-slate-400 block mb-1">Destination Computer / IP Address</label>
            <select
              value={dstIp}
              onChange={(e) => setDstIp(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="10.0.3.50">10.0.3.50 (db-core-prod - Isolated Database)</option>
              <option value="10.0.4.10">10.0.4.10 (dc01-corp-domain - Domain Controller)</option>
              <option value="10.0.1.15">10.0.1.15 (proxy-ext-01 - Public Web Gateway)</option>
            </select>
          </div>

          <button
            onClick={handleValidate}
            disabled={isValidating}
            className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 font-sans"
          >
            <Play className="w-3.5 h-3.5 fill-slate-950" />
            <span>{isValidating ? 'Checking Connection...' : 'Check Network Connection Path'}</span>
          </button>
        </div>

        {/* Validation Result Box */}
        {validationResult && (
          <div
            className={`p-4 rounded-xl border text-xs mt-3 flex items-start gap-3 ${
              validationResult.is_valid
                ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-950/20 border-rose-500/40 text-rose-300'
            }`}
          >
            {validationResult.is_valid ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-bold flex items-center gap-2">
                <span>Result: {statusLabels[validationResult.status] || validationResult.status}</span>
                {validationResult.violation_code && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-sans">
                    {violationLabels[validationResult.violation_code] || validationResult.violation_code}
                  </span>
                )}
              </div>
              <p className="font-sans leading-relaxed">{validationResult.reason}</p>
              {validationResult.shortest_path_hops && validationResult.shortest_path_hops.length > 0 && (
                <div className="text-[11px] text-cyan-400 pt-1 font-mono">
                  Network Route: {validationResult.shortest_path_hops.join(' &rarr; ')}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Enterprise Subnets & Hosts Inventory */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-white">
          System Asset &amp; Server Inventory ({topology?.total_hosts || 0} Devices)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-sans">
          {topology?.hosts?.map((host: any) => (
            <div key={host.ip} className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 space-y-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-800 font-mono">
                <span className="font-bold text-cyan-300">{host.hostname}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">{host.subnet}</span>
              </div>
              <div className="text-slate-400 text-[11px] space-y-0.5">
                <div>
                  IP: <span className="text-slate-200 font-mono">{host.ip}</span>
                </div>
                <div>
                  OS: <span className="text-slate-200">{host.os}</span>
                </div>
                <div>
                  System Importance Level:{' '}
                  <span className="text-amber-400 font-bold font-mono">{host.criticality}</span>
                </div>
                <div>
                  Active Network Ports: <span className="text-slate-200 font-mono">{host.open_ports.join(', ')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
