import React from "react";

export type PanelVariant = "default" | "hero" | "well";

export interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: PanelVariant;
}

const VARIANT_CLASSES: Record<PanelVariant, string> = {
  default: "noc-panel rounded-2xl",
  hero: "noc-surface-hero rounded-2xl",
  well: "noc-well rounded-xl",
};

export function Panel({
  variant = "default",
  className = "",
  children,
  ...props
}: PanelProps) {
  return (
    <div className={`${VARIANT_CLASSES[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
}
