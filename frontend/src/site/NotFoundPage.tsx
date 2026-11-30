import React, { useEffect } from 'react';
import { Shield } from 'lucide-react';
import { Link } from '../lib/router';

export const NotFoundPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Page not found | SecureAgent-SOC';
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
      <Shield className="w-10 h-10 text-cyan-400" />
      <h1 className="text-2xl font-bold text-white">This page does not exist</h1>
      <p className="text-sm text-slate-400">The link may be old. Try the project home or the dashboard.</p>
      <div className="flex gap-3">
        <Link
          to="/"
          className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm font-semibold"
        >
          Project home
        </Link>
        <Link
          to="/dashboard"
          className="px-4 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-sm text-slate-200"
        >
          Dashboard
        </Link>
      </div>
    </main>
  );
};
