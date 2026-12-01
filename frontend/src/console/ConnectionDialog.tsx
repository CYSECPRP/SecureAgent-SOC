import { useEffect, useState } from 'react';
import { checkConnection } from '../api/client';
import { DEFAULT_API_BASE, normalizeApiBase, setConnection, useConnection, type Mode } from '../api/connection';
import { CODESPACES } from '../site/content';
import Button from '../components/ui/Button';
import Icon from '../components/ui/Icon';
import styles from './Console.module.css';

const CHOICES: { value: Mode; label: string; hint: string }[] = [
  { value: 'demo', label: 'Recorded demo', hint: 'Real API answers, saved by CI' },
  { value: 'live', label: 'Live backend', hint: 'Your running SecureAgent-SOC API' },
];

/** Lets a visitor choose between the recorded demo and a live backend (URL + optional API key). */
export default function ConnectionDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const connection = useConnection();
  const [mode, setMode] = useState<Mode>(connection.mode);
  const [apiBase, setApiBase] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setMode(connection.mode);
    setApiBase(connection.apiBase === DEFAULT_API_BASE ? '' : connection.apiBase);
    setApiKey(connection.apiKey);
    setResult(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const target = { mode, apiBase: normalizeApiBase(apiBase), apiKey: apiKey.trim() };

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
    <div className={styles.overlay} onClick={onClose} data-lenis-prevent="">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="connection-title"
        className={styles.dialog}
        onClick={(event) => event.stopPropagation()}
      >
        <span className={styles.plus} data-pos="tl" aria-hidden="true">
          +
        </span>
        <span className={styles.plus} data-pos="br" aria-hidden="true">
          +
        </span>
        <div className={styles.dialogHead}>
          <h2 id="connection-title">
            &gt; data_source<span className={styles.caret}>_</span>
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        <div className={styles.choice} role="radiogroup" aria-label="Data source">
          {CHOICES.map((choice) => (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={mode === choice.value}
              className={styles.choiceButton}
              onClick={() => {
                setMode(choice.value);
                setResult(null);
              }}
            >
              <span>{choice.label}</span>
              <span className={styles.choiceHint}>{choice.hint}</span>
            </button>
          ))}
        </div>

        {mode === 'demo' ? (
          <p className={styles.dialogText}>
            The dashboard replays answers that the SecureAgent-SOC API gave for ten synthetic sample alerts. Nothing you
            do here changes any data.
          </p>
        ) : (
          <>
            <label className={styles.field}>
              <span className={styles.label}>01 · Backend address</span>
              <input
                autoFocus
                className={styles.input}
                value={apiBase}
                onChange={(event) => setApiBase(event.target.value)}
                placeholder={`${DEFAULT_API_BASE} (same server) or https://<name>-8000.app.github.dev`}
                spellCheck={false}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>02 · API key (only if the backend sets API_KEYS)</span>
              <input
                type="password"
                className={styles.input}
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                autoComplete="off"
              />
              <span className={styles.hint}>Not saved: enter it again after a reload.</span>
            </label>
            <ol className={styles.steps}>
              <li>
                <a href={CODESPACES} target="_blank" rel="noopener noreferrer">
                  Open the project in GitHub Codespaces ↗
                </a>{' '}
                and wait until the website runs on port 5173 — that copy is already connected.
              </li>
              <li>Or: Ports tab → port 8000 → Port Visibility: Public, then paste its address above.</li>
            </ol>
          </>
        )}

        {result ? (
          <p className={styles.result} data-ok={result.ok ? 'true' : 'false'} role="status">
            {result.message}
          </p>
        ) : null}

        <div className={styles.dialogActions}>
          {mode === 'live' ? (
            <Button onClick={test} disabled={checking}>
              Test connection
            </Button>
          ) : null}
          <Button onClick={save} variant="solid" icon="arrow-right" disabled={checking}>
            {checking ? 'Checking…' : mode === 'live' ? 'Connect' : 'Use demo data'}
          </Button>
        </div>
      </div>
    </div>
  );
}
