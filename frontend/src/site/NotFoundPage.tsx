import { useLocation } from '../lib/router';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import Button from '../components/ui/Button';
import { site } from './content';
import styles from './NotFound.module.css';

export function NotFoundPage() {
  const { pathname } = useLocation();
  useDocumentTitle(`404 — ${site.name}`);

  return (
    <section className={styles.page} aria-labelledby="not-found-title">
      <p className={styles.label}>Error · 404</p>
      <h1 id="not-found-title" className={styles.title}>
        Route not found
      </h1>
      <pre className={styles.log}>
        {`> GET ${pathname}\n> 404 — no such route on this host\n> suggestion: return to base, or open the dashboard`}
      </pre>
      <div className={styles.actions}>
        <Button to="/" variant="solid" icon="arrow-right">
          Back to home
        </Button>
        <Button to="/dashboard" icon="arrow-up-right">
          Open dashboard
        </Button>
      </div>
    </section>
  );
}
