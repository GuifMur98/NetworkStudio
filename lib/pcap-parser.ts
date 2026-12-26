export interface DecodedPacket {
  index: number;
  timeOffset: string;
  length: number;
  src: string;
  dst: string;
  protocol: string;
  info: string;
  vlan?: number;
  hexPreview?: string;
  asciiPreview?: string;
}

function buildPacketPreviews(pkt: Buffer, maxBytes = 96): { hexPreview: string; asciiPreview: string } {
  const slice = pkt.subarray(0, Math.min(pkt.length, maxBytes));
  const hexLines: string[] = [];
  const asciiParts: string[] = [];

  for (let i = 0; i < slice.length; i += 16) {
    const row = slice.subarray(i, Math.min(slice.length, i + 16));
    const offsetStr = i.toString(16).padStart(4, "0");
    const hexBytes = Array.from(row, (b) => b.toString(16).padStart(2, "0")).join(" ");
    const asciiRow = Array.from(row, (b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : ".")).join("");
    hexLines.push(`${offsetStr}  ${hexBytes.padEnd(47, " ")}  ${asciiRow}`);
    asciiParts.push(asciiRow);
  }

  return {
    hexPreview: hexLines.join("\n"),
    asciiPreview: asciiParts.join(""),
  };
}

function formatMac(buf: Buffer, off: number): string {
  const parts: string[] = [];
  for (let i = 0; i < 6; i++) {
    parts.push(buf[off + i].toString(16).padStart(2, "0"));
  }
  return parts.join(":");
}

function formatIpv4(buf: Buffer, off: number): string {
  return `${buf[off]}.${buf[off + 1]}.${buf[off + 2]}.${buf[off + 3]}`;
}

export function parsePcapBuffer(buf: Buffer, maxPackets = 200): DecodedPacket[] {
  if (buf.length < 24) return [];

  const magicLE = buf.readUInt32LE(0);
  const magicBE = buf.readUInt32BE(0);
  let le = true;
  let isNano = false;

  if (magicLE === 0xa1b2c3d4 || magicLE === 0xa1b23c4d) {
    le = true;
    isNano = magicLE === 0xa1b23c4d;
  } else if (magicBE === 0xa1b2c3d4 || magicBE === 0xa1b23c4d) {
    le = false;
    isNano = magicBE === 0xa1b23c4d;
  } else {
    return [];
  }

  const read32 = (off: number) => (le ? buf.readUInt32LE(off) : buf.readUInt32BE(off));

  let offset = 24;
  let firstTs: number | null = null;
  const packets: DecodedPacket[] = [];

  while (offset + 16 <= buf.length && packets.length < maxPackets) {
    const tsSec = read32(offset);
    const tsUsec = read32(offset + 4);
    const inclLen = read32(offset + 8);
    const origLen = read32(offset + 12);
    offset += 16;

    if (offset + inclLen > buf.length || inclLen === 0) break;

    const pkt = buf.subarray(offset, offset + inclLen);
    offset += inclLen;

    const ts = tsSec + tsUsec / (isNano ? 1_000_000_000 : 1_000_000);
    if (firstTs === null) firstTs = ts;
    const relTime = (ts - firstTs).toFixed(4);

    let src = pkt.length >= 12 ? formatMac(pkt, 6) : "N/A";
    let dst = pkt.length >= 12 ? formatMac(pkt, 0) : "N/A";
    let protocol = "Ethernet";
    let info = `Frame ${origLen} bytes`;
    let vlan: number | undefined;

    if (pkt.length >= 14) {
      let ethOffset = 12;
      let etherType = pkt.readUInt16BE(ethOffset);
      ethOffset += 2;

      // 802.1Q VLAN Tag
      if (etherType === 0x8100 && pkt.length >= ethOffset + 4) {
        const tci = pkt.readUInt16BE(ethOffset);
        vlan = tci & 0x0fff;
        etherType = pkt.readUInt16BE(ethOffset + 2);
        ethOffset += 4;
      }

      if (etherType === 0x0806 && pkt.length >= ethOffset + 28) {
        protocol = "ARP";
        const op = pkt.readUInt16BE(ethOffset + 6);
        const spa = formatIpv4(pkt, ethOffset + 14);
        const tpa = formatIpv4(pkt, ethOffset + 24);
        src = spa;
        dst = tpa;
        info =
          op === 1
            ? `Who has ${tpa}? Tell ${spa}`
            : op === 2
            ? `${spa} is at ${formatMac(pkt, ethOffset + 8)}`
            : `ARP opcode ${op}`;
      } else if (etherType === 0x0800 && pkt.length >= ethOffset + 20) {
        const ihl = (pkt[ethOffset] & 0x0f) * 4;
        const ipProto = pkt[ethOffset + 9];
        const sIp = formatIpv4(pkt, ethOffset + 12);
        const dIp = formatIpv4(pkt, ethOffset + 16);
        src = sIp;
        dst = dIp;

        const l4 = ethOffset + ihl;
        if (ihl < 20 || pkt.length < l4) {
          protocol = "IPv4";
          info = `Malformed IPv4 header (IHL=${ihl})`;
        } else if (ipProto === 1 && pkt.length >= l4 + 4) {
          protocol = "ICMP";
          const icmpType = pkt[l4];
          const icmpCode = pkt[l4 + 1];
          info =
            icmpType === 8
              ? "Echo (ping) request"
              : icmpType === 0
              ? "Echo (ping) reply"
              : `Type=${icmpType} Code=${icmpCode}`;
        } else if (ipProto === 6 && pkt.length >= l4 + 14) {
          protocol = "TCP";
          const sPort = pkt.readUInt16BE(l4);
          const dPort = pkt.readUInt16BE(l4 + 2);
          const flags = pkt[l4 + 13];
          const fList: string[] = [];
          if (flags & 0x02) fList.push("SYN");
          if (flags & 0x10) fList.push("ACK");
          if (flags & 0x01) fList.push("FIN");
          if (flags & 0x04) fList.push("RST");
          if (flags & 0x08) fList.push("PSH");
          if (sPort === 179 || dPort === 179) protocol = "BGP/TCP";
          if (sPort === 22 || dPort === 22) protocol = "SSH";
          if (sPort === 23 || dPort === 23) protocol = "Telnet";
          if (sPort === 80 || dPort === 80) protocol = "HTTP";
          if (sPort === 443 || dPort === 443) protocol = "TLS/HTTPS";
          info = `${sPort} → ${dPort} [${fList.join(",") || "DATA"}] Len=${pkt.length - l4}`;
        } else if (ipProto === 17 && pkt.length >= l4 + 8) {
          protocol = "UDP";
          const sPort = pkt.readUInt16BE(l4);
          const dPort = pkt.readUInt16BE(l4 + 2);
          if (sPort === 53 || dPort === 53) protocol = "DNS";
          else if (sPort === 67 || dPort === 67 || sPort === 68 || dPort === 68) protocol = "DHCP";
          else if (sPort === 123 || dPort === 123) protocol = "NTP";
          else if (sPort === 69 || dPort === 69) protocol = "TFTP";
          else if (sPort === 161 || dPort === 161 || sPort === 162 || dPort === 162) protocol = "SNMP";
          info = `SrcPort=${sPort} → DstPort=${dPort} Len=${pkt.length - l4}`;
        } else if (ipProto === 89) {
          protocol = "OSPF";
          const ospfType = pkt.length > l4 + 1 ? pkt[l4 + 1] : 0;
          const names: Record<number, string> = {
            1: "Hello Packet",
            2: "DB Description (DBD)",
            3: "LS Request (LSR)",
            4: "LS Update (LSU)",
            5: "LS Acknowledge (LSAck)",
          };
          info = names[ospfType] || `OSPF Type ${ospfType}`;
        } else if (ipProto === 88) {
          protocol = "EIGRP";
          info = "EIGRP Routing Packet";
        } else if (ipProto === 47) {
          protocol = "GRE";
          info = "GRE Encapsulated Tunnel Packet";
        } else if (ipProto === 50) {
          protocol = "ESP (IPsec)";
          info = "Encrypted Security Payload";
        } else {
          protocol = `IP/${ipProto}`;
          info = `IPv4 Protocol ${ipProto}`;
        }
      } else if (etherType === 0x86dd && pkt.length >= ethOffset + 40) {
        protocol = "IPv6";
        const nextHdr = pkt[ethOffset + 6];
        info = `IPv6 NextHeader=${nextHdr} (${origLen} bytes)`;
      } else if (etherType <= 1500) {
        // IEEE 802.3 LLC (STP / CDP / DTP / VTP)
        if (dst === "01:80:c2:00:00:00") {
          protocol = "STP";
          info = "Spanning Tree BPDU";
        } else if (dst === "01:00:0c:cc:cc:cc") {
          protocol = "CDP/VTP";
          info = "Cisco Discovery / Trunking Control";
        } else {
          protocol = "802.3";
          info = `IEEE 802.3 Frame (Len=${etherType})`;
        }
      } else {
        protocol = `0x${etherType.toString(16)}`;
      }
    }

    const { hexPreview, asciiPreview } = buildPacketPreviews(pkt);

    packets.push({
      index: packets.length + 1,
      timeOffset: relTime,
      length: origLen,
      src,
      dst,
      protocol,
      info,
      vlan,
      hexPreview,
      asciiPreview,
    });
  }

  return packets;
}
