import React from "react";

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`noc-panel rounded-2xl border border-dashed border-slate-800 p-8 sm:p-10 text-center space-y-3 ${className}`}
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-[#05080f] text-slate-400">
        {icon}
      </div>
      <div className="space-y-1">
        <div className="font-display text-sm sm:text-base font-bold text-white">{title}</div>
        <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1 flex justify-center">{action}</div>}
    </div>
  );
}
