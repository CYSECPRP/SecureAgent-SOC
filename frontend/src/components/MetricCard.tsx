import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  variant?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'purple' | 'slate';
  badge?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtext,
  icon: Icon,
  variant = 'cyan',
  badge,
}) => {
  const variantStyles = {
    cyan: 'border-cyan-500/30 bg-cyan-950/10 text-cyan-400 glow-cyan',
    emerald: 'border-emerald-500/30 bg-emerald-950/10 text-emerald-400 glow-emerald',
    amber: 'border-amber-500/30 bg-amber-950/10 text-amber-400 glow-amber',
    rose: 'border-rose-500/30 bg-rose-950/10 text-rose-400 glow-rose',
    purple: 'border-purple-500/30 bg-purple-950/10 text-purple-400',
    slate: 'border-slate-800 bg-slate-900/40 text-slate-400',
  };

  const iconBgStyles = {
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
    slate: 'bg-slate-800 text-slate-300 border-slate-700',
  };

  return (
    <div
      className={`p-4 rounded-xl border backdrop-blur-md transition-all duration-300 hover:scale-[1.01] ${variantStyles[variant]}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase font-medium tracking-wider text-slate-400">{title}</span>
        <div className={`p-2 rounded-lg border ${iconBgStyles[variant]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between">
        <div className="text-2xl font-bold font-mono tracking-tight text-white">{value}</div>
        {badge && (
          <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-white/5 border border-white/10 text-slate-300">
            {badge}
          </span>
        )}
      </div>
      {subtext && <div className="mt-1 text-xs text-slate-400 truncate">{subtext}</div>}
    </div>
  );
};
