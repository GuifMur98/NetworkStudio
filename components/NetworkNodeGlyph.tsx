import React from "react";

export type NodeGlyphKind = "router" | "switch" | "firewall" | "host" | "cloud";

export function classifyDeviceKind(hint: string): NodeGlyphKind {
  const t = hint.toLowerCase();
  if (
    t.includes("firewall") ||
    t.includes("forti") ||
    t.includes("asa") ||
    t.includes("ftd") ||
    t.includes("fmc") ||
    t.includes("pfsense") ||
    t.includes("fmg") ||
    t.includes("faz")
  ) {
    return "firewall";
  }
  if (
    t.includes("switch") ||
    t.includes("vios-l2") ||
    t.includes("vios_l2") ||
    t.includes("nexus") ||
    t.includes("hub")
  ) {
    return "switch";
  }
  if (t.includes("cloud") || t.includes("nat")) {
    return "cloud";
  }
  if (
    t.includes("vpcs") ||
    t.includes("pc") ||
    t.includes("linux") ||
    t.includes("ubuntu") ||
    t.includes("noble") ||
    t.includes("rocky") ||
    t.includes("kali") ||
    t.includes("server")
  ) {
    return "host";
  }
  return "router";
}

/**
 * Símbolos vectoriales estándar de ingeniería de redes centrados en (x, y).
 */
export function NetworkNodeGlyph({
  kind,
  color,
  x = 0,
  y = -15,
  scale = 1,
}: {
  kind: NodeGlyphKind;
  color: string;
  x?: number;
  y?: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} pointerEvents="none">
      {kind === "router" && (
        <g stroke={color} strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="0" cy="0" r="10.5" fill={`${color}18`} />
          <path d="M-5.5 0h11M0 -5.5v11" />
          <path d="M-3.5 -2L-5.5 0l2 2M3.5 -2L5.5 0l-2 2M-2 -3.5L0 -5.5l2 2M-2 3.5L0 5.5l2 -2" />
        </g>
      )}
      {kind === "switch" && (
        <g stroke={color} strokeWidth="1.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-12" y="-8.5" width="24" height="17" rx="3" fill={`${color}18`} />
          <path d="M-7 -3h12M5 -5l2 2-2 2" />
          <path d="M7 3H-5M-5 1l-2 2 2 2" />
        </g>
      )}
      {kind === "firewall" && (
        <g stroke={color} strokeWidth="1.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 -10.5l9 3.5v5.5c0 5.2-3.8 9.2-9 11-5.2-1.8-9-5.8-9-11v-5.5z" fill={`${color}1c`} />
          <path d="M-5 -2h10M-5 3h10M0 -5v8" opacity="0.8" />
        </g>
      )}
      {kind === "cloud" && (
        <g stroke={color} strokeWidth="1.35" fill={`${color}18`} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-7 6h14a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0-3 -5a5.5 5.5 0 0 0-5.4 4.4A4 4 0 0 0-7 6z" />
        </g>
      )}
      {kind === "host" && (
        <g stroke={color} strokeWidth="1.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-11" y="-8.5" width="22" height="14" rx="2.5" fill={`${color}18`} />
          <path d="M-6 -3l3 2.5-3 2.5M-1 2h5M-4 8.5h8" />
        </g>
      )}
    </g>
  );
}
