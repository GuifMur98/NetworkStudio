import React from "react";

export type NodeGlyphKind =
  | "router"
  | "switch"
  | "multilayer_switch"
  | "hub"
  | "firewall"
  | "host"
  | "cloud"
  | "nat"
  | "wireless"
  | "docker";

export function classifyDeviceKind(hint: string): NodeGlyphKind {
  const t = hint.toLowerCase();
  if (t.includes(":/symbols/multilayer_switch") || t.includes("multilayer")) {
    return "multilayer_switch";
  }
  if (t.includes(":/symbols/ethernet_hub") || t.includes("ethernet_hub") || /\bhub\b/.test(t)) {
    return "hub";
  }
  if (t.includes(":/symbols/nat") || /\bnat\b/.test(t)) {
    return "nat";
  }
  if (t.includes(":/symbols/wireless_router") || t.includes("wireless") || t.includes("vwlc") || /\bwlc\b/.test(t)) {
    return "wireless";
  }
  if (t.includes(":/symbols/docker_guest") || /\bdocker\b/.test(t)) {
    return "docker";
  }
  if (t.includes(":/symbols/firewall")) return "firewall";
  if (t.includes(":/symbols/ethernet_switch")) return "switch";
  if (t.includes(":/symbols/cloud")) return "cloud";
  if (t.includes(":/symbols/vpcs_guest") || t.includes(":/symbols/server") || t.includes(":/symbols/qemu_guest")) {
    return "host";
  }
  if (t.includes(":/symbols/router")) return "router";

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
    t.includes("cat9")
  ) {
    return "switch";
  }
  if (t.includes("cloud")) {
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
      {kind === "wireless" && (
        <g stroke={color} strokeWidth="1.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="0" cy="1.5" r="8.5" fill={`${color}18`} />
          <path d="M-4.5 -5.5a6.5 6.5 0 0 1 9 0M-7.5 -8.5a10.5 10.5 0 0 1 15 0" />
          <path d="M-4 1.5h8M0 -2.5v8" />
        </g>
      )}
      {kind === "switch" && (
        <g stroke={color} strokeWidth="1.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-12" y="-8.5" width="24" height="17" rx="3" fill={`${color}18`} />
          <path d="M-7 -3h12M5 -5l2 2-2 2" />
          <path d="M7 3H-5M-5 1l-2 2 2 2" />
        </g>
      )}
      {kind === "multilayer_switch" && (
        <g stroke={color} strokeWidth="1.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-12" y="-9.5" width="24" height="19" rx="3" fill={`${color}18`} />
          <circle cx="0" cy="0" r="5" />
          <path d="M-8 -4h3M5 -4h3M-8 4h3M5 4h3M-3 0h6M0 -3v6" />
        </g>
      )}
      {kind === "hub" && (
        <g stroke={color} strokeWidth="1.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-12" y="-7.5" width="24" height="15" rx="3" fill={`${color}18`} />
          <path d="M-8 0h16M5 -3l3 3-3 3M-5 -3l-3 3 3 3" />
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
      {kind === "nat" && (
        <g stroke={color} strokeWidth="1.35" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-7 6h14a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0-3 -5a5.5 5.5 0 0 0-5.4 4.4A4 4 0 0 0-7 6z" fill={`${color}18`} />
          <path d="M-4 1h8M2 -1.5L4.5 1 2 3.5" />
        </g>
      )}
      {kind === "docker" && (
        <g stroke={color} strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-11" y="-8.5" width="22" height="17" rx="3" fill={`${color}18`} />
          <rect x="-7" y="-5" width="4" height="3.5" />
          <rect x="-1.5" y="-5" width="4" height="3.5" />
          <rect x="4" y="-5" width="4" height="3.5" />
          <path d="M-8 2.5h16c-.5 3-3 4.5-8 4.5s-7.5-1.5-8-4.5z" />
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
