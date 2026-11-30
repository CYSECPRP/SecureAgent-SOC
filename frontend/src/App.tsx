import React, { Suspense, lazy, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { HomePage } from './site/HomePage';
import { NotFoundPage } from './site/NotFoundPage';
import { usePath } from './lib/router';

// The dashboard (React Flow graphs and all) loads only when someone opens it.
const ConsoleApp = lazy(() => import('./console/ConsoleApp').then((module) => ({ default: module.ConsoleApp })));

const Loading: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center text-slate-400 gap-2 text-sm">
    <Loader2 className="w-4 h-4 animate-spin text-cyan-400" /> Loading the dashboard...
  </div>
);

export const App: React.FC = () => {
  const path = usePath();

  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [path]);

  if (path === '/') return <HomePage />;
  if (path === '/dashboard' || path.startsWith('/dashboard/')) {
    return (
      <Suspense fallback={<Loading />}>
        <ConsoleApp path={path} />
      </Suspense>
    );
  }
  return <NotFoundPage />;
};
