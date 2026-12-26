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
  controlSize?: "sm" | "md";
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
      controlSize = "md",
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
          className={`noc-input font-mono tabular-nums ${controlSize === "sm" ? "noc-input-sm" : ""} ${
            error ? "!border-rose-500/75 focus:!border-rose-400 focus:!shadow-[0_0_0_3px_rgba(244,63,94,0.16)]" : ""
          } ${className}`}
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
  controlSize?: "sm" | "md";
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
      controlSize = "md",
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
          className={`noc-select font-mono tabular-nums ${controlSize === "sm" ? "noc-select-sm" : ""} ${
            error ? "!border-rose-500/75 focus:!border-rose-400 focus:!shadow-[0_0_0_3px_rgba(244,63,94,0.16)]" : ""
          } ${className}`}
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

export interface TextareaInputProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  source?: string;
  error?: string;
  hint?: string;
  wrapperClassName?: string;
}

export const TextareaInput = React.forwardRef<HTMLTextAreaElement, TextareaInputProps>(
  ({ label, source, error, hint, id, className = "", wrapperClassName = "", ...props }, ref) => {
    const generatedId = useId();
    const areaId = id || generatedId;
    const errorId = `${areaId}-error`;
    const hintId = `${areaId}-hint`;

    const describedBy = [error ? errorId : null, hint ? hintId : null]
      .filter(Boolean)
      .join(" ");

    return (
      <div className={`space-y-1.5 ${wrapperClassName}`}>
        {label && (
          <FieldLabel htmlFor={areaId} source={source}>
            {label}
          </FieldLabel>
        )}
        <textarea
          ref={ref}
          id={areaId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`noc-textarea font-mono ${
            error ? "!border-rose-500/75 focus:!border-rose-400 focus:!shadow-[0_0_0_3px_rgba(244,63,94,0.16)]" : ""
          } ${className}`}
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
TextareaInput.displayName = "TextareaInput";
