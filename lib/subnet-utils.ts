/**
 * Utilidades matemáticas y de cálculo de redes IPv4 e IPv6
 */

export interface SubnetResult {
  ip: string;
  cidr: number;
  mask: string;
  wildcard: string;
  network: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  totalHosts: number;
  usableHosts: number;
  ipClass: string;
  ipType: string;
  binaryIp: string;
  binaryMask: string;
  binaryNetwork: string;
  binaryBroadcast: string;
  magicNumber: number;
}

export interface VLSMSubnetReq {
  id: string;
  name: string;
  hostsNeeded: number;
}

export interface VLSMSubnetAllocated {
  name: string;
  hostsNeeded: number;
  allocatedHosts: number;
  cidr: number;
  mask: string;
  network: string;
  firstHost: string;
  lastHost: string;
  broadcast: string;
  wildcard: string;
}

export interface VLSMResult {
  allocated: VLSMSubnetAllocated[];
  totalUsed: number;
  totalAvailable: number;
  overflow?: boolean;
  error?: string;
}

export function isValidIpv4(ip: string): boolean {
  if (typeof ip !== "string") return false;
  const trimmed = ip.trim();
  if (!trimmed) return false;
  const parts = trimmed.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    const n = Number(part);
    return Number.isInteger(n) && n >= 0 && n <= 255;
  });
}

export function ipToLong(ip: string): number {
  return ip
    .trim()
    .split(".")
    .reduce((acc, octet) => ((acc << 8) + (parseInt(octet, 10) || 0)) >>> 0, 0);
}

export function longToIp(long: number): string {
  return [
    (long >>> 24) & 255,
    (long >>> 16) & 255,
    (long >>> 8) & 255,
    long & 255,
  ].join(".");
}

export function isValidSubnetMask(mask: string): boolean {
  if (!isValidIpv4(mask)) return false;
  const long = ipToLong(mask);
  const inv = (~long) >>> 0;
  return ((inv + 1) & inv) === 0;
}

export function cidrToMask(cidr: number): string {
  const safeCidr = Number.isFinite(cidr) ? Math.min(32, Math.max(0, Math.floor(cidr))) : 0;
  if (safeCidr === 0) return "0.0.0.0";
  const mask = (0xffffffff << (32 - safeCidr)) >>> 0;
  return longToIp(mask);
}

export function maskToCidr(mask: string): number {
  const long = ipToLong(mask);
  let count = 0;
  for (let i = 31; i >= 0; i--) {
    if ((long & (1 << i)) !== 0) count++;
    else break;
  }
  return count;
}

export function getWildcard(mask: string): string {
  const maskLong = ipToLong(mask);
  const wildcardLong = ~maskLong >>> 0;
  return longToIp(wildcardLong);
}

export function wildcardToMask(wildcard: string): string | null {
  if (!isValidIpv4(wildcard)) return null;
  const wildcardLong = ipToLong(wildcard);
  const mask = longToIp(~wildcardLong >>> 0);
  return isValidSubnetMask(mask) ? mask : null;
}

export function toBinaryString(ip: string): string {
  return ip
    .trim()
    .split(".")
    .map((octet) => (parseInt(octet, 10) || 0).toString(2).padStart(8, "0"))
    .join(".");
}

export function calculateSubnet(ip: string, cidr: number): SubnetResult {
  const cleanIp = isValidIpv4(ip) ? ip.trim() : "0.0.0.0";
  const safeCidr = Number.isFinite(cidr) ? Math.min(32, Math.max(0, Math.floor(cidr))) : 24;

  const ipLong = ipToLong(cleanIp);
  const maskLong = safeCidr === 0 ? 0 : (0xffffffff << (32 - safeCidr)) >>> 0;
  const networkLong = (ipLong & maskLong) >>> 0;
  const wildcardLong = ~maskLong >>> 0;
  const broadcastLong = (networkLong | wildcardLong) >>> 0;

  const totalHosts = Math.pow(2, 32 - safeCidr);
  let usableHosts = totalHosts >= 2 ? totalHosts - 2 : totalHosts;
  if (safeCidr === 31) usableHosts = 2; // RFC 3021
  if (safeCidr === 32) usableHosts = 1;

  let firstHostLong = (networkLong + 1) >>> 0;
  let lastHostLong = (broadcastLong - 1) >>> 0;

  if (safeCidr === 31) {
    firstHostLong = networkLong;
    lastHostLong = broadcastLong;
  } else if (safeCidr === 32) {
    firstHostLong = networkLong;
    lastHostLong = networkLong;
  }

  // Clase de IP
  const octets = cleanIp.split(".");
  const firstOctet = parseInt(octets[0], 10);
  const secondOctet = parseInt(octets[1], 10);
  let ipClass = "A";
  if (firstOctet >= 128 && firstOctet <= 191) ipClass = "B";
  else if (firstOctet >= 192 && firstOctet <= 223) ipClass = "C";
  else if (firstOctet >= 224 && firstOctet <= 239) ipClass = "D (Multicast)";
  else if (firstOctet >= 240) ipClass = "E (Experimental)";

  // Tipo de IP
  let ipType = "Pública";
  if (firstOctet === 10) ipType = "Privada (RFC 1918 - Clase A)";
  else if (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) {
    ipType = "Privada (RFC 1918 - Clase B)";
  } else if (firstOctet === 192 && secondOctet === 168) {
    ipType = "Privada (RFC 1918 - Clase C)";
  } else if (firstOctet === 127) {
    ipType = "Loopback (127.0.0.0/8)";
  } else if (firstOctet === 169 && secondOctet === 254) {
    ipType = "Link-Local / APIPA (169.254.0.0/16)";
  } else if (firstOctet >= 224 && firstOctet <= 239) {
    ipType = "Multicast (224.0.0.0/4)";
  } else if (firstOctet >= 240) {
    ipType = "Experimental / Reservada";
  }

  // Número mágico (tamaño de bloque del octeto de interés)
  const remainderBits = safeCidr % 8;
  const magicNumber = remainderBits === 0 ? 256 : Math.pow(2, 8 - remainderBits);

  return {
    ip: cleanIp,
    cidr: safeCidr,
    mask: longToIp(maskLong),
    wildcard: longToIp(wildcardLong),
    network: longToIp(networkLong),
    broadcast: longToIp(broadcastLong),
    firstHost: longToIp(firstHostLong),
    lastHost: longToIp(lastHostLong),
    totalHosts,
    usableHosts,
    ipClass,
    ipType,
    binaryIp: toBinaryString(cleanIp),
    binaryMask: toBinaryString(longToIp(maskLong)),
    binaryNetwork: toBinaryString(longToIp(networkLong)),
    binaryBroadcast: toBinaryString(longToIp(broadcastLong)),
    magicNumber,
  };
}

export function tryCalculateSubnet(ip: string, cidr: number): SubnetResult | null {
  if (!isValidIpv4(ip)) return null;
  if (!Number.isInteger(cidr) || cidr < 0 || cidr > 32) return null;
  return calculateSubnet(ip.trim(), cidr);
}

export function calculateVLSM(
  baseNetwork: string,
  baseCidr: number,
  subnetsReq: VLSMSubnetReq[]
): VLSMResult {
  if (!isValidIpv4(baseNetwork)) {
    return {
      allocated: [],
      totalUsed: 0,
      totalAvailable: 0,
      overflow: true,
      error: "Dirección de red base IPv4 no válida.",
    };
  }
  if (!Number.isInteger(baseCidr) || baseCidr < 0 || baseCidr > 30) {
    return {
      allocated: [],
      totalUsed: 0,
      totalAvailable: 0,
      overflow: true,
      error: "El prefijo CIDR base para VLSM debe estar entre /0 y /30.",
    };
  }

  const sanitizedReqs = subnetsReq.map((sub, idx) => {
    const rawHosts = Number(sub.hostsNeeded);
    const hostsNeeded = Number.isFinite(rawHosts) && rawHosts >= 1 ? Math.floor(rawHosts) : 1;
    return {
      id: sub.id || String(idx + 1),
      name: (sub.name || `Subred_${idx + 1}`).trim() || `Subred_${idx + 1}`,
      hostsNeeded,
    };
  });

  // Ordenar de mayor a menor cantidad de hosts requeridos
  const sorted = [...sanitizedReqs].sort((a, b) => b.hostsNeeded - a.hostsNeeded);

  const baseMaskLong = baseCidr === 0 ? 0 : (0xffffffff << (32 - baseCidr)) >>> 0;
  const baseNetLong = (ipToLong(baseNetwork) & baseMaskLong) >>> 0;
  const totalAvailable = Math.pow(2, 32 - baseCidr);
  const parentEndExclusive = baseNetLong + totalAvailable; // <= 4294967296

  let cursor = baseNetLong;
  const allocated: VLSMSubnetAllocated[] = [];
  let totalUsed = 0;
  let overflow = false;
  let overflowSubnetName: string | null = null;

  for (const sub of sorted) {
    // Determinar bits de host necesarios: 2^h - 2 >= hostsNeeded (mínimo /30 => hostBits = 2)
    let hostBits = 2;
    while (hostBits <= 32 && Math.pow(2, hostBits) - 2 < sub.hostsNeeded) {
      hostBits++;
    }

    const blockSize = Math.pow(2, hostBits);
    totalUsed += blockSize;

    if (hostBits > 32 || cursor + blockSize > parentEndExclusive || cursor + blockSize > 0x100000000) {
      overflow = true;
      if (!overflowSubnetName) overflowSubnetName = sub.name;
      continue;
    }

    const cidr = 32 - hostBits;
    const subnetInfo = calculateSubnet(longToIp(cursor >>> 0), cidr);

    allocated.push({
      name: sub.name,
      hostsNeeded: sub.hostsNeeded,
      allocatedHosts: subnetInfo.usableHosts,
      cidr,
      mask: subnetInfo.mask,
      network: subnetInfo.network,
      firstHost: subnetInfo.firstHost,
      lastHost: subnetInfo.lastHost,
      broadcast: subnetInfo.broadcast,
      wildcard: subnetInfo.wildcard,
    });

    cursor += blockSize;
  }

  if (totalUsed > totalAvailable) {
    overflow = true;
  }

  const error = overflow
    ? `El bloque ${longToIp(baseNetLong)}/${baseCidr} (${totalAvailable.toLocaleString()} IPs) no tiene espacio suficiente para ${totalUsed.toLocaleString()} IPs requeridas${
        overflowSubnetName ? ` (desbordamiento en "${overflowSubnetName}")` : ""
      }.`
    : undefined;

  return {
    allocated,
    totalUsed,
    totalAvailable,
    ...(overflow ? { overflow: true, error } : {}),
  };
}

export function summarizeRoutes(routes: string[]): {
  summaryRoute: string;
  summaryMask: string;
  summaryCidr: number;
  routesCovered: string[];
  error?: string;
} {
  const nonEmpty = routes.map((r) => r.trim()).filter(Boolean);
  if (nonEmpty.length === 0) {
    return {
      summaryRoute: "0.0.0.0",
      summaryMask: "0.0.0.0",
      summaryCidr: 0,
      routesCovered: [],
      error: "Introduce al menos una ruta IPv4 válida.",
    };
  }

  const parsedEntries: { networkIp: string; prefix: number; label: string }[] = [];
  const invalidEntries: string[] = [];

  for (const entry of nonEmpty) {
    const slashParts = entry.split("/");
    if (slashParts.length > 2) {
      invalidEntries.push(entry);
      continue;
    }
    const [ipPart, prefixPart] = slashParts;
    if (!isValidIpv4(ipPart)) {
      invalidEntries.push(entry);
      continue;
    }

    let prefix = 32;
    if (prefixPart !== undefined) {
      if (!/^\d{1,2}$/.test(prefixPart)) {
        invalidEntries.push(entry);
        continue;
      }
      prefix = parseInt(prefixPart, 10);
      if (prefix < 0 || prefix > 32) {
        invalidEntries.push(entry);
        continue;
      }
    }

    const maskLong = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const netLong = (ipToLong(ipPart) & maskLong) >>> 0;
    const networkIp = longToIp(netLong);
    parsedEntries.push({
      networkIp,
      prefix,
      label: prefixPart !== undefined ? `${networkIp}/${prefix}` : networkIp,
    });
  }

  if (parsedEntries.length === 0) {
    return {
      summaryRoute: "0.0.0.0",
      summaryMask: "0.0.0.0",
      summaryCidr: 0,
      routesCovered: [],
      error: `Entradas no válidas: ${invalidEntries.join(", ")}`,
    };
  }

  const binaryList = parsedEntries.map((item) =>
    item.networkIp
      .split(".")
      .map((octet) => parseInt(octet, 10).toString(2).padStart(8, "0"))
      .join("")
  );

  // Encontrar longitud del prefijo común más largo y limitar por los prefijos de entrada
  let commonBits = 0;
  const first = binaryList[0];
  for (let i = 0; i < 32; i++) {
    const bit = first[i];
    if (binaryList.every((b) => b[i] === bit)) commonBits++;
    else break;
  }

  const minInputPrefix = Math.min(...parsedEntries.map((p) => p.prefix));
  const summaryCidr = Math.min(commonBits, minInputPrefix);

  const summaryMaskLong = summaryCidr === 0 ? 0 : (0xffffffff << (32 - summaryCidr)) >>> 0;
  const firstIpLong = ipToLong(parsedEntries[0].networkIp);
  const summaryNetLong = (firstIpLong & summaryMaskLong) >>> 0;

  return {
    summaryRoute: `${longToIp(summaryNetLong)}/${summaryCidr}`,
    summaryMask: longToIp(summaryMaskLong),
    summaryCidr,
    routesCovered: parsedEntries.map((p) => p.label),
    ...(invalidEntries.length > 0
      ? { error: `Entradas ignoradas por formato inválido: ${invalidEntries.join(", ")}` }
      : {}),
  };
}

export function formatIPv6(ip: string): {
  compressed: string;
  expanded: string;
  type: string;
  isMulticast: boolean;
  isLinkLocal: boolean;
  isGlobalUnicast: boolean;
} {
  const clean = ip.trim().toLowerCase().split("/")[0].split("%")[0];
  let parts: string[] = [];
  let valid = true;

  if (!clean) {
    valid = false;
  } else if (clean.includes("::")) {
    const segments = clean.split("::");
    if (segments.length > 2) {
      valid = false;
    } else {
      const [left, right] = segments;
      const leftParts = left ? left.split(":") : [];
      const rightParts = right ? right.split(":") : [];
      const missing = 8 - (leftParts.length + rightParts.length);
      if (missing < 1) {
        valid = false;
      } else {
        parts = [...leftParts, ...new Array(missing).fill("0000"), ...rightParts];
      }
    }
  } else {
    parts = clean.split(":");
    if (parts.length !== 8) valid = false;
  }

  if (!valid || parts.some((p) => !/^[0-9a-f]{1,4}$/.test(p))) {
    return {
      compressed: "Dirección IPv6 inválida",
      expanded: "Dirección IPv6 inválida",
      type: "Inválida",
      isMulticast: false,
      isLinkLocal: false,
      isGlobalUnicast: false,
    };
  }

  const padded = parts.map((p) => p.padStart(4, "0"));
  const expanded = padded.join(":");

  // Compresión RFC 5952: eliminar ceros a la izquierda y comprimir el bloque más largo de >= 2 "0"
  const shortGroups = padded.map((p) => p.replace(/^0+/, "") || "0");
  let bestStart = -1;
  let bestLen = 0;
  let currStart = -1;
  let currLen = 0;
  for (let i = 0; i < shortGroups.length; i++) {
    if (shortGroups[i] === "0") {
      if (currStart === -1) currStart = i;
      currLen++;
      if (currLen > bestLen) {
        bestStart = currStart;
        bestLen = currLen;
      }
    } else {
      currStart = -1;
      currLen = 0;
    }
  }

  let compressed: string;
  if (bestLen >= 2) {
    const before = shortGroups.slice(0, bestStart).join(":");
    const after = shortGroups.slice(bestStart + bestLen).join(":");
    compressed = `${before}::${after}`;
  } else {
    compressed = shortGroups.join(":");
  }

  const isLinkLocal = expanded.startsWith("fe80");
  const isMulticast = expanded.startsWith("ff");
  const firstHextet = parseInt(padded[0], 16);
  const isGlobalUnicast = firstHextet >= 0x2000 && firstHextet <= 0x3fff;

  let type = "Desconocida";
  if (isLinkLocal) type = "Link-Local Unicast (FE80::/10)";
  else if (isMulticast) type = "Multicast (FF00::/8)";
  else if (isGlobalUnicast) type = "Global Unicast (2000::/3)";
  else if (expanded === "0000:0000:0000:0000:0000:0000:0000:0001") type = "Loopback (::1)";
  else if (expanded === "0000:0000:0000:0000:0000:0000:0000:0000") type = "Unspecified (::)";
  else if (expanded.startsWith("fc") || expanded.startsWith("fd")) type = "Unique Local (FC00::/7)";

  return {
    compressed,
    expanded,
    type,
    isMulticast,
    isLinkLocal,
    isGlobalUnicast,
  };
}

function normalizeIpv6Prefix64(prefix: string): string[] | null {
  const raw = prefix.trim().toLowerCase().split("/")[0].split("%")[0];
  if (!raw) return ["fe80", "0000", "0000", "0000"];

  // Si ya es válido con :: o 8 hextetos, expandir y tomar los primeros 4 hextetos
  const direct = formatIPv6(raw);
  if (direct.type !== "Inválida") {
    return direct.expanded.split(":").slice(0, 4);
  }

  // Si el usuario escribió un prefijo corto sin "::" (ej. "2001:db8:acad:1" o "fe80"), añadir "::"
  if (!raw.includes("::")) {
    const parts = raw.split(":");
    if (parts.length >= 1 && parts.length <= 4 && parts.every((p) => /^[0-9a-f]{1,4}$/.test(p))) {
      const padded = [...parts.map((p) => p.padStart(4, "0"))];
      while (padded.length < 4) padded.push("0000");
      return padded;
    }
  }

  return null;
}

export function macToEUI64(mac: string, prefix = "fe80::"): string {
  const trimmedMac = mac.trim();
  if (/[^a-fA-F0-9:.\-\s]/.test(trimmedMac)) {
    return "MAC inválida (caracteres no hexadecimales)";
  }
  const cleanMac = trimmedMac.replace(/[^a-fA-F0-9]/g, "").toLowerCase();
  if (cleanMac.length !== 12) return "MAC inválida (debe tener 12 dígitos hexadecimales)";

  const prefixHextets = normalizeIpv6Prefix64(prefix);
  if (!prefixHextets) {
    return "Prefijo IPv6 inválido";
  }

  // Dividir en dos mitades de 6 hex e insertar 'fffe' en medio
  const firstHalf = cleanMac.slice(0, 6);
  const secondHalf = cleanMac.slice(6);
  const combined = firstHalf + "fffe" + secondHalf;

  // Invertir el 7mo bit (bit universal/local) del primer octeto
  const firstByte = parseInt(combined.slice(0, 2), 16);
  const modifiedFirstByte = (firstByte ^ 0x02).toString(16).padStart(2, "0");
  const eui64Raw = modifiedFirstByte + combined.slice(2);

  // Formatear en 4 grupos de 4 hex
  const g1 = eui64Raw.slice(0, 4);
  const g2 = eui64Raw.slice(4, 8);
  const g3 = eui64Raw.slice(8, 12);
  const g4 = eui64Raw.slice(12, 16);

  const fullExpanded = [...prefixHextets, g1, g2, g3, g4].join(":");
  return formatIPv6(fullExpanded).compressed;
}

export interface SubnetQuestion {
  id: string;
  type: string;
  title: string;
  ip: string;
  cidr: number;
  question: string;
  correctAnswer: string;
  options: string[];
  explanation: string;
}

export type SubnetQuestionDifficulty = "basic" | "intermediate" | "all";
export type SubnetQuestionFocus =
  | "all"
  | "network"
  | "broadcast"
  | "first_host"
  | "last_host"
  | "mask"
  | "usable_hosts";

export interface GenerateSubnetQuestionOptions {
  difficulty?: SubnetQuestionDifficulty;
  focus?: SubnetQuestionFocus | string;
}

function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateSubnetQuestion(options?: GenerateSubnetQuestionOptions): SubnetQuestion {
  const validTypes = ["network", "broadcast", "first_host", "last_host", "mask", "usable_hosts"] as const;
  const requestedFocus = options?.focus;
  const type =
    requestedFocus && (validTypes as readonly string[]).includes(requestedFocus)
      ? requestedFocus
      : validTypes[Math.floor(Math.random() * validTypes.length)];

  const difficulty: SubnetQuestionDifficulty = options?.difficulty || "all";
  let cidrOptions: number[];
  if (difficulty === "basic") {
    cidrOptions = [24, 25, 26, 27, 28, 29, 30];
  } else if (difficulty === "intermediate") {
    cidrOptions = [16, 17, 18, 19, 20, 21, 22, 23];
  } else {
    cidrOptions = [16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
  }
  const cidr = cidrOptions[Math.floor(Math.random() * cidrOptions.length)];

  const firstOctetCandidates = [10, 172, 192];
  const firstOctet = firstOctetCandidates[Math.floor(Math.random() * firstOctetCandidates.length)];
  let secondOctet = Math.floor(Math.random() * 254) + 1;
  const thirdOctet = Math.floor(Math.random() * 254) + 1;
  const fourthOctet = Math.floor(Math.random() * 254) + 1;

  if (firstOctet === 172) secondOctet = Math.floor(Math.random() * 16) + 16;
  if (firstOctet === 192) secondOctet = 168;

  const ip = `${firstOctet}.${secondOctet}.${thirdOctet}.${fourthOctet}`;
  const calc = calculateSubnet(ip, cidr);

  let questionText = "";
  let correctAnswer = "";
  let explanation = "";

  const remainder = cidr % 8;
  const magic = remainder === 0 ? 256 : Math.pow(2, 8 - remainder);
  const blockSize = Math.pow(2, 32 - cidr);

  if (type === "network") {
    questionText = `¿Cuál es la dirección de red para la IP ${ip}/${cidr}?`;
    correctAnswer = calc.network;
    explanation = `Con máscara /${cidr} (${calc.mask}), el número mágico en el octeto afectado es ${magic}. Los múltiplos de ${magic} contienen la red ${calc.network}.`;
  } else if (type === "broadcast") {
    questionText = `¿Cuál es la dirección de broadcast de la subred a la que pertenece ${ip}/${cidr}?`;
    correctAnswer = calc.broadcast;
    explanation = `La red es ${calc.network} con un tamaño de bloque de ${magic} en el octeto afectado. El broadcast es la última dirección del bloque: ${calc.broadcast}.`;
  } else if (type === "first_host") {
    questionText = `¿Cuál es el primer host utilizable para la subred de ${ip}/${cidr}?`;
    correctAnswer = calc.firstHost;
    explanation = `El primer host utilizable siempre es la dirección de red + 1: ${calc.network} + 1 = ${calc.firstHost}.`;
  } else if (type === "last_host") {
    questionText = `¿Cuál es el último host utilizable para la subred de ${ip}/${cidr}?`;
    correctAnswer = calc.lastHost;
    explanation = `El último host utilizable es la dirección de broadcast - 1: ${calc.broadcast} - 1 = ${calc.lastHost}.`;
  } else if (type === "mask") {
    questionText = `¿Cuál es la máscara de subred en notación decimal con puntos para /${cidr}?`;
    correctAnswer = calc.mask;
    explanation = `Un prefijo /${cidr} significa ${cidr} bits en '1' consecutivos, lo que equivale a ${calc.mask}.`;
  } else {
    questionText = `¿Cuántos hosts válidos (asignables) admite una subred con prefijo /${cidr}?`;
    correctAnswer = calc.usableHosts.toString();
    explanation = `Fórmula 2^(32 - ${cidr}) - 2 = 2^${32 - cidr} - 2 = ${calc.usableHosts.toLocaleString()} hosts válidos.`;
  }

  // Generar 4 opciones únicas consistentes con el formato de la respuesta correcta
  const optionsSet = new Set<string>([correctAnswer]);

  if (type === "usable_hosts") {
    const hostCandidates = [
      calc.totalHosts,
      Math.pow(2, Math.max(2, 32 - Math.max(8, cidr - 1))) - 2,
      Math.max(2, Math.pow(2, Math.max(2, 32 - Math.min(30, cidr + 1))) - 2),
      Math.pow(2, Math.max(2, 32 - Math.max(8, cidr - 2))) - 2,
      Math.max(2, calc.usableHosts - 2),
      calc.usableHosts + 4,
    ];
    for (const c of hostCandidates) {
      if (optionsSet.size >= 4) break;
      if (c > 0) optionsSet.add(String(c));
    }
    let delta = 6;
    while (optionsSet.size < 4) {
      optionsSet.add(String(calc.usableHosts + delta));
      delta += 2;
    }
  } else if (type === "mask") {
    const minCidr = cidr <= 23 ? 16 : 24;
    const maxCidr = cidr <= 23 ? 24 : 30;
    const offsetOrder = [-1, 1, -2, 2, -3, 3, -4, 4];
    for (const off of offsetOrder) {
      if (optionsSet.size >= 4) break;
      const candCidr = cidr + off;
      if (candCidr >= minCidr && candCidr <= maxCidr) {
        optionsSet.add(cidrToMask(candCidr));
      }
    }
    for (let c = minCidr; c <= maxCidr && optionsSet.size < 4; c++) {
      optionsSet.add(cidrToMask(c));
    }
  } else {
    const netLong = ipToLong(calc.network);
    const bcastLong = ipToLong(calc.broadcast);
    const firstLong = ipToLong(calc.firstHost);
    const lastLong = ipToLong(calc.lastHost);

    const ipCandidates: number[] = [];
    if (type === "network") {
      ipCandidates.push(
        netLong + blockSize,
        netLong >= blockSize ? netLong - blockSize : netLong + blockSize * 2,
        bcastLong,
        firstLong,
        netLong + Math.max(4, Math.floor(blockSize / 2))
      );
    } else if (type === "broadcast") {
      ipCandidates.push(
        bcastLong + 1,
        lastLong,
        bcastLong >= blockSize ? bcastLong - blockSize : bcastLong + blockSize,
        bcastLong + blockSize,
        netLong
      );
    } else if (type === "first_host") {
      ipCandidates.push(
        netLong,
        firstLong + 1,
        firstLong + blockSize,
        lastLong,
        bcastLong
      );
    } else {
      // last_host
      ipCandidates.push(
        bcastLong,
        lastLong >= 1 ? lastLong - 1 : lastLong + 2,
        lastLong + blockSize,
        firstLong,
        bcastLong + 1
      );
    }

    for (const cand of ipCandidates) {
      if (optionsSet.size >= 4) break;
      if (cand >= 0 && cand <= 0xffffffff) {
        optionsSet.add(longToIp(cand >>> 0));
      }
    }
    let step = 1;
    while (optionsSet.size < 4) {
      const fallbackLong = (netLong + step * Math.max(1, Math.floor(blockSize / 4))) >>> 0;
      optionsSet.add(longToIp(fallbackLong));
      step++;
    }
  }

  const finalOptions = fisherYatesShuffle(Array.from(optionsSet).slice(0, 4));

  return {
    id: `q_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    type,
    title: `Subneteo /${cidr}`,
    ip,
    cidr,
    question: questionText,
    correctAnswer,
    options: finalOptions,
    explanation,
  };
}

export interface SubnetTableRow {
  cidr: number;
  mask: string;
  wildcard: string;
  totalHosts: number;
  usableHosts: number;
  class: string;
}

export const SUBNET_TABLE: SubnetTableRow[] = Array.from({ length: 25 }, (_, i) => {
  const cidr = i + 8;
  const mask = cidrToMask(cidr);
  const wildcard = getWildcard(mask);
  const total = Math.pow(2, 32 - cidr);
  const usable = cidr >= 31 ? (cidr === 31 ? 2 : 1) : total - 2;
  let cls = "Sin Clase";
  if (cidr <= 15) cls = "Clase A";
  else if (cidr <= 23) cls = "Clase B";
  else if (cidr <= 30) cls = "Clase C";
  return {
    cidr,
    mask,
    wildcard,
    totalHosts: total,
    usableHosts: usable,
    class: cls,
  };
});

export function cidrToWildcard(cidr: number): string {
  return getWildcard(cidrToMask(cidr));
}

export function calculateWildcard(mask: string): string {
  return getWildcard(mask);
}

export function macToEui64(
  mac: string,
  prefix = "2001:db8:acad:1::"
): { interfaceId: string; fullIpv6: string; linkLocal: string } {
  const full = macToEUI64(mac, prefix);
  const link = macToEUI64(mac, "fe80::");
  if (full.startsWith("MAC inválida") || full.startsWith("Prefijo IPv6 inválido")) {
    return {
      interfaceId: full,
      fullIpv6: full,
      linkLocal: link,
    };
  }
  const expandedParts = formatIPv6(full).expanded.split(":");
  const interfaceId = expandedParts.slice(4).join(":");
  return {
    interfaceId,
    fullIpv6: `${full}/64`,
    linkLocal: `${link}/64`,
  };
}

export type SubnetQuiz = SubnetQuestion;
export const generateSubnetQuiz = generateSubnetQuestion;
