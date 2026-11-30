import React, { lazy, Suspense, useEffect, useState } from 'react';
import Cursor from './components/layout/Cursor';
import FloatingControls from './components/layout/FloatingControls';
import Footer from './components/layout/Footer';
import Header from './components/layout/Header';
import Preloader from './components/layout/Preloader';
import RouteEffects, { isDashboardPath } from './components/layout/RouteEffects';
import ScrollProgress from './components/layout/ScrollProgress';
import Toaster from './components/layout/Toaster';
import { usePath } from './lib/router';
import { useTerminal } from './lib/terminal';
import { HomePage } from './site/HomePage';
import { NotFoundPage } from './site/NotFoundPage';

// The dashboard (React Flow graphs and all) loads only when someone opens it.
const ConsoleApp = lazy(() => import('./console/ConsoleApp').then((module) => ({ default: module.ConsoleApp })));
const loadTerminal = () => import('./components/terminal/Terminal');
const Terminal = lazy(loadTerminal);

// The terminal's code is fetched once the page is idle and only mounted after the first open.
function TerminalHost() {
  const { open } = useTerminal();
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);

  useEffect(() => {
    const prefetch = () => {
      loadTerminal().catch(() => undefined);
    };
    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetch, { timeout: 8000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(prefetch, 4000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!opened) return null;
  return (
    <Suspense fallback={null}>
      <Terminal />
    </Suspense>
  );
}

export const App: React.FC = () => {
  const path = usePath();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <RouteEffects />
      <Cursor />
      {isDashboardPath(path) ? (
        <Suspense fallback={<div className="route-fallback" />}>
          <ConsoleApp path={path} />
        </Suspense>
      ) : (
        <>
          <Preloader />
          <Header />
          <ScrollProgress />
          <main id="main" tabIndex={-1}>
            {path === '/' ? <HomePage /> : <NotFoundPage />}
          </main>
          <Footer />
        </>
      )}
      <FloatingControls />
      <TerminalHost />
      <Toaster />
      <div className="crt" aria-hidden="true" />
    </>
  );
};
