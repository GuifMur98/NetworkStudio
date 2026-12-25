"use client";

import React, { useId } from "react";

export interface FieldLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  source?: string;
}

export function FieldLabel({
  children,
  source,
  className = "",
  ...props
}: FieldLabelProps) {
  return (
    <label
      className={`flex items-center justify-between gap-2 font-mono text-[11px] font-medium text-slate-300 ${className}`}
      {...props}
    >
      <span>{children}</span>
      {source && (
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[9px] uppercase ${
            source === "sqlite"
              ? "bg-signal/15 text-signal"
              : source === "env"
              ? "bg-cyan-500/15 text-cyan-300"
              : "bg-slate-800 text-slate-400"
          }`}
        >
          {source}
        </span>
      )}
    </label>
  );
}

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode;
  source?: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      label,
      source,
      error,
      hint,
      id,
      className = "",
      wrapperClassName = "",
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

    const describedBy = [error ? errorId : null, hint ? hintId : null]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={`space-y-1.5 ${wrapperClassName}`}>
        {label && (
          <FieldLabel htmlFor={inputId} source={source}>
            {label}
          </FieldLabel>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`w-full rounded-xl border bg-[#05080f] px-3 py-2 font-mono text-xs text-white placeholder-slate-500 transition-colors focus:outline-none focus:ring-1 ${
            error
              ? "border-rose-500/70 focus:border-rose-400 focus:ring-rose-400/40"
              : "border-slate-700 focus:border-signal focus:ring-signal/30"
          } disabled:opacity-50 ${className}`}
          {...props}
        />
        {hint && !error && (
          <p id={hintId} className="font-mono text-[10px] text-slate-400">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="font-mono text-[10px] text-rose-300">
            {error}
          </p>
        )}
      </div>
    );
  }
);
TextInput.displayName = "TextInput";

export interface SelectInputProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: React.ReactNode;
  source?: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
}

export const SelectInput = React.forwardRef<HTMLSelectElement, SelectInputProps>(
  (
    {
      label,
      source,
      error,
      hint,
      id,
      className = "",
      wrapperClassName = "",
      children,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = id || generatedId;
    const errorId = `${selectId}-error`;
    const hintId = `${selectId}-hint`;

    const describedBy = [error ? errorId : null, hint ? hintId : null]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={`space-y-1.5 ${wrapperClassName}`}>
        {label && (
          <FieldLabel htmlFor={selectId} source={source}>
            {label}
          </FieldLabel>
        )}
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`w-full rounded-xl border bg-[#05080f] px-3 py-2 font-mono text-xs text-white transition-colors focus:outline-none focus:ring-1 ${
            error
              ? "border-rose-500/70 focus:border-rose-400 focus:ring-rose-400/40"
              : "border-slate-700 focus:border-signal focus:ring-signal/30"
          } disabled:opacity-50 ${className}`}
          {...props}
        >
          {children}
        </select>
        {hint && !error && (
          <p id={hintId} className="font-mono text-[10px] text-slate-400">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="font-mono text-[10px] text-rose-300">
            {error}
          </p>
        )}
      </div>
    );
  }
);
SelectInput.displayName = "SelectInput";
