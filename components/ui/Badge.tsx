import React from "react";

export type BadgeTone =
  | "signal"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  signal: "border-signal/35 bg-signal/15 text-signal",
  success: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
  warning: "border-amber-500/35 bg-amber-500/15 text-amber-300",
  danger: "border-rose-500/35 bg-rose-500/15 text-rose-300",
  info: "border-sky-500/35 bg-sky-500/15 text-sky-300",
  neutral: "border-slate-700/80 bg-slate-800/80 text-slate-300",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${TONE_CLASSES[tone]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
