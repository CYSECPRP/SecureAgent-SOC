import { useState, type FormEvent } from 'react';
import { checkConnection } from '../api/client';
import { DEFAULT_API_BASE, describeBackend, normalizeApiBase, setConnection, useConnection } from '../api/connection';
import { navigate } from '../lib/router';
import Button from '../components/ui/Button';
import FlagButton from '../components/ui/FlagButton';
import styles from './ConnectForm.module.css';

type Status = { kind: 'idle' | 'sending' | 'sent' | 'error'; message: string };

/** Points the dashboard at a running backend (or back at the recorded demo), then opens it. */
export default function ConnectForm() {
  const connection = useConnection();
  const [address, setAddress] = useState(
    connection.mode === 'live' && connection.apiBase !== DEFAULT_API_BASE ? connection.apiBase : '',
  );
  const [apiKey, setApiKey] = useState(connection.apiKey);
  const [status, setStatus] = useState<Status>({ kind: 'idle', message: '' });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const settings = { mode: 'live' as const, apiBase: normalizeApiBase(address), apiKey: apiKey.trim() };
    setStatus({ kind: 'sending', message: `Checking ${settings.apiBase} …` });
    const check = await checkConnection(settings);
    if (!check.ok) {
      setStatus({ kind: 'error', message: check.message });
      return;
    }
    setConnection(settings);
    setStatus({ kind: 'sent', message: `${check.message} Opening the dashboard …` });
    window.setTimeout(() => navigate('/dashboard'), 700);
  }

  const switchToDemo = () => {
    setConnection({ mode: 'demo' });
    navigate('/dashboard');
  };

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <span className={styles.plus} data-pos="tl" aria-hidden="true">
        +
      </span>
      <span className={styles.plus} data-pos="br" aria-hidden="true">
        +
      </span>
      <div className={styles.head}>
        <span>
          &gt; connect_backend<span className={styles.caret}>_</span>
        </span>
        <FlagButton id="connect" />
      </div>
      <p className={styles.hint}>
        Data source now: {connection.mode === 'demo' ? 'recorded demo' : `live · ${describeBackend(connection)}`}
      </p>

      <label className={styles.field}>
        <span className={styles.label}>01 · Backend address</span>
        <input
          className={styles.input}
          name="api"
          placeholder={`https://<name>-8000.app.github.dev  or  ${DEFAULT_API_BASE}`}
          autoComplete="off"
          spellCheck={false}
          maxLength={300}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
        />
        <span className={styles.hint}>Codespaces: Ports tab → port 8000 → Port Visibility: Public, then copy it.</span>
      </label>

      <label className={styles.field}>
        <span className={styles.label}>02 · API key (optional)</span>
        <input
          className={styles.input}
          name="key"
          type="password"
          autoComplete="off"
          placeholder="Only if the backend sets API_KEYS"
          maxLength={200}
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
        />
        <span className={styles.hint}>Not saved: enter it again after a reload.</span>
      </label>

      <div className={styles.actions}>
        <Button type="submit" variant="solid" icon="arrow-up-right" disabled={status.kind === 'sending'}>
          {status.kind === 'sending' ? 'Checking…' : 'Connect & open'}
        </Button>
        <Button onClick={switchToDemo}>Use recorded demo</Button>
      </div>
      <p className={styles.status} data-kind={status.kind} role="status" aria-live="polite">
        {status.message}
      </p>
    </form>
  );
}
