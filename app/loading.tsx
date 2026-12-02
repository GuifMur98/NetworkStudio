import React from "react";

export default function GlobalLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-pulse">
      <div className="noc-panel h-36 rounded-2xl border border-slate-800/70 bg-[#080d18]" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-24 rounded-xl border border-slate-800/70 bg-[#080d18]" />
        <div className="h-24 rounded-xl border border-slate-800/70 bg-[#080d18]" />
        <div className="h-24 rounded-xl border border-slate-800/70 bg-[#080d18]" />
        <div className="h-24 rounded-xl border border-slate-800/70 bg-[#080d18]" />
      </div>
      <div className="h-64 rounded-2xl border border-slate-800/70 bg-[#080d18]" />
    </div>
  );
}
