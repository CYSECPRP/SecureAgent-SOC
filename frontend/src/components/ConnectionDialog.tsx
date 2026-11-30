import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Database, Loader2, Radio, X } from 'lucide-react';
import { checkConnection } from '../api/client';
import { DEFAULT_API_BASE, Mode, normalizeApiBase, setConnection, useConnection } from '../api/connection';

const CODESPACES_URL = 'https://codespaces.new/CYSECPRP/SecureAgent-SOC?quickstart=1';

interface ConnectionDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Lets a visitor choose between the recorded demo and a live backend (URL + optional API key). */
export const ConnectionDialog: React.FC<ConnectionDialogProps> = ({ open, onClose }) => {
  const connection = useConnection();
  const [mode, setMode] = useState<Mode>(connection.mode);
  const [apiBase, setApiBase] = useState(connection.apiBase === DEFAULT_API_BASE ? '' : connection.apiBase);
  const [apiKey, setApiKey] = useState(connection.apiKey);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(connection.mode);
    setApiBase(connection.apiBase === DEFAULT_API_BASE ? '' : connection.apiBase);
    setApiKey(connection.apiKey);
    setResult(null);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const target = {
    mode,
    apiBase: normalizeApiBase(apiBase),
    apiKey: apiKey.trim(),
  };

  const save = async () => {
    if (mode === 'demo') {
      setConnection({ ...target, mode: 'demo' });
      onClose();
      return;
    }
    setChecking(true);
    const check = await checkConnection(target);
    setChecking(false);
    setResult(check);
    if (check.ok) {
      setConnection(target);
      onClose();
    }
  };

  const test = async () => {
    setChecking(true);
    setResult(await checkConnection(target));
    setChecking(false);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="connection-title"
        className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl shadow-cyan-500/10"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <h2 id="connection-title" className="text-base font-semibold text-white">
            Data source
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Data source">
            {(
              [
                {
                  value: 'demo',
                  label: 'Recorded demo',
                  hint: 'Real API answers, saved',
                  icon: Database,
                },
                {
                  value: 'live',
                  label: 'Live backend',
                  hint: 'Your running API',
                  icon: Radio,
                },
              ] as const
            ).map((option) => {
              const Icon = option.icon;
              const active = mode === option.value;
              return (
                <button
                  key={option.value}
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setMode(option.value);
                    setResult(null);
                  }}
                  className={`text-left p-3 rounded-xl border transition-colors ${
                    active
                      ? 'border-cyan-500/60 bg-cyan-500/10'
                      : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`flex items-center gap-2 text-sm font-semibold ${active ? 'text-cyan-300' : 'text-slate-200'}`}
                  >
                    <Icon className="w-4 h-4" />
                    {option.label}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{option.hint}</div>
                </button>
              );
            })}
          </div>

          {mode === 'demo' ? (
            <p className="text-xs text-slate-400 leading-relaxed">
              The dashboard replays answers that the SecureAgent-SOC API gave for ten synthetic sample alerts. Nothing
              you do here changes any data.
            </p>
          ) : (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-300">Backend address</span>
                <input
                  autoFocus
                  value={apiBase}
                  onChange={(event) => setApiBase(event.target.value)}
                  placeholder={`${DEFAULT_API_BASE} (same server) or https://<name>-8000.app.github.dev`}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
                  spellCheck={false}
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-300">API key (only if the backend sets API_KEYS)</span>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  autoComplete="off"
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
                />
                <span className="text-[11px] text-slate-500">Kept in this browser tab only.</span>
              </label>

              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-400 space-y-1.5">
                <div className="font-semibold text-slate-200">No backend yet? Start one for free:</div>
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    <a className="text-cyan-400 hover:underline" href={CODESPACES_URL} target="_blank" rel="noreferrer">
                      Open the project in GitHub Codespaces
                    </a>{' '}
                    and wait until it says the website is on port 5173.
                  </li>
                  <li>Easiest: use the website on port 5173 there. It is already connected.</li>
                  <li>
                    Or, in the <b>Ports</b> tab, right-click port 8000, choose <b>Port Visibility &gt; Public</b>, copy
                    its address and paste it above.
                  </li>
                </ol>
              </div>
            </div>
          )}

          {result && (
            <div
              role="status"
              className={`flex items-start gap-2 text-xs rounded-lg p-3 border ${
                result.ok
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-950/30 text-amber-200'
              }`}
            >
              {result.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{result.message}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-slate-800">
          {mode === 'live' && (
            <button
              onClick={test}
              disabled={checking}
              className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 border border-slate-700 hover:bg-slate-800 disabled:opacity-50"
            >
              Test connection
            </button>
          )}
          <button
            onClick={save}
            disabled={checking}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 disabled:opacity-50 flex items-center gap-2"
          >
            {checking && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {mode === 'live' ? 'Connect' : 'Use demo data'}
          </button>
        </div>
      </div>
    </div>
  );
};
