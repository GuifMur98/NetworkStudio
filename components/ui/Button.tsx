"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "warning";

export type ButtonSize = "xs" | "sm" | "md";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-signal text-ink-950 font-bold hover:bg-signal-dim shadow-glow border border-transparent",
  secondary:
    "border border-signal/35 bg-signal/15 text-signal font-bold hover:bg-signal/25",
  outline:
    "border border-slate-700/90 bg-[#05080f] text-slate-200 font-semibold hover:border-signal/60 hover:text-signal",
  ghost:
    "border border-transparent bg-transparent text-slate-300 font-medium hover:bg-slate-800/60 hover:text-white",
  danger:
    "border border-rose-500/40 bg-rose-500/15 text-rose-300 font-bold hover:bg-rose-500/25",
  warning:
    "border border-amber-500/40 bg-amber-500/15 text-amber-300 font-bold hover:bg-amber-500/25",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: "px-2.5 py-1 text-[11px] rounded-lg gap-1.5",
  sm: "px-3.5 py-1.5 text-xs rounded-xl gap-1.5",
  md: "px-5 py-2.5 text-xs sm:text-sm rounded-xl gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "sm",
      loading = false,
      disabled,
      className = "",
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center sm:whitespace-nowrap transition-[background-color,border-color,color,transform,opacity] duration-150 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-[#05080f] disabled:opacity-45 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
